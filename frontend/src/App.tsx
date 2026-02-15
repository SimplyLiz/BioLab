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

export function App() {
  const { mode, geneRecord, genome, selectedGene } = useGeneStore();

  return (
    <div className="app">
      <header className="app-header">
        <GeneSearch />
      </header>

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
