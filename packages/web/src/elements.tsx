import type { Component } from '@project-atlas/schema';
import { useState, type CSSProperties } from 'react';
import { BaseEdge, EdgeLabelRenderer, Handle, Position, getSmoothStepPath, type EdgeProps, type NodeProps } from '@xyflow/react';
import type { ComponentNode, Point, StepEdge } from './layout.ts';
import { EDGE, Shape, SIZE } from './shapes.tsx';

export const KIND: Record<Component['kind'], string> = {
  client: 'Cliente',
  lb: 'Load balancer',
  api: 'API',
  function: 'Função',
  worker: 'Worker',
  db: 'Banco de dados',
  cache: 'Cache',
  queue: 'Fila',
  storage: 'Armazenamento',
  external: 'Externo',
};

// Edges attach to the sides of the shape, not to the wider node that also holds the caption.
const side = { top: SIZE / 2, '--reach': `${SIZE / 2 - EDGE}px` } as CSSProperties;

function ComponentView({ data: { component: c }, selected }: NodeProps<ComponentNode>) {
  const detail = [c.capacity.replicas && `${c.capacity.replicas} ${c.capacity.replicas === 1 ? 'réplica' : 'réplicas'}`, c.tech].filter(Boolean).join(' · ');
  return (
    <div className="node" data-kind={c.kind} data-status={c.status} data-confidence={c.confidence} data-selected={selected}>
      <Handle type="target" position={Position.Left} style={side} isConnectable={false} />
      <Shape kind={c.kind} />
      <span className="sr-only">{KIND[c.kind]}</span>
      <strong title={c.name}>{c.name}</strong>
      {detail && <small title={detail}>{detail}</small>}
      {c.status === 'proposed' ? <em>proposto</em> : c.confidence === 'assumed' && <em>suposto</em>}
      <Handle type="source" position={Position.Right} style={side} isConnectable={false} />
    </div>
  );
}

const toPath = (points: Point[]) => points.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');

function stepPath(p: EdgeProps<StepEdge>): [string, Point] {
  const { route, label, lane, port, moved } = p.data!;
  if (!moved && route && label) return [toPath(route), label];
  if (!lane) {
    const [path, x, y] = getSmoothStepPath(p);
    return [path, { x, y }];
  }

  // Separate both the endpoints and the numbered midpoints of parallel steps.
  const { sourceX: sx, targetX: tx } = p;
  const sy = p.sourceY + port;
  const ty = p.targetY + port;
  const x = (sx + tx) / 2;
  const y = (p.sourceY + p.targetY) / 2 + lane * 34;
  const bend = Math.max(24, Math.abs(tx - sx) / 4);
  return [
    `M${sx} ${sy} C${sx + bend} ${sy} ${x - bend} ${y} ${x} ${y} S${tx - bend} ${ty} ${tx} ${ty}`,
    { x, y },
  ];
}

function StepView(p: EdgeProps<StepEdge>) {
  const [hovered, setHovered] = useState(false);
  const highlighted = p.selected || hovered;
  const { step } = p.data!;
  const [path, at] = stepPath(p);
  return (
    <>
      <g onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
        <BaseEdge
          id={p.id}
          path={path}
          markerEnd={p.markerEnd}
          className={`edge ${step.mode} ${highlighted ? 'highlighted' : ''}`}
        />
      </g>
      <EdgeLabelRenderer>
        <span
          className="edge-label"
          data-highlighted={highlighted}
          style={{ transform: `translate(-50%, -50%) translate(${at.x}px, ${at.y}px)` }}
        >
          {step.order}
        </span>
      </EdgeLabelRenderer>
    </>
  );
}

export const nodeTypes = { component: ComponentView };
export const edgeTypes = { step: StepView };
