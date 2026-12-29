import { SystemDesign } from '@project-atlas/schema';
import { useEffect, useMemo, useState } from 'react';
import { FloatingWindow } from './FloatingWindow.tsx';

function highlight(json: string) {
  // Only tokenize serialized JSON. Keep punctuation and whitespace as plain text.
  const parts = json.split(/("(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null)/g);
  return parts.map((part, i) => {
    if (i % 2 === 0) return part;
    let kind = 'literal';
    if (part.startsWith('"')) kind = parts[i + 1]?.startsWith(':') ? 'key' : 'string';
    else if (/^[-\d]/.test(part)) kind = 'number';
    return <span key={i} className={'json-' + kind}>{part}</span>;
  });
}

function SchemaContent() {
  const { json, code } = useMemo(() => {
    const json = JSON.stringify(SystemDesign.toJSONSchema({ io: 'input' }), null, 2);
    return { json, code: highlight(json) };
  }, []);
  const [status, setStatus] = useState('');
  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => setStatus(''), 3000);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(json);
      setStatus('Copiado!');
    } catch {
      setStatus('Não foi possível copiar. Selecione o texto e copie manualmente.');
    }
  }

  return (
    <div className="json-view" data-no-drag>
      <div className="json-toolbar">
        <span role="status">{status}</span>
        <button type="button" aria-label="Copiar JSON" title="Copiar JSON" onClick={copy}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <rect x="8" y="8" width="13" height="13" rx="2" />
            <path d="M15 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h1" />
          </svg>
        </button>
      </div>
      <pre tabIndex={0}><code>{code}</code></pre>
    </div>
  );
}

export function ArchitectureJson({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <FloatingWindow title="JSON Schema" visible={visible} onClose={onClose} width={480} initialPosition={{ x: 0, y: 0 }}>
      <SchemaContent />
    </FloatingWindow>
  );
}
