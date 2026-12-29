import { AtlasBackground } from './AtlasBackground.tsx';
import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import '@xyflow/react/dist/style.css';
import './styles.css';

const Design = lazy(() => import('./App.tsx').then(({ App }) => ({ default: App })));

function Home() {
  return (
    <main className="home">
      <AtlasBackground />
      <h1><img src="/project-atlas.svg#animated" alt="Project Atlas" width="424" height="96" /></h1>
      <p lang="en">Explore the infrastructure behind each feature, trace how data flows, and compare scenarios.</p>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {location.pathname === '/' ? <Home /> : (
      <Suspense fallback={<p className="message" role="status">Carregando…</p>}>
        <Design />
      </Suspense>
    )}
  </StrictMode>,
);
