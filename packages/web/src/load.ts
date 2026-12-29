import { SystemDesign } from '@project-atlas/schema';

export async function loadDesign(pathname: string): Promise<SystemDesign> {
  const res = await fetch(`/api/designs/${encodeURIComponent(pathname.slice(1))}`).catch(() => null);
  if (res?.status === 404) throw new Error('Este mapa não foi encontrado. Ele pode ter expirado: publique de novo para gerar outro link.');
  if (!res?.ok) throw new Error('O servidor não respondeu. Rode "pnpm dev:server" e recarregue a página.');
  return parse(await res.json());
}

function parse(data: unknown): SystemDesign {
  const result = SystemDesign.safeParse(data);
  if (result.success) return result.data;
  throw new Error(`O JSON não segue o schema:\n${result.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('\n')}`);
}
