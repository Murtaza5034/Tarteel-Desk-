/// <reference types="vite/client" />
import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { splitArabicAerabClusters } from '../utils/arabicAerab';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const PDF_URL = '/mushafs/Mushaf_Tajweed.pdf';
let cachedPdfPromise: Promise<pdfjsLib.PDFDocumentProxy> | null = null;
const HD_PAGE_WIDTH = 1640; // High-DPI smooth rendering without sharpening artifacts
const MAX_CACHED_PAGES = 8;
const hdPageCache = new Map<number, { canvas: HTMLCanvasElement; aspectRatio: number }>();

function getTajweedPdfDocument(): Promise<pdfjsLib.PDFDocumentProxy> {
  if (!cachedPdfPromise) {
    cachedPdfPromise = pdfjsLib.getDocument({
      url: PDF_URL,
      rangeChunkSize: 65536,
    }).promise.catch((err) => {
      cachedPdfPromise = null;
      throw err;
    });
  }
  return cachedPdfPromise;
}

function stripArabicDiacritics(text: string): string {
  return String(text || '').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '');
}

function estimateArabicWordWeight(text: string): number {
  const base = stripArabicDiacritics(text);
  let w = 0.85; // Base padding for inter-word spacing
  for (const ch of base) {
    if ('اأإآىل'.includes(ch)) w += 0.58;
    else if ('دذررزوؤ'.includes(ch)) w += 0.78;
    else if ('سشصضطظ'.includes(ch)) w += 1.45;
    else if ('فقعغكمهةتثنبيئحخج'.includes(ch)) w += 1.08;
    else w += 0.9;
  }
  return Math.max(1.8, w);
}

interface DetectedLineBox {
  topPct: number;
  heightPct: number;
  leftPct: number;
  widthPct: number;
}

/**
 * Measures the exact 15 calligraphy line bounding boxes directly from a loaded
 * Dar Al-Maarifah Tajweed PNG so each interactive row aligns pixel-for-pixel.
 */
function detectImageLineBoxes(img: HTMLImageElement, pageNum: number): DetectedLineBox[] | null {
  try {
    if (pageNum <= 2) return null;
    const natW = img.naturalWidth;
    const natH = img.naturalHeight;
    if (!natW || !natH) return null;

    // Sample at half resolution (~388x526) for < 2ms execution
    const w = Math.round(natW / 2);
    const h = Math.round(natH / 2);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, w, h);

    const data = ctx.getImageData(0, 0, w, h).data;
    const isEven = pageNum % 2 === 0;
    const xMin = Math.floor(w * (isEven ? 0.17 : 0.045));
    const xMax = Math.floor(w * (isEven ? 0.945 : 0.822));
    const yStart = Math.floor(h * 0.042);
    const yEnd = Math.floor(h * 0.905);

    const rowCounts = new Int32Array(h);
    for (let y = yStart; y <= yEnd; y++) {
      let c = 0;
      const rowOff = y * w * 4;
      for (let x = xMin; x <= xMax; x++) {
        const i = rowOff + x * 4;
        if ((data[i] + data[i + 1] + data[i + 2]) < 600) c++;
      }
      rowCounts[y] = c;
    }

    const rawBands: Array<[number, number]> = [];
    let inBand = false;
    let bandStart = 0;
    for (let y = yStart; y <= yEnd; y++) {
      if (rowCounts[y] > 6) {
        if (!inBand) {
          inBand = true;
          bandStart = y;
        }
      } else if (inBand) {
        if (y - bandStart >= 6) rawBands.push([bandStart, y - 1]);
        inBand = false;
      }
    }
    if (inBand && yEnd - bandStart >= 6) rawBands.push([bandStart, yEnd]);

    // Filter out any tiny top/bottom border noise if > 15 bands
    const bands = rawBands.length > 15 ? rawBands.slice(0, 15) : rawBands;
    if (bands.length !== 15) return null;

    return bands.map(([y0, y1]) => {
      // Find exact left/right ink bounds for this line
      let minX = xMax;
      let maxX = xMin;
      for (let x = xMin; x <= xMax; x++) {
        let colInk = 0;
        for (let y = y0; y <= y1; y++) {
          const i = (y * w + x) * 4;
          if ((data[i] + data[i + 1] + data[i + 2]) < 600) colInk++;
        }
        if (colInk > 0) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
        }
      }
      if (maxX <= minX) {
        minX = xMin;
        maxX = xMax;
      }
      return {
        topPct: (y0 / h) * 100,
        heightPct: ((y1 - y0 + 1) / h) * 100,
        leftPct: (minX / w) * 100,
        widthPct: ((maxX - minX + 1) / w) * 100,
      };
    });
  } catch {
    return null;
  }
}

