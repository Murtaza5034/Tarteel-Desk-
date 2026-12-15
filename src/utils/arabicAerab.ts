const ARABIC_COMBINING_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/;

/**
 * Splits an Arabic word into letter+aerab (diacritic) clusters in reading (RTL) order.
 * Each cluster contains one base letter plus all its attached harakat / shadda / sukun / maddah marks.
 */
export const splitArabicAerabClusters = (word: string): string[] => {
  const clusters: string[] = [];
  for (const ch of Array.from(word || '')) {
    if (ARABIC_COMBINING_RE.test(ch) && clusters.length > 0) {
      clusters[clusters.length - 1] += ch;
    } else {
      clusters.push(ch);
    }
  }
  return clusters;
};

/**
 * Returns UTF-16 [start, end] offsets for each letter+aerab cluster in the word.
 */
export const getAerabClusterOffsets = (word: string): Array<{ start: number; end: number }> => {
  const clusters = splitArabicAerabClusters(word);
  const offsets: Array<{ start: number; end: number }> = [];
  let pos = 0;
  for (const cl of clusters) {
    offsets.push({ start: pos, end: pos + cl.length });
    pos += cl.length;
  }
  return offsets;
};
