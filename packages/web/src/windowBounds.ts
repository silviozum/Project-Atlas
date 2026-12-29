export type Bounds = { x: number; y: number; width: number; height: number };
export type Edge = 'n' | 's' | 'w' | 'e' | 'nw' | 'ne' | 'sw' | 'se';

// Keep the opposite edge fixed, even when the pointer leaves the diagram.
export function resizeBounds(start: Bounds, edge: Edge, dx: number, dy: number, area: Pick<Bounds, 'width' | 'height'>): Bounds {
  let { x, y, width, height } = start;
  const right = x + width;
  const bottom = y + height;
  const minWidth = Math.min(220, width);
  const minHeight = Math.min(150, height);
  if (edge.includes('w')) x = Math.max(0, Math.min(right - minWidth, x + dx));
  if (edge.includes('n')) y = Math.max(0, Math.min(bottom - minHeight, y + dy));
  width = edge.includes('e') ? Math.min(area.width - x, Math.max(minWidth, width + dx)) : right - x;
  height = edge.includes('s') ? Math.min(area.height - y, Math.max(minHeight, height + dy)) : bottom - y;
  return { x, y, width, height };
}
