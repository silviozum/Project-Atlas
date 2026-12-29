import { FloatingWindow } from './FloatingWindow.tsx';

const entries = [
  ['sync', 'Síncrona', 'A origem aguarda a resposta.'],
  ['async', 'Assíncrona', 'A origem segue sem esperar a conclusão.'],
  ['highlighted', 'Em destaque', 'Conexão selecionada ou sob o cursor.'],
] as const;

export function Legend({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <FloatingWindow title="Legenda" ariaLabel="Legenda do diagrama" visible={visible} onClose={onClose}>
      <div className="legend">
        {entries.map(([type, title, description]) => (
          <div key={type}>
            <svg width="44" height="22" aria-hidden="true">
              <path className={`edge ${type}`} d="M1 11H43" />
            </svg>
            <div><b>{title}</b><p>{description}</p></div>
          </div>
        ))}
      </div>
    </FloatingWindow>
  );
}
