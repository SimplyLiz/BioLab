import { useParams } from "react-router-dom";
import { ResearchSidebar } from "../components/ResearchSidebar";
import { useGeneStore } from "../store";
import { useGenomeLoader } from "../hooks/useGenomes";

export function ResearchPage() {
  const { genomeId } = useParams();
  useGenomeLoader(genomeId);

  const genome = useGeneStore((s) => s.genome);

  if (!genome) {
    return <div className="page-loading">Loading research...</div>;
  }

  return (
    <div className="page research-page">
      <ResearchSidebar />
    </div>
  );
}
