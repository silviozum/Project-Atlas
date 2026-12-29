import { applyScenario, type SystemDesign } from '@project-atlas/schema';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArchitectureJson } from './ArchitectureJson.tsx';
import { Legend } from './Legend.tsx';
import { Canvas } from './Canvas.tsx';
import { loadDesign } from './load.ts';
import { Panel, type Position } from './Panel.tsx';

const defaults = { left: 310, right: 310, bottom: 260 };

export function App() {
  const [design, setDesign] = useState<SystemDesign>();
  const [error, setError] = useState<string>();
  const [scenarioId, setScenarioId] = useState('');
  const [selected, setSelected] = useState<string>();
  const [showJson, setShowJson] = useState(false);
  const [legend, setLegend] = useState(false);
  const [sidebar, setSidebar] = useState(true);
  const [position, setPosition] = useState<Position>(() => window.innerWidth <= 700 ? 'bottom' : 'left');
  const [sizes, setSizes] = useState(defaults);
  const workspace = useRef<HTMLDivElement>(null);
  const [bounds, setBounds] = useState({ width: window.innerWidth, height: window.innerHeight });
  const bottom = position === 'bottom';
  const direction = position === 'left' ? 1 : -1;
  const limit = Math.floor(bottom ? bounds.height * 0.7 : bounds.width * (bounds.width <= 700 ? 0.8 : 0.55));
  const minimum = Math.min(bottom ? 120 : 260, Math.floor(limit * 0.75));
  const size = Math.min(sizes[position], limit);
  const offset = useRef(0);
  const resize = (value: number) => {
    const next = Math.max(minimum, Math.min(limit, Math.round(value)));
    setSizes((prev) => ({ ...prev, [position]: next }));
  };

  useEffect(() => {
    if (!workspace.current) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setBounds({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(workspace.current);
    return () => observer.disconnect();
  }, [design]);

  useEffect(() => {
    loadDesign(location.pathname).then(setDesign, (e: Error) => setError(e.message));
  }, []);

  const scenario = design?.scenarios.find((s) => s.id === scenarioId);
  const graph = useMemo(() => design && (scenario ? applyScenario(design, scenario) : design), [design, scenario]);

  if (error) return <p className="message" role="alert">{error}</p>;
  if (!design || !graph) return <p className="message">Carregando…</p>;

  return (
    <div className="app">
      <header>
        <button
          className="toggle"
          aria-expanded={sidebar}
          aria-controls="sidebar"
          aria-label={sidebar ? 'Esconder painel' : 'Mostrar painel'}
          title={sidebar ? 'Esconder painel' : 'Mostrar painel'}
          onClick={() => setSidebar(!sidebar)}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <rect x="2" y="3" width="16" height="14" rx="2.5" />
            <path d={bottom ? 'M2 12.5H18' : position === 'right' ? 'M12.5 3V17' : 'M7.5 3V17'} />
          </svg>
        </button>
        <img src="/project-atlas.svg" alt="Project Atlas" width="194" height="44" />
        <div>
          <span>{design.project}</span>
          <h1>{design.feature}</h1>
        </div>
      </header>
      <div
        ref={workspace}
        className="workspace"
        data-layout={sidebar ? position : 'closed'}
        style={{ '--panel-size': size + 'px' } as CSSProperties}
      >
        <Panel
          showJson={showJson}
          onJsonChange={setShowJson}
          legend={legend}
          onLegendChange={setLegend}
          hidden={!sidebar}
          position={position}
          onPositionChange={setPosition}
          design={design}
          graph={graph}
          scenario={scenario}
          onScenarioChange={(id) => {
            setScenarioId(id);
            setSelected(undefined);
          }}
          selected={selected}
          onSelect={setSelected}
        />
        {sidebar && (
          <div
            className="splitter"
            role="separator"
            tabIndex={0}
            aria-label={bottom ? 'Altura do painel' : 'Largura do painel'}
            aria-controls="sidebar"
            aria-orientation={bottom ? 'horizontal' : 'vertical'}
            aria-valuemin={minimum}
            aria-valuemax={limit}
            aria-valuenow={size}
            aria-valuetext={size + ' pixels'}
            title="Arraste ou use as setas para ajustar. Clique duas vezes para restaurar."
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0) return;
              offset.current = direction * (bottom ? e.clientY : e.clientX) - size;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (e.isPrimary && e.currentTarget.hasPointerCapture(e.pointerId)) {
                resize(direction * (bottom ? e.clientY : e.clientX) - offset.current);
              }
            }}
            onDoubleClick={() => resize(defaults[position])}
            onKeyDown={(e) => {
              switch (e.key) {
                case bottom ? 'ArrowUp' : 'ArrowLeft': resize(size - direction * 16); break;
                case bottom ? 'ArrowDown' : 'ArrowRight': resize(size + direction * 16); break;
                case 'Home': resize(minimum); break;
                case 'End': resize(limit); break;
                case 'Enter': resize(defaults[position]); break;
                default: return;
              }
              e.preventDefault();
            }}
          />
        )}
        <Legend visible={legend} onClose={() => setLegend(false)} />
        <ArchitectureJson visible={showJson} onClose={() => setShowJson(false)} />
        <Canvas key={scenarioId} graph={graph} selected={selected} onSelect={setSelected} />
      </div>
    </div>
  );
}
