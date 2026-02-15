import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useGenomes } from "../hooks/useGenomes";
import type { GenomeSummary } from "../types";

export function GenomeSelectorPage() {
  const navigate = useNavigate();
  const { genomes, fetchGenomes, selectGenome } = useGenomes();
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchGenomes();
  }, [fetchGenomes]);

  // If only one genome and coming from /, auto-redirect
  useEffect(() => {
    if (genomes.length === 1) {
      const lastId = localStorage.getItem("biolab_last_genome");
      if (lastId) {
        navigate(`/g/${lastId}`, { replace: true });
      }
    }
  }, [genomes, navigate]);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);

    const form = new FormData();
    form.append("file", file);

    try {
      const res = await fetch(`${location.protocol}//${location.host}/api/v1/genomes/import`, {
        method: "POST",
        body: form,
      });
      if (res.ok) {
        await fetchGenomes();
      }
    } catch {
      // silent
    } finally {
      setUploading(false);
    }
  };

  const fmtBp = (n: number) => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)} Mbp`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)} kbp`;
    return `${n} bp`;
  };

  return (
    <div className="genome-selector-page">
      <header className="genome-selector-header">
        <h1 className="logo">
          <span className="logo-gene">Gene</span>
          <span className="logo-life">Life</span>
        </h1>
        <p className="genome-selector-tagline">Select a genome to explore</p>
      </header>

      <div className="genome-card-grid">
        {genomes.map((g: GenomeSummary) => (
          <button
            key={g.genome_id}
            className="genome-card"
            onClick={() => selectGenome(g.genome_id)}
          >
            <div className="genome-card-accession">{g.accession}</div>
            <div className="genome-card-organism">{g.organism}</div>
            <div className="genome-card-stats">
              <span>{fmtBp(g.genome_length)}</span>
              <span>{g.total_genes} genes</span>
              {g.gc_content != null && <span>GC {g.gc_content.toFixed(1)}%</span>}
            </div>
            <div className="genome-card-badges">
              {g.is_circular && <span className="genome-badge circular">circular</span>}
              {g.genes_unknown > 0 && (
                <span className="genome-badge unknown">{g.genes_unknown} unknown</span>
              )}
            </div>
          </button>
        ))}

        <label className="genome-card genome-card-import">
          <input
            type="file"
            accept=".gb,.gbk,.genbank"
            onChange={handleImport}
            style={{ display: "none" }}
            disabled={uploading}
          />
          <div className="genome-card-import-icon">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5">
              <line x1="16" y1="8" x2="16" y2="24" />
              <line x1="8" y1="16" x2="24" y2="16" />
            </svg>
          </div>
          <div className="genome-card-import-label">
            {uploading ? "Importing..." : "Import Genome"}
          </div>
          <div className="genome-card-import-hint">GenBank format (.gb, .gbk)</div>
        </label>
      </div>

      {genomes.length === 0 && (
        <div className="genome-selector-empty">
          <p>No genomes found. Import a GenBank file to get started.</p>
        </div>
      )}
    </div>
  );
}
