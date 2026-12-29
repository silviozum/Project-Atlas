import type { Component, Graph, Step } from '@project-atlas/schema';
import type { Edge, Node } from '@xyflow/react';
import type { ElkExtendedEdge } from 'elkjs/lib/elk-api.js';
import { inset, SIZE } from './shapes.tsx';

export type Point = { x: number; y: number };
export type ComponentNode = Node<{ component: Component; origin: Point }, 'component'>;
/** Keep the original ELK geometry so returning a node restores its route. */
export type StepEdge = Edge<{ step: Step; lane: number; port: number; moved?: boolean; route?: Point[]; label?: Point }, 'step'>;

/** The shape sits on top of its caption, centered. */
const CAPTION = { width: 136, height: 104 };
const NODE = { width: CAPTION.width, height: SIZE + CAPTION.height };
const LABEL = 24;

export async function layout({ components, steps }: Graph): Promise<{ nodes: ComponentNode[]; edges: StepEdge[] }> {
  const { default: ELK } = await import('elkjs/lib/elk.bundled.js');
  const result = await new ELK().layout({
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'RIGHT',
      'elk.edgeRouting': 'ORTHOGONAL',
      'elk.layered.spacing.nodeNodeBetweenLayers': '12',
      'elk.spacing.nodeNode': '32',
    },
    // ELK only sees the shape as the node, so edges attach to it; the caption is a label that reserves room below.
    children: components.map((c) => ({
      id: c.id,
      width: SIZE,
      height: SIZE,
      labels: [{ text: c.name, ...CAPTION }],
      layoutOptions: {
        'elk.nodeLabels.placement': '[H_CENTER, V_BOTTOM, OUTSIDE]',
        'elk.portAlignment.default': 'CENTER',
        'elk.spacing.portPort': '18',
      },
    })),
    edges: steps.map((s) => ({
      id: s.id,
      sources: [s.from],
      targets: [s.to],
      labels: [{ text: String(s.order), width: LABEL, height: LABEL, layoutOptions: { 'elk.edgeLabels.inline': 'true' } }],
    })),
  });

  const position = new Map(result.children?.map((n) => [n.id, { x: n.x ?? 0, y: n.y ?? 0 }]));
  const routed = new Map(result.edges?.map((e: ElkExtendedEdge) => [e.id, e]));
  const groups = new Map<string, Step[]>();
  for (const step of steps) {
    const key = step.from + ':' + step.to;
    const group = groups.get(key) ?? [];
    group.push(step);
    groups.set(key, group);
  }
  const kind = new Map(components.map((c) => [c.id, c.kind]));

  /** Moves an end of the route from the side of the box to the silhouette. */
  const touch = (id: string, p: Point): Point => {
    const box = position.get(id)!;
    const side = p.x > box.x + SIZE / 2 ? 'right' : 'left';
    const d = inset(kind.get(id)!, side, p.y - box.y);
    return { x: side === 'right' ? p.x - d : p.x + d, y: p.y };
  };

  return {
    nodes: components.map((component) => {
      const { x, y } = position.get(component.id)!;
      const origin = { x: x - (NODE.width - SIZE) / 2, y };
      return {
        id: component.id,
        type: 'component',
        position: origin,
        data: { component, origin },
        ...NODE,
      };
    }),
    edges: steps.map((step) => {
      const group = groups.get(step.from + ':' + step.to)!;
      const lane = group.indexOf(step) - (group.length - 1) / 2;
      const edge = routed.get(step.id);
      const section = edge?.sections?.[0];
      const label = edge?.labels?.[0];
      return {
        id: step.id,
        source: step.from,
        target: step.to,
        type: 'step',
        data: {
          step,
          lane,
          port: lane * Math.min(10, 56 / group.length),
          route: section && [touch(step.from, section.startPoint), ...(section.bendPoints ?? []), touch(step.to, section.endPoint)],
          label: label && { x: label.x! + LABEL / 2, y: label.y! + LABEL / 2 },
        },
      };
    }),
  };
}
