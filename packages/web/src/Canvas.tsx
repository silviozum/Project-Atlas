import type { Graph } from '@project-atlas/schema';
import { Background, BackgroundVariant, Controls, MarkerType, ReactFlow, useEdgesState, useNodesState, useReactFlow, useViewportStore } from '@xyflow/react';
import { useEffect, useMemo, useState } from 'react';
import { edgeTypes, nodeTypes } from './elements.tsx';
import { layout, type ComponentNode, type StepEdge } from './layout.ts';

const LABELS = {
  'controls.ariaLabel': 'Controles do diagrama',
  'controls.zoomIn.ariaLabel': 'Aproximar',
  'controls.zoomOut.ariaLabel': 'Afastar',
  'controls.fitView.ariaLabel': 'Ajustar à tela',
};

const FIT = { padding: 0.04, maxZoom: 1.2 };

type Props = { graph: Graph; selected?: string; onSelect: (id?: string) => void };

export function Canvas({ graph, selected, onSelect }: Props) {
  const [nodes, setNodes, onNodesChange] = useNodesState<ComponentNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<StepEdge>([]);
  const [resetCount, setResetCount] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let current = true;
    layout(graph).then((result) => {
      if (!current) return;
      setNodes(result.nodes);
      setEdges(result.edges);
      setReady(true);
    });
    return () => {
      current = false;
    };
  }, [graph, setNodes, setEdges]);

  function resetLayout() {
    onSelect(undefined);
    setNodes((current) => current.map((node) => ({ ...node, position: node.data.origin })));
    // Fit the original layout using the same viewport initialization as first render.
    setResetCount((count) => count + 1);
  }

  // Selection lives in App because the panel can select too.
  const shownNodes = useMemo(() => nodes.map((n) => ({ ...n, selected: n.id === selected })), [nodes, selected]);
  const shownEdges = useMemo(() => {
    const moved = new Set(nodes.filter(({ position, data }) =>
      position.x !== data.origin.x || position.y !== data.origin.y,
    ).map((node) => node.id));
    return edges.map((edge) => ({
      ...edge,
      selected: edge.id === selected,
      data: { ...edge.data!, moved: moved.has(edge.source) || moved.has(edge.target) },
    }));
  }, [edges, nodes, selected]);

  return (
    <main>
      {ready && (
        <ReactFlow
          key={resetCount}
          nodes={shownNodes}
          edges={shownEdges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          defaultEdgeOptions={{ markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--line)', width: 18, height: 18 } }}
          onNodeClick={(_, n) => onSelect(n.id)}
          onEdgeClick={(_, e) => onSelect(e.id)}
          onPaneClick={() => onSelect(undefined)}
          deleteKeyCode={null}
          nodesConnectable={false}
          minZoom={0.2}
          ariaLabelConfig={LABELS}
          fitView
          fitViewOptions={FIT}
        >
          <DiagramGrid />
          <Controls showInteractive={false} />
          <Refit />
        </ReactFlow>
      )}
      <button
        type="button"
        className="reset-layout"
        title="Restaurar layout inicial"
        aria-label="Restaurar layout inicial"
        disabled={!ready}
        onClick={resetLayout}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 4v6h6M3.5 10a9 9 0 1 1 2.1 8.3" />
        </svg>
      </button>
    </main>
  );
}

/** Wait for the panel to settle before fitting the graph. */
function Refit() {
  const width = useViewportStore((s) => s.width);
  const height = useViewportStore((s) => s.height);
  const { fitView } = useReactFlow();
  useEffect(() => {
    if (!width || !height) return;
    const timer = window.setTimeout(() => fitView(FIT), 120);
    return () => window.clearTimeout(timer);
  }, [width, height, fitView]);
  return null;
}

// Keep the dots legible when fitting a large diagram into a small viewport.
function DiagramGrid() {
  const zoom = useViewportStore((state) => state.transform[2]);
  return <Background variant={BackgroundVariant.Dots} gap={Math.max(24, 18 / zoom)} size={2 / zoom} color="var(--grid)" />;
}
