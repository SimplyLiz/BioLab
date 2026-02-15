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
import { ResearchSidebar } from "./components/ResearchSidebar";
import { useGeneStore } from "./store";
import { useResearchManager } from "./hooks/useAutoResearch";

const USAGE_API = `${location.protocol}//${location.host}/api/v1/usage`;

interface UsageSession {
  total_calls: number;
  total_prompt_tokens: number;
  total_completion_tokens: number;
  total_tokens: number;
  estimated_cost_usd: number;
}

interface UsageCall {
  timestamp: string;
  provider: string;
  model: string;
  gene_name: string | null;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  estimated_cost_usd: number;
  duration_ms: number;
  success: boolean;
}

function UsagePanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [session, setSession] = useState<UsageSession | null>(null);
  const [calls, setCalls] = useState<UsageCall[]>([]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const poll = () => {
      Promise.all([
        fetch(`${USAGE_API}/session`).then((r) => (r.ok ? r.json() : null)),
        fetch(`${USAGE_API}/recent?limit=30`).then((r) => (r.ok ? r.json() : null)),
      ])
        .then(([s, c]) => {
          if (cancelled) return;
          if (s) setSession(s);
          if (c) setCalls(Array.isArray(c) ? c : c.calls ?? []);
        })
        .catch(() => {});
    };

    poll();
    const id = setInterval(poll, 10_000);
    return () => { cancelled = true; clearInterval(id); };
  }, [open]);

  if (!open) return null;

  const fmtTokens = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}K` : `${n}`);
  const fmtTime = (ts: string) => {
    try {
      const d = new Date(ts);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    } catch { return ts; }
  };

  return (
    <div className="usage-panel panel">
      <div className="usage-panel-header">
        <h2 className="panel-title" style={{ marginBottom: 0 }}>AI Usage</h2>
        <button className="close-btn" onClick={onClose}>X</button>
      </div>

      {session && (
        <div className="stats-grid" style={{ marginTop: "1rem" }}>
          <div className="stat-card">
            <div className="stat-value">{session.total_calls}</div>
            <div className="stat-label">Total Calls</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{fmtTokens(session.total_prompt_tokens)}</div>
            <div className="stat-label">Prompt Tokens</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{fmtTokens(session.total_completion_tokens)}</div>
            <div className="stat-label">Completion Tokens</div>
          </div>
          <div className="stat-card">
            <div className="stat-value usage-cost">${session.estimated_cost_usd.toFixed(3)}</div>
            <div className="stat-label">Est. Cost</div>
          </div>
        </div>
      )}

      {calls.length > 0 && (
        <div className="usage-log-table-wrap">
          <table className="data-table usage-log-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Provider</th>
                <th>Model</th>
                <th>Gene</th>
                <th>Tokens</th>
                <th>Cost</th>
                <th>Duration</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {calls.map((c, i) => (
                <tr key={i}>
                  <td>{fmtTime(c.timestamp)}</td>
                  <td>{c.provider}</td>
                  <td>{c.model}</td>
                  <td>{c.gene_name ?? "\u2014"}</td>
                  <td>{fmtTokens(c.total_tokens)}</td>
                  <td className="usage-cost">${c.estimated_cost_usd.toFixed(4)}</td>
                  <td>{(c.duration_ms / 1000).toFixed(1)}s</td>
                  <td>
                    <span className={c.success ? "usage-status-ok" : "usage-status-fail"}>
                      {c.success ? "\u25CF" : "\u25CF"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!session && calls.length === 0 && (
        <p className="text-dim" style={{ marginTop: "1rem" }}>No usage data yet.</p>
      )}
    </div>
  );
}

export function App() {
  const { mode, geneRecord, genome, selectedGene, isAnalyzing } = useGeneStore();
  const { hydrating, showSearch, toggleSearch } = useResearchManager();

  const [showUsage, setShowUsage] = useState(false);
  const genomeLoaded = mode === "genome" && genome;

  return (
    <div className={`app ${genomeLoaded ? "app-wide" : ""}`}>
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
            <button className="compact-search-toggle usage-toggle" onClick={() => setShowUsage((v) => !v)}>
              Usage
            </button>
          </div>
        </header>
      ) : (
        <header className="app-header">
          <GeneSearch />
          <div style={{ display: "flex", justifyContent: "center", gap: "0.5rem", marginTop: "0.5rem" }}>
            {genomeLoaded && (
              <button className="compact-search-toggle" onClick={toggleSearch}>
                Hide Search
              </button>
            )}
            <button className="compact-search-toggle usage-toggle" onClick={() => setShowUsage((v) => !v)}>
              Usage
            </button>
          </div>
        </header>
      )}

      {hydrating && !genome && !isAnalyzing && (
        <div className="hydrating-indicator">Loading genome from database...</div>
      )}

      <UsagePanel open={showUsage} onClose={() => setShowUsage(false)} />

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
        <div className="genome-layout">
          <ResearchSidebar />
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
          </main>
        </div>
      )}
    </div>
  );
}
