import React, { useLayoutEffect, useRef, useState } from 'react';
import { getAerabClusterOffsets } from '../utils/arabicAerab';

interface MarkedArabicWordProps {
  text: string;
  tajweedHtml?: string | null;
  aerabIndices?: number[];
}

interface CirclePos {
  cxPct: number;
  cyPct: number;
}

/**
 * Renders an unbroken Arabic word (preserving cursive joining & Tajweed markup)
 * and overlays small red-outlined circles at the exact rendered position of each selected aerab cluster.
 */
export default function MarkedArabicWord({
  text,
  tajweedHtml,
  aerabIndices,
}: MarkedArabicWordProps) {
  const wordRef = useRef<HTMLSpanElement | null>(null);
  const [circles, setCircles] = useState<CirclePos[]>([]);

  const indicesKey = aerabIndices?.join(',') || '';

  useLayoutEffect(() => {
    const el = wordRef.current;
    if (!el || !aerabIndices || aerabIndices.length === 0) {
      setCircles([]);
      return;
    }

    const parentRect = el.getBoundingClientRect();
    if (!parentRect.width || !parentRect.height) {
      setCircles([]);
      return;
    }

    // Collect all text nodes inside the unbroken word element
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const textNodes: Array<{ node: Text; start: number; end: number }> = [];
    let offset = 0;
    let current = walker.nextNode();
    while (current) {
      const txtNode = current as Text;
      const len = txtNode.nodeValue?.length || 0;
      if (len > 0) {
        textNodes.push({ node: txtNode, start: offset, end: offset + len });
        offset += len;
      }
      current = walker.nextNode();
    }

    const fullText = textNodes.map((n) => n.node.nodeValue || '').join('');
    const clusterOffsets = getAerabClusterOffsets(fullText || text);
    const nextCircles: CirclePos[] = [];

    for (const aIdx of aerabIndices) {
      const span = clusterOffsets[aIdx];
      if (!span) continue;

      const startEntry = textNodes.find((n) => span.start >= n.start && span.start < n.end);
      const endEntry = textNodes.find((n) => span.end > n.start && span.end <= n.end);
      if (!startEntry || !endEntry) continue;

      try {
        const range = document.createRange();
        range.setStart(startEntry.node, span.start - startEntry.start);
        range.setEnd(endEntry.node, span.end - endEntry.start);
        const rect = range.getBoundingClientRect();
        if (rect.width > 0 || rect.height > 0) {
          const cxPct = ((rect.left + rect.width / 2 - parentRect.left) / parentRect.width) * 100;
          const cyPct = ((rect.top + rect.height / 2 - parentRect.top) / parentRect.height) * 100;
          nextCircles.push({
            cxPct: Math.min(96, Math.max(4, cxPct)),
            cyPct: Math.min(92, Math.max(8, cyPct)),
          });
        }
      } catch {
        // Ignore range errors on dynamic font/text updates
      }
    }

    setCircles(nextCircles);
  }, [text, tajweedHtml, indicesKey]);

  return (
    <span ref={wordRef} className="relative inline-block">
      {tajweedHtml ? (
        <span dangerouslySetInnerHTML={{ __html: tajweedHtml }} />
      ) : (
        text
      )}
      {circles.map((c, idx) => (
        <span
          key={`ac-${idx}`}
          aria-hidden="true"
          style={{ left: `${c.cxPct}%`, top: `${c.cyPct}%` }}
          className="pointer-events-none absolute h-[0.62em] w-[0.62em] -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-red-600"
        />
      ))}
    </span>
  );
}
