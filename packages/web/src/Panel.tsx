import { describeEvidence, type Component, type Graph, type Scenario, type Step, type SystemDesign } from '@project-atlas/schema';
import { KIND } from './elements.tsx';
import { Shape } from './shapes.tsx';

const positions = [
  { value: 'left', label: 'Esquerda', path: 'M5 5h5v14H5z' },
  { value: 'right', label: 'Direita', path: 'M14 5h5v14h-5z' },
  { value: 'bottom', label: 'Embaixo', path: 'M5 14h14v5H5z' },
] as const;

export type Position = typeof positions[number]['value'];

type Settings = {
  onScenarioChange: (id: string) => void;
  showJson: boolean;
  onJsonChange: (visible: boolean) => void;
  legend: boolean;
  onLegendChange: (visible: boolean) => void;
  position: Position;
  onPositionChange: (position: Position) => void;
};

type Props = Settings & {
  hidden: boolean;
  design: SystemDesign;
  graph: Graph;
  scenario?: Scenario;
  selected?: string;
  onSelect: (id?: string) => void;
};

export function Panel({ hidden, design, graph, scenario, selected, onSelect, ...settings }: Props) {
  const name = (id: string) => graph.components.find((c) => c.id === id)?.name ?? id;
  const component = graph.components.find((c) => c.id === selected);

  return (
    <aside id="sidebar" hidden={hidden}>
      {!hidden && <PanelSettings {...settings} scenarios={design.scenarios} scenarioId={scenario?.id ?? ''} />}
      {component && (
        <section>
          <button className="back" onClick={() => onSelect(undefined)}>← Voltar ao fluxo</button>
          <div className="title" data-kind={component.kind} data-status={component.status}>
            <Shape kind={component.kind} />
            <div>
              <h2>{component.name}</h2>
              <p>{[KIND[component.kind], component.tech].filter(Boolean).join(' · ')}</p>
            </div>
          </div>
          <details open>
            <summary>Capacidade</summary>
            <Capacity component={component} />
          </details>
          <details open>
            <summary>Evidências</summary>
            <Proof item={component} />
          </details>
        </section>
      )}
      <div hidden={!!component}>
        <details open>
          <summary>Resumo</summary>
          <p>{scenario ? scenario.rationale : design.summary}</p>
        </details>
        <details open>
          <summary>Fluxo</summary>
          <ol>
            {graph.steps.map((s) => (
              <li key={s.id}>
                <button className="step" aria-pressed={s.id === selected} onClick={() => onSelect(s.id === selected ? undefined : s.id)}>
                  <b>{s.order}</b>
                  <span>
                    {s.action}
                    <small>{name(s.from)} → {name(s.to)}{s.mode === 'async' && ' · assíncrono'}</small>
                  </span>
                </button>
                {s.id === selected && <Proof item={s} />}
              </li>
            ))}
          </ol>
        </details>
        {design.openQuestions.length > 0 && (
          <details open>
            <summary>Perguntas em aberto</summary>
            <ul>{design.openQuestions.map((q) => <li key={q}>{q}</li>)}</ul>
          </details>
        )}
      </div>
    </aside>
  );
}

function PanelSettings({
  scenarios, scenarioId, onScenarioChange, position, onPositionChange, legend, onLegendChange, showJson, onJsonChange,
}: Settings & { scenarios: Scenario[]; scenarioId: string }) {
  return (
    <>
      <button
        className="panel-settings"
        popoverTarget="panel-options"
        aria-label="Configurações do painel"
        title="Configurações do painel"
      >
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path strokeLinejoin="round" d="M10 2h4l.6 2.6 2.1.9L19 4.2 21.8 7l-1.3 2.3.9 2.1L24 12v4l-2.6.6-.9 2.1 1.3 2.3-2.8 2.8-2.3-1.3-2.1.9L14 26h-4l-.6-2.6-2.1-.9L5 23.8 2.2 21l1.3-2.3-.9-2.1L0 16v-4l2.6-.6.9-2.1L2.2 7 5 4.2l2.3 1.3 2.1-.9Z" transform="translate(2 .33) scale(.833)" />
          <circle cx="12" cy="12" r="3.5" />
        </svg>
      </button>
      <div id="panel-options" popover="auto" role="group" aria-label="Configurações do painel">
        {scenarios.length > 0 && (
          <label className="scenario-setting">
            <strong>Cenário</strong>
            <select value={scenarioId} onChange={(e) => onScenarioChange(e.target.value)}>
              <option value="">Estado atual</option>
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>{s.title}</option>
              ))}
            </select>
          </label>
        )}
        <strong>Posição do painel</strong>
        <div className="position-options" role="group" aria-label="Posição do painel">
          {positions.map(({ value, label, path }) => (
            <button
              key={value}
              aria-pressed={position === value}
              popoverTarget="panel-options"
              popoverTargetAction="hide"
              onClick={() => onPositionChange(value)}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                <rect x="2" y="2" width="20" height="20" rx="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
                <path d={path} fill="currentColor" />
              </svg>
              {label}
            </button>
          ))}
        </div>
        <label className="window-toggle">
          Exibir legenda
          <input type="checkbox" checked={legend} onChange={(e) => onLegendChange(e.target.checked)} />
        </label>
        <label className="window-toggle">
          Exibir JSON Schema
          <input type="checkbox" checked={showJson} onChange={(e) => onJsonChange(e.target.checked)} />
        </label>
      </div>
    </>
  );
}

function Capacity({ component: { capacity } }: { component: Component }) {
  const rows = [
    ['Réplicas', capacity.replicas],
    ['RPS máximo', capacity.maxRps],
    ['Conexões máximas', capacity.maxConnections],
  ] as const;
  return (
    <dl>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value?.toLocaleString('pt-BR') ?? 'desconhecido'}</dd>
        </div>
      ))}
    </dl>
  );
}

function Proof({ item }: { item: Component | Step }) {
  return (
    <div className="proof" data-confidence={item.confidence}>
      <b>{item.confidence === 'confirmed' ? 'Confirmado' : 'Suposição, ainda não confirmada'}</b>
      {item.evidence.map((e, i) => {
        const { label, href } = describeEvidence(e);
        return href ? <a key={i} href={href} target="_blank" rel="noreferrer">{label}</a> : <span key={i}>{label}</span>;
      })}
    </div>
  );
}
