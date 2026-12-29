import type { Component } from '@project-atlas/schema';
import type { ReactNode } from 'react';

type Kind = Component['kind'];

/** Every shape is drawn in a SIZE x SIZE box and reaches x=EDGE on both sides at mid-height, where edges attach. */
export const SIZE = 96;
export const EDGE = 4;

/** `outline` is the silhouette: edges stop on it. `detail` is the least that makes it recognizable. */
const SHAPES: Record<Kind, { outline: string; detail: ReactNode }> = {
  // Browser window.
  client: {
    outline: 'M12 14H84A8 8 0 0 1 92 22V74A8 8 0 0 1 84 82H12A8 8 0 0 1 4 74V22A8 8 0 0 1 12 14Z',
    detail: <path className="glyph" d="M4 32H92" />,
  },
  // One way in, several ways out.
  lb: {
    outline: 'M10 28L84 6Q92 4 92 12V84Q92 92 84 90L10 68Q4 66 4 60V36Q4 30 10 28Z',
    detail: <path className="glyph" d="M24 48H74M40 48C54 48 54 28 74 28M40 48C54 48 54 68 74 68" />,
  },
  // Server exposing an interface.
  api: {
    outline: 'M12 6H84A8 8 0 0 1 92 14V82A8 8 0 0 1 84 90H12A8 8 0 0 1 4 82V14A8 8 0 0 1 12 6Z',
    detail: <path className="glyph" d="M39 32C29 32 36 46 27 48C36 50 29 64 39 64M57 32C67 32 60 46 69 48C60 50 67 64 57 64" />,
  },
  // Serverless hexagon with a lambda.
  function: {
    outline: 'M44 5Q48 3 52 5L88 24Q92 26 92 31V65Q92 70 88 72L52 91Q48 93 44 91L8 72Q4 70 4 65V31Q4 26 8 24Z',
    detail: <path className="glyph" d="M37 30H42L60 66M48.5 43L36 66" />,
  },
  // Gear: work that runs in the background.
  worker: {
    outline: gear(8, 44, 35),
    detail: <circle className="glyph" cx="48" cy="48" r="12" />,
  },
  // Cylinder.
  db: {
    outline: 'M4 18A44 13 0 0 1 92 18V78A44 13 0 0 1 4 78Z',
    detail: <path className="glyph" d="M4 18A44 13 0 0 0 92 18" />,
  },
  // Block with a bolt.
  cache: {
    outline: 'M12 16H84A8 8 0 0 1 92 24V72A8 8 0 0 1 84 80H12A8 8 0 0 1 4 72V24A8 8 0 0 1 12 16Z',
    detail: <path className="glyph" d="M52 30L37 51H48L44 66L59 45H48Z" />,
  },
  // Pipe lying on its side, with messages inside.
  queue: {
    outline: 'M14 22H82A10 26 0 0 1 82 74H14A10 26 0 0 1 14 22Z',
    detail: (
      <>
        <path d="M82 22A10 26 0 0 0 82 74" />
        <path className="glyph" d="M24 40V56M40 40V56M56 40V56" />
      </>
    ),
  },
  // Bucket.
  storage: {
    outline: 'M4 20A44 12 0 0 1 92 20L81 80A33 9 0 0 1 15 80Z',
    detail: <path className="glyph" d="M4 20A44 12 0 0 0 92 20" />,
  },
  // Cloud we do not own.
  external: {
    outline: 'M26 78C12 78 4 68 4 56C4 45 12 37 22 36C24 22 35 14 49 14C62 14 72 22 75 34C86 35 92 44 92 55C92 68 83 78 70 78Z',
    detail: null,
  },
};

function gear(teeth: number, outer: number, inner: number) {
  const step = (Math.PI * 2) / teeth;
  const at = (r: number, angle: number) => `${(SIZE / 2 + r * Math.cos(angle)).toFixed(1)} ${(SIZE / 2 + r * Math.sin(angle)).toFixed(1)}`;
  const points = Array.from({ length: teeth }, (_, i) => i * step).flatMap((a) => [
    at(inner, a - step * 0.32),
    at(outer, a - step * 0.2),
    at(outer, a + step * 0.2),
    at(inner, a + step * 0.32),
  ]);
  return `M${points.join('L')}Z`;
}

export function Shape({ kind }: { kind: Kind }) {
  const { outline, detail } = SHAPES[kind];
  return (
    <svg className="shape" viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
      <path className="outline" d={outline} />
      {detail}
    </svg>
  );
}

const pen = document.createElement('canvas').getContext('2d');

/** Distance from the side of the box to the silhouette at height `y`, so edges touch the drawing and not its box. */
export function inset(kind: Kind, side: 'left' | 'right', y: number): number {
  const outline = new Path2D(SHAPES[kind].outline);
  for (let d = 0; d < SIZE / 2; d++)
    if (pen?.isPointInPath(outline, side === 'left' ? d : SIZE - d, y)) return d;
  return EDGE;
}
