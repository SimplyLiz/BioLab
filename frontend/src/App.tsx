import { useEffect, useState } from "react";
import { GeneSearch } from "./components/GeneSearch";
import { PipelineStatus } from "./components/PipelineStatus";
import { GeneOverview } from "./components/GeneOverview";
import { SequencePanel } from "./components/SequencePanel";
import { AnnotationPanel } from "./components/AnnotationPanel";
import { GenomeCircle } from "./components/GenomeCircle";
import { GenomeOverview } from "./components/GenomeOverview";
import { CellSimulation } from "./components/CellSimulation";
import { GeneDetail } from "./components/GeneDetail";
import { SimulationDashboard } from "./components/SimulationDashboard";
import { ResearchDashboard } from "./components/ResearchDashboard";
import { useGeneStore } from "./store";
import { useAutoResearch } from "./hooks/useAutoResearch";

const USAGE_API = `${location.protocol}//${location.host}/api/v1/usage`;

function UsageIndicator({ active }: { active: boolean }) {
  const [data, setData] = useState<{
    total_calls: number;
    total_tokens: number;
    estimated_cost_usd: number;
  } | null>(null);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const poll = () => {
      fetch(`${USAGE_API}/session`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (!cancelled && d) setData(d); })
        .catch(() => {});
    };
    poll();
    const id = setInterval(poll, 10_000);
    return () => { cancelled = true; clearInterval(id); };
  }, [active]);

  if (!data || data.total_calls === 0) return null;

  const tokens =
    data.total_tokens >= 1000
      ? `${(data.total_tokens / 1000).toFixed(0)}K`
      : `${data.total_tokens}`;

  return (
    <div className="usage-indicator">
      AI Usage: {data.total_calls} calls &middot; {tokens} tokens &middot; ~$
      {data.estimated_cost_usd.toFixed(2)}
    </div>
  );
}

function AutoResearchBar({
  currentGene,
  completed,
  totalQueued,
  progress,
}: {
  currentGene: string | null;
  completed: number;
  totalQueued: number;
  progress: number;
}) {
  const pct = Math.round(progress * 100);
  return (
    <div className="auto-research-bar">
      <div className="arb-header">
        <span className="arb-label">Auto-Research</span>
        <span className="arb-status">
          {currentGene
            ? `Researching ${currentGene} (${completed + 1} of ${totalQueued} unknown genes)`
            : `Completed ${completed} of ${totalQueued} genes`}
        </span>
        <span className="arb-pct">{pct}%</span>
      </div>
      <div className="arb-track">
        <div className="arb-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function App() {
  const { mode, geneRecord, genome, selectedGene, isAnalyzing } = useGeneStore();
  const {
    autoResearchActive,
    currentGene,
    completed,
    totalQueued,
    progress,
    hydrating,
    showSearch,
    toggleSearch,
  } = useAutoResearch();

  const genomeLoaded = mode === "genome" && genome;

  return (
    <div className="app">
      {/* Compact header when genome is loaded, full search otherwise */}
      {genomeLoaded && !showSearch ? (
        <header className="app-header compact-header">
          <div className="compact-header-row">
            <h1 className="logo compact-logo">
              <span className="logo-gene">Gene</span>
              <span className="logo-life">Life</span>
            </h1>
            <span className="compact-organism">{genome.organism}</span>
            <button className="compact-search-toggle" onClick={toggleSearch}>
              Search
            </button>
          </div>
        </header>
      ) : (
        <header className="app-header">
          <GeneSearch />
          {genomeLoaded && (
            <button className="compact-search-toggle" onClick={toggleSearch} style={{ marginTop: "0.5rem" }}>
              Hide Search
            </button>
          )}
        </header>
      )}

      {hydrating && !genome && !isAnalyzing && (
        <div className="hydrating-indicator">Loading genome from database...</div>
      )}

      {autoResearchActive && (
        <AutoResearchBar
          currentGene={currentGene}
          completed={completed}
          totalQueued={totalQueued}
          progress={progress}
        />
      )}

      <UsageIndicator active={autoResearchActive || isAnalyzing} />

      <PipelineStatus />

      {/* Single gene mode */}
      {mode === "gene" && geneRecord && (
        <main className="results">
          <GeneOverview />
          <div className="analysis-grid">
            <SequencePanel />
            <AnnotationPanel />
          </div>
        </main>
      )}

      {/* Genome mode */}
      {mode === "genome" && genome && (
        <main className="results">
          <GenomeOverview />
          <div className={`genome-viz-grid ${selectedGene ? "gene-selected" : ""}`}>
            <div className="panel genome-circle-panel">
              <h2 className="panel-title">Genome Map</h2>
              <p className="panel-sub">Click a gene to inspect it. Red = unknown function.</p>
              <GenomeCircle />
            </div>
            <div className="right-stack">
              {selectedGene && <GeneDetail />}
              <div className="panel cell-sim-panel">
                <h2 className="panel-title">Virtual Cell</h2>
                <p className="panel-sub">Minimal synthetic cell — alive on screen</p>
                <CellSimulation />
              </div>
            </div>
          </div>
          <SimulationDashboard />
          <ResearchDashboard />
        </main>
      )}
    </div>
  );
}
