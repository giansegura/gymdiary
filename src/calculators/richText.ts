export type Piece = { text: string } | { page: string; label: string };

const LINK = /\[\[([a-z-]+)\|([^\]]+)\]\]/g;

export const splitLinks = (text: string): Piece[] => {
  const pieces: Piece[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    if (match.index > last) pieces.push({ text: text.slice(last, match.index) });
    pieces.push({ page: match[1], label: match[2] });
    last = match.index + match[0].length;
  }
  if (last < text.length) pieces.push({ text: text.slice(last) });
  return pieces;
};
