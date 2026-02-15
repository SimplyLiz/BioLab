import { useState, useEffect } from "react";
import { useGeneStore } from "../store";
import { useResearch } from "../hooks/useResearch";
import type { ResearchSummary } from "../types";

export function ResearchDashboard() {
  const { genome, isAnalyzing, selectGene } = useGeneStore();
  const { fetchSummary } = useResearch();
  const [summary, setSummary] = useState<ResearchSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"review" | "candidates" | "disagreements">("review");

  // Fetch summary once pipeline is done and we have a genome
  useEffect(() => {
    if (genome && !isAnalyzing) {
      setLoading(true);
      fetchSummary().then((s) => {
        setSummary(s);
        setLoading(false);
      });
    }
  }, [genome, isAnalyzing, fetchSummary]);

  if (!genome || !summary) return null;

  const handleClickGene = (locusTag: string) => {
    const g = genome.genes.find((gene) => gene.locus_tag === locusTag);
    if (g) selectGene(g);
  };

  return (
    <div className="panel research-dashboard">
      <h2 className="panel-title">Research Cycle</h2>

      {loading && <p className="text-dim">Loading research status...</p>}

      {/* Summary row */}
      <div className="research-summary-row">
        <div className="rs-stat">
          <span className="rs-num">{summary.total_stored}</span>
          <span className="rs-label">stored</span>
        </div>
        <div className="rs-stat">
          <span className="rs-num" style={{ color: "#60a5fa" }}>{summary.total_with_evidence}</span>
          <span className="rs-label">with evidence</span>
        </div>
        <div className="rs-stat">
          <span className="rs-num" style={{ color: "#fbbf24" }}>{summary.total_with_hypothesis}</span>
          <span className="rs-label">hypothesized</span>
        </div>
        <div className="rs-stat">
          <span className="rs-num" style={{ color: "#34d399" }}>{summary.total_graduated}</span>
          <span className="rs-label">graduated</span>
        </div>
        <div className="rs-stat">
          <span className="rs-num" style={{ color: "#f87171" }}>{summary.total_unknown}</span>
          <span className="rs-label">unknown</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="research-tabs">
        <button
          className={`research-tab ${tab === "review" ? "active" : ""}`}
          onClick={() => setTab("review")}
        >
          Needs Review ({summary.needs_review.length})
        </button>
        <button
          className={`research-tab ${tab === "candidates" ? "active" : ""}`}
          onClick={() => setTab("candidates")}
        >
          Graduation Candidates ({summary.graduation_candidates.length})
        </button>
        <button
          className={`research-tab ${tab === "disagreements" ? "active" : ""}`}
          onClick={() => setTab("disagreements")}
        >
          Disagreements ({summary.disagreements.length})
        </button>
      </div>

      {/* Tab content */}
      <div className="research-tab-content">
        {tab === "review" && (
          <div className="research-list">
            {summary.needs_review.length === 0 && (
              <p className="text-dim">No genes with DRAFT hypotheses</p>
            )}
            {summary.needs_review.map((item) => (
              <div
                key={item.locus_tag}
                className="research-list-item"
                onClick={() => handleClickGene(item.locus_tag)}
              >
                <span className="rli-tag">{item.locus_tag}</span>
                <span className="rli-title">{item.hypothesis_title}</span>
                <span className="rli-conf">{((item.confidence ?? 0) * 100).toFixed(0)}%</span>
              </div>
            ))}
          </div>
        )}

        {tab === "candidates" && (
          <div className="research-list">
            {summary.graduation_candidates.length === 0 && (
              <p className="text-dim">No graduation candidates yet</p>
            )}
            {summary.graduation_candidates.map((item) => (
              <div
                key={item.locus_tag}
                className="research-list-item"
                onClick={() => handleClickGene(item.locus_tag)}
              >
                <span className="rli-tag">{item.locus_tag}</span>
                <span className="rli-title">{item.proposed_function}</span>
                <span className="rli-conf" style={{ color: "#34d399" }}>
                  {((item.confidence ?? 0) * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        )}

        {tab === "disagreements" && (
          <div className="research-list">
            {summary.disagreements.length === 0 && (
              <p className="text-dim">No evidence disagreements detected</p>
            )}
            {summary.disagreements.map((item) => (
              <div
                key={item.locus_tag}
                className="research-list-item"
                onClick={() => handleClickGene(item.locus_tag)}
              >
                <span className="rli-tag">{item.locus_tag}</span>
                <span className="rli-title" style={{ color: "#f87171" }}>
                  {item.top_disagreement}
                </span>
                <span className="rli-conf">
                  {item.disagreement_count} conflict{item.disagreement_count !== 1 ? "s" : ""}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
