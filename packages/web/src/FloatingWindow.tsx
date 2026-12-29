import { useId, useRef, useState, type ReactNode } from 'react';
import { resizeBounds, type Bounds, type Edge } from './windowBounds.ts';
import './FloatingWindow.css';

const edges: Edge[] = ['w', 'e', 'n', 's', 'nw', 'ne', 'sw', 'se'];

type Point = { x: number; y: number };

type Props = {
  title: string;
  ariaLabel?: string;
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  width?: number;
  initialPosition?: Point;
};

const interactive = 'button, a, input, select, textarea, label, summary, [contenteditable], [tabindex], [data-no-drag]';

export function FloatingWindow({ title, ariaLabel, visible, onClose, children, width = 278, initialPosition }: Props) {
  const bodyId = useId();
  const [expanded, setExpanded] = useState(true);
  const toggleLabel = `${expanded ? 'Recolher' : 'Expandir'} ${title.toLocaleLowerCase('pt-BR')}`;
  const [position, setPosition] = useState(initialPosition);
  const [size, setSize] = useState<{ width: number; height?: number }>({ width });
  const drag = useRef<{ id: number; pointer: Point; start: Bounds; edge?: Edge } | undefined>(undefined);
  if (!visible) return null;

  function move(el: HTMLElement, x: number, y: number) {
    const bounds = el.parentElement!;
    setPosition({
      x: Math.max(0, Math.min(x, bounds.clientWidth - el.offsetWidth)),
      y: Math.max(0, Math.min(y, bounds.clientHeight - el.offsetHeight)),
    });
  }

  return (
    <div className="floating-area">
      <section
        className="floating-window"
        aria-label={ariaLabel ?? title}
        data-sized={size.height !== undefined}
        tabIndex={0}
        style={{
          width: size.width,
          height: expanded ? size.height : undefined,
          transform: position && `translate(clamp(0px, ${position.x}px, 100cqw - 100%), clamp(0px, ${position.y}px, 100cqh - 100%))`,
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          const control = (e.target as Element).closest(interactive);
          if (control && control !== e.currentTarget) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const area = e.currentTarget.parentElement!.getBoundingClientRect();
          drag.current = {
            id: e.pointerId,
            edge: (e.target as HTMLElement).dataset.resize as Edge | undefined,
            pointer: { x: e.clientX, y: e.clientY },
            start: { x: rect.left - area.left, y: rect.top - area.top, width: rect.width, height: rect.height },
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const gesture = drag.current;
          if (!gesture || gesture.id !== e.pointerId) return;
          const { start, pointer, edge } = gesture;
          const dx = e.clientX - pointer.x;
          const dy = e.clientY - pointer.y;
          if (!edge) return move(e.currentTarget, start.x + dx, start.y + dy);
          const area = e.currentTarget.parentElement!.getBoundingClientRect();
          const next = resizeBounds(start, edge, dx, dy, area);
          setPosition({ x: next.x, y: next.y });
          setSize({ width: next.width, height: expanded ? next.height : size.height });
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.id === e.pointerId) drag.current = undefined;
        }}
        onKeyDown={(e) => {
          if (e.defaultPrevented) return;
          if (e.key === 'Escape') return onClose();
          if (e.target !== e.currentTarget) return;
          const el = e.currentTarget;
          const rect = el.getBoundingClientRect();
          const bounds = el.parentElement!.getBoundingClientRect();
          let x = rect.left - bounds.left;
          let y = rect.top - bounds.top;
          switch (e.key) {
            case 'ArrowLeft': x -= 16; break;
            case 'ArrowRight': x += 16; break;
            case 'ArrowUp': y -= 16; break;
            case 'ArrowDown': y += 16; break;
            default: return;
          }
          e.preventDefault();
          move(el, x, y);
        }}
      >
        <div className="floating-heading" title="Arraste ou use as setas para mover">
          <svg width="12" height="18" fill="currentColor" aria-hidden="true">
            {[3, 9, 15].map((y) => <g key={y}><circle cx="3" cy={y} r="1.4" /><circle cx="9" cy={y} r="1.4" /></g>)}
          </svg>
          <strong>{title}</strong>
          <button
            type="button"
            aria-label={toggleLabel}
            title={toggleLabel}
            aria-expanded={expanded}
            aria-controls={bodyId}
            onClick={() => setExpanded((current) => !current)}
          >
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M5 12.5 10 7.5 15 12.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" aria-label={`Fechar ${title.toLocaleLowerCase('pt-BR')}`} onClick={onClose}>×</button>
        </div>
        <div id={bodyId} className="floating-body" hidden={!expanded}>{children}</div>
        {edges.map((edge) => (expanded || edge === 'w' || edge === 'e') && (
          <span key={edge} aria-hidden="true" data-resize={edge} style={{ cursor: edge + '-resize' }} />
        ))}
      </section>
    </div>
  );
}