export interface WordMarkInfo {
  type: 'tanbeeh' | 'talqeen';
  word: string;
  mistakeId: string;
  aerabIndices?: number[];
  aerabTexts?: string[];
}

interface TajweedPdfMushafProps {
  currentPage: number;
  mushafLines: any[] | null;
  markedWords: Record<string, WordMarkInfo>;
  highlightedQuestionVerseKey: string | null;
  onWordClick: (ayah: any, wordIdx: number, cleanWord: string) => void;
  onAerabSelect?: (
    ayah: any,
    wordIdx: number,
    cleanWord: string,
    aerabIdx: number,
    aerabText: string
  ) => void;
  quranFullscreen?: boolean;
}

export default function TajweedPdfMushaf({
  currentPage,
  mushafLines,
  markedWords,
  highlightedQuestionVerseKey,
  onWordClick,
  onAerabSelect,
  quranFullscreen = false,
}: TajweedPdfMushafProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoverCloseTimerRef = useRef<number | null>(null);
  const [usePdfFallback, setUsePdfFallback] = useState<boolean>(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [rendering, setRendering] = useState<boolean>(true);
  const [aspectRatio, setAspectRatio] = useState<number>(776 / 1053);
  const [detectedLines, setDetectedLines] = useState<DetectedLineBox[] | null>(null);
  const [hoveredWord, setHoveredWord] = useState<{
    wordKey: string;
    ayah: any;
    wordIdx: number;
    text: string;
    surah: string;
    ayahNum: number;
    leftPct: number;
    topPct: number;
  } | null>(null);

  const scheduleHoverClose = () => {
    if (hoverCloseTimerRef.current) window.clearTimeout(hoverCloseTimerRef.current);
    hoverCloseTimerRef.current = window.setTimeout(() => {
      setHoveredWord(null);
    }, 160);
  };

  const cancelHoverClose = () => {
    if (hoverCloseTimerRef.current) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  };

  const hdImageUrl = `/mushafs/tajweed-hd/${String(Math.min(604, Math.max(1, currentPage))).padStart(3, '0')}.png`;

  // Reset to HD PNG mode when page changes and preload adjacent HD pages
  useEffect(() => {
    setUsePdfFallback(false);
    setPdfError(null);
    setDetectedLines(null);
    setAspectRatio(currentPage <= 2 ? 827 / 1158 : 776 / 1053);
    setRendering(true);

    const preload = (p: number) => {
      if (p < 1 || p > 604) return;
      const img = new Image();
      img.src = `/mushafs/tajweed-hd/${String(p).padStart(3, '0')}.png`;
    };
    preload(currentPage + 1);
    preload(currentPage - 1);
  }, [currentPage]);

  useEffect(() => {
    if (!usePdfFallback) return;
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    async function renderPdfPage() {
      setPdfError(null);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Serve immediately from HD cache if already enhanced
      const cached = hdPageCache.get(currentPage);
      if (cached) {
        setAspectRatio(cached.aspectRatio);
        canvas.width = cached.canvas.width;
        canvas.height = cached.canvas.height;
        ctx.drawImage(cached.canvas, 0, 0);
        setRendering(false);
        return;
      }

      setRendering(true);
      try {
        const pdfDoc = await getTajweedPdfDocument();
        if (cancelled) return;

        // PDF Page 1 is cover (000); Mushaf pages 1..604 map to PDF pages 2..605
        const targetPdfPage = Math.min(pdfDoc.numPages, Math.max(2, currentPage + 1));
        const page = await pdfDoc.getPage(targetPdfPage);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const pageAspect = baseViewport.width / baseViewport.height;
        setAspectRatio(pageAspect);

        const renderScale = HD_PAGE_WIDTH / baseViewport.width;
        const viewport = page.getViewport({ scale: renderScale });
        const w = Math.floor(viewport.width);
        const h = Math.floor(viewport.height);

        const offscreen = document.createElement('canvas');
        offscreen.width = w;
        offscreen.height = h;
        const offCtx = offscreen.getContext('2d');
        if (!offCtx) return;

        offCtx.imageSmoothingEnabled = true;
        offCtx.imageSmoothingQuality = 'high';

        renderTask = page.render({
          canvas: offscreen,
          canvasContext: offCtx,
          viewport,
        });

        await renderTask.promise;
        if (cancelled) return;

        // Store in bounded LRU cache
        if (hdPageCache.size >= MAX_CACHED_PAGES) {
          const oldestKey = hdPageCache.keys().next().value;
          if (oldestKey !== undefined) hdPageCache.delete(oldestKey);
        }
        hdPageCache.set(currentPage, { canvas: offscreen, aspectRatio: pageAspect });

        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(offscreen, 0, 0);
        setRendering(false);
      } catch (err: any) {
        if (cancelled || err?.name === 'RenderingCancelledException') return;
        setPdfError(err?.message || 'Unable to load Tajweed page.');
        setRendering(false);
      }
    }

    renderPdfPage();

    return () => {
      cancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {}
      }
    };
  }, [currentPage, usePdfFallback]);

  // Exact measured text-area insets for QuranFlash Dar Al-Maarifah pages (opening, odd right-hand, even left-hand)
  const overlayInsetStyle: React.CSSProperties =
    currentPage <= 2
      ? { top: '20%', bottom: '20%', left: '15%', right: '15.1%' }
      : currentPage % 2 === 1
        ? { top: '4.7%', bottom: '11.1%', left: '4.6%', right: '17.8%' }
        : { top: '4.7%', bottom: '11.1%', left: '17.1%', right: '5.4%' };

  const useExactDetectedLines =
    Boolean(detectedLines) &&
    Array.isArray(mushafLines) &&
    mushafLines.length === 15 &&
    detectedLines!.length === 15;

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden rounded-lg bg-[#FFFEFA]"
      style={{ aspectRatio: String(aspectRatio) }}
    >
      {!usePdfFallback ? (
        <img
          src={hdImageUrl}
          alt={`Tajweed Mushaf Page ${currentPage}`}
          onLoad={(e) => {
            setRendering(false);
            setDetectedLines(detectImageLineBoxes(e.currentTarget, currentPage));
          }}
          onError={() => setUsePdfFallback(true)}
          draggable={false}
          className="block h-full w-full select-none object-contain"
        />
      ) : (
        <canvas
          ref={canvasRef}
          className="block h-full w-full select-none"
        />
      )}

      {rendering && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#FFFEFA]/70 backdrop-blur-[1px]">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#C69C4B]/30 border-t-[#C69C4B]" />
          <span className="text-xs font-bold text-[#6E4D36]">
            Loading Tajweed Page {currentPage}...
          </span>
        </div>
      )}

      {pdfError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#FFFDF7] p-4 text-center">
          <p className="text-xs font-bold text-rose-700">{pdfError}</p>
        </div>
      )}

      {/* Interactive 15-Line Word Hitbox Overlay for Mistake Marking */}
      {!pdfError && mushafLines && mushafLines.length > 0 && (
        <div
          dir="rtl"
          lang="ar"
          style={useExactDetectedLines ? { inset: 0 } : overlayInsetStyle}
          className={useExactDetectedLines ? 'absolute z-10' : 'absolute z-10 flex flex-col justify-between'}
        >
          {mushafLines.map((row, rIdx) => {
            if (row.kind === 'surah_header') {
              return (
                <div
                  key={`pdf-sh-${row.surah.number}-${rIdx}`}
                  className="pointer-events-none flex-[1.25]"
                />
              );
            }

            if (row.kind === 'bismillah') {
              return (
                <div
                  key={`pdf-bis-${row.surahNumber}-${rIdx}`}
                  className="pointer-events-none flex-[0.95]"
                />
              );
            }

            const isShortCenteredLine = currentPage <= 2 || row.items.length <= 4;
            const exactBox = useExactDetectedLines ? detectedLines![rIdx] : null;

            return (
              <div
                key={`pdf-line-${row.lineNumber}-${rIdx}`}
                style={
                  exactBox
                    ? {
                        position: 'absolute',
                        top: `${exactBox.topPct}%`,
                        height: `${exactBox.heightPct}%`,
                        left: `${exactBox.leftPct}%`,
                        width: `${exactBox.widthPct}%`,
                      }
                    : undefined
                }
                className={`flex flex-nowrap items-center gap-[2px] ${
                  exactBox
                    ? 'justify-between'
                    : `flex-1 ${isShortCenteredLine ? 'justify-center px-[8%]' : 'justify-between'}`
                }`}
              >
                {row.items.map((item: any, iIdx: number) => {
                  if (item.kind === 'end') {
                    return (
                      <span
                        key={`pdf-end-${item.ayah.number}-${iIdx}`}
                        style={{ flexGrow: !exactBox && isShortCenteredLine ? 0 : 2.1, flexBasis: !exactBox && isShortCenteredLine ? 'auto' : 0 }}
                        className={`pointer-events-none h-[84%] ${!exactBox && isShortCenteredLine ? 'w-[7%] shrink-0' : 'min-w-0'}`}
                      />
                    );
                  }

                  const wordKey = `${currentPage}-${item.ayah.number}-${item.wordIdx}`;
                  const mark = markedWords[wordKey];
                  const isQuestionAyah =
                    highlightedQuestionVerseKey ===
                    `${item.ayah.surah.number}:${item.ayah.numberInSurah}`;

                  const weight = estimateArabicWordWeight(item.text);
                  const hasAerabMarks = Boolean(mark?.aerabIndices?.length);
                  const aerabClusters = hasAerabMarks
                    ? splitArabicAerabClusters(item.text)
                    : [];

                  let boxStyle =
                    'hover:bg-[#C69C4B]/18 hover:ring-1 hover:ring-[#C69C4B]/65 rounded-md transition-all duration-150 cursor-pointer';
                  if (mark) {
                    if (hasAerabMarks) {
                      boxStyle =
                        'bg-stone-500/35 ring-1 ring-stone-600/80 rounded-md cursor-pointer shadow-2xs';
                    } else if (mark.type === 'tanbeeh') {
                      const pageTanbeehCount = Object.entries(markedWords).filter(
                        ([k, m]) => k.startsWith(`${currentPage}-`) && m.type === 'tanbeeh'
                      ).length;
                      if (pageTanbeehCount <= 2) {
                        boxStyle =
                          'bg-emerald-300/40 ring-1 ring-emerald-600/85 border-b-2 border-emerald-600/90 rounded-md cursor-pointer shadow-2xs';
                      } else if (pageTanbeehCount === 3) {
                        boxStyle =
                          'bg-yellow-300/45 ring-1 ring-yellow-500/90 border-b-2 border-yellow-600/90 rounded-md cursor-pointer shadow-2xs';
                      } else {
                        boxStyle =
                          'bg-red-300/45 ring-1 ring-red-600/85 border-b-2 border-red-600/90 rounded-md cursor-pointer shadow-2xs';
                      }
                    } else {
                      boxStyle =
                        'bg-red-300/45 ring-1 ring-red-600/85 border-b-2 border-red-600/90 rounded-md cursor-pointer shadow-2xs';
                    }
                  } else if (isQuestionAyah) {
                    boxStyle =
                      'bg-amber-200/30 ring-1 ring-amber-500/75 rounded-md cursor-pointer';
                  }

                  return (
                    <button
                      key={`pdf-w-${wordKey}`}
                      type="button"
                      onClick={() => onWordClick(item.ayah, item.wordIdx, item.text)}
                      onMouseEnter={(e) => {
                        cancelHoverClose();
                        const cont = containerRef.current;
                        const rect = e.currentTarget.getBoundingClientRect();
                        const contRect = cont?.getBoundingClientRect();
                        const leftPct = contRect
                          ? Math.min(82, Math.max(18, ((rect.left + rect.width / 2 - contRect.left) / contRect.width) * 100))
                          : 50;
                        const topPct = contRect
                          ? Math.max(8, ((rect.top - contRect.top) / contRect.height) * 100)
                          : 50;
                        setHoveredWord({
                          wordKey,
                          ayah: item.ayah,
                          wordIdx: item.wordIdx,
                          text: item.text,
                          surah: item.ayah.surah.englishName || `Surah ${item.ayah.surah.number}`,
                          ayahNum: item.ayah.numberInSurah,
                          leftPct,
                          topPct,
                        });
                      }}
                      onMouseLeave={scheduleHoverClose}
                      style={
                        !exactBox && isShortCenteredLine
                          ? { width: `${Math.min(28, Math.max(9, Math.round(weight * 2.2)))}%` }
                          : { flexGrow: weight, flexBasis: 0 }
                      }
                      aria-label={`Mark ${item.text}`}
                      className={`relative h-[90%] min-w-0 border-0 bg-transparent p-0 ${boxStyle}`}
                    >
                      {mark?.aerabIndices?.map((aIdx) => {
                        const total = Math.max(1, aerabClusters.length);
                        const centerRightPct = Math.min(
                          92,
                          Math.max(8, ((aIdx + 0.5) / total) * 100)
                        );
                        return (
                          <span
                            key={`c-${aIdx}`}
                            style={{
                              right: `${centerRightPct}%`,
                              top: '50%',
                              transform: 'translate(50%, -50%)',
                            }}
                            className="pointer-events-none absolute h-[40%] aspect-square rounded-full border-[1.5px] border-red-600 shadow-2xs"
                          />
                        );
                      })}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {/* Interactive Hovered Word Aerab Selector Popover */}
      {hoveredWord && (() => {
        const clusters = splitArabicAerabClusters(hoveredWord.text);
        const currentMark = markedWords[hoveredWord.wordKey];
        const showBelow = hoveredWord.topPct < 22;
        return (
          <div
            onMouseEnter={cancelHoverClose}
            onMouseLeave={scheduleHoverClose}
            style={{
              left: `${hoveredWord.leftPct}%`,
              top: `${hoveredWord.topPct}%`,
            }}
            className={`absolute z-30 -translate-x-1/2 ${
              showBelow ? 'translate-y-6' : '-translate-y-[108%]'
            } flex flex-col items-center gap-1 rounded-2xl border-2 border-[#C69C4B] bg-[#FFFDF7]/98 px-2.5 py-2 shadow-2xl backdrop-blur-sm`}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#6E4D36]">
              <span>Select Aerab</span>
              <span className="text-[#C69C4B]">•</span>
              <span>
                {hoveredWord.surah} : {hoveredWord.ayahNum}
              </span>
            </div>
            <div dir="rtl" className="flex flex-wrap items-center justify-center gap-1">
              {clusters.map((cluster, cIdx) => {
                const isSelected = Boolean(currentMark?.aerabIndices?.includes(cIdx));
                return (
                  <button
                    key={`aerab-${cIdx}`}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onAerabSelect) {
                        onAerabSelect(
                          hoveredWord.ayah,
                          hoveredWord.wordIdx,
                          hoveredWord.text,
                          cIdx,
                          cluster
                        );
                      } else {
                        onWordClick(hoveredWord.ayah, hoveredWord.wordIdx, hoveredWord.text);
                      }
                    }}
                    style={{ fontFamily: "'Amiri Quran', 'Scheherazade New', 'Amiri', serif" }}
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-lg font-bold leading-none transition cursor-pointer ${
                      isSelected
                        ? 'border-[1.5px] border-red-600 bg-stone-200 text-stone-900 shadow-xs'
                        : 'border border-[#C69C4B]/45 bg-white text-[#3D2716] hover:border-red-500 hover:bg-stone-100'
                    }`}
                  >
                    {cluster}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
