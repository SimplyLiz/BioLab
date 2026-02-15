import { useCallback, useEffect, useRef, useState } from "react";
import { useGeneStore } from "../store";
import { usePipeline } from "./usePipeline";
import { useGeneAnalysis } from "./useGeneAnalysis";
import type { GenomeGene } from "../types";

const API = `${location.protocol}//${location.host}/api/v1/genes`;

interface ResearchQueueItem {
  locus_tag: string;
  gene_name: string | null;
  product: string | null;
  protein_sequence: string | null;
  priority: number;
}

interface AutoResearchState {
  /** Whether the auto-research loop is actively analyzing genes */
  autoResearchActive: boolean;
  /** The gene currently being analyzed */
  currentGene: string | null;
  /** How many genes have been completed so far */
  completed: number;
  /** Total number of genes queued for research */
  totalQueued: number;
  /** Progress fraction 0–1 */
  progress: number;
  /** Whether we're in the initial hydration/pipeline phase */
  hydrating: boolean;
  /** Whether the search UI should be shown (collapsed by default once genome loads) */
  showSearch: boolean;
  toggleSearch: () => void;
}

export function useAutoResearch(): AutoResearchState {
  const { genome, isAnalyzing, handleEvent, geneAnalysisStatus, selectedGene } =
    useGeneStore();
  const { analyze: triggerPipeline } = usePipeline();
  const { analyzeGene } = useGeneAnalysis();

  const [hydrating, setHydrating] = useState(true);
  const [showSearch, setShowSearch] = useState(false);
  const [autoResearchActive, setAutoResearchActive] = useState(false);
  const [currentGene, setCurrentGene] = useState<string | null>(null);
  const [completed, setCompleted] = useState(0);
  const [totalQueued, setTotalQueued] = useState(0);
  const [queue, setQueue] = useState<ResearchQueueItem[]>([]);

  // Refs for tracking the sequential loop
  const queueIndexRef = useRef(0);
  const loopActiveRef = useRef(false);
  const hasInitRef = useRef(false);

  const toggleSearch = useCallback(() => setShowSearch((s) => !s), []);

  // ── Phase 1: Hydrate or trigger pipeline on mount ──────────────
  useEffect(() => {
    if (hasInitRef.current) return;
    hasInitRef.current = true;

    (async () => {
      try {
        const res = await fetch(`${API}/genome/status`);
        if (!res.ok) {
          setHydrating(false);
          setShowSearch(true);
          return;
        }
        const status = await res.json();

        if (status.has_genome) {
          // DB has genes — hydrate
          const hydRes = await fetch(`${API}/genome/hydrate`);
          if (hydRes.ok) {
            const genomeData = await hydRes.json();
            // Inject as synthetic genome_ingest event
            handleEvent({
              stage: "genome_ingest",
              status: "completed",
              data: genomeData,
              error: null,
              progress: 1.0,
            });
          }
          setHydrating(false);
        } else {
          // No genes in DB — auto-trigger the pipeline
          setHydrating(false);
          triggerPipeline("JCVI-syn3.0");
        }
      } catch {
        setHydrating(false);
        setShowSearch(true);
      }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Phase 2: Fetch research queue once genome is loaded ────────
  useEffect(() => {
    if (!genome || isAnalyzing || autoResearchActive || loopActiveRef.current) return;

    (async () => {
      try {
        const res = await fetch(`${API}/research/queue?limit=50`);
        if (!res.ok) return;
        const items: ResearchQueueItem[] = await res.json();
        if (items.length === 0) return;

        setQueue(items);
        setTotalQueued(items.length);
        setCompleted(0);
        queueIndexRef.current = 0;
        setAutoResearchActive(true);
        loopActiveRef.current = true;
      } catch {
        // Silently skip if queue fetch fails
      }
    })();
  }, [genome, isAnalyzing]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Phase 3: Sequential gene processing loop ───────────────────
  useEffect(() => {
    if (!autoResearchActive || !loopActiveRef.current) return;
    if (!genome) return;

    // Don't start a new analysis while one is running or user is interacting
    if (
      geneAnalysisStatus === "running" ||
      selectedGene !== null
    ) {
      return;
    }

    const idx = queueIndexRef.current;

    // Check if the previous analysis completed/failed — advance
    if (currentGene && (geneAnalysisStatus === "completed" || geneAnalysisStatus === "failed")) {
      const nextIdx = idx + 1;
      if (nextIdx >= queue.length) {
        // All done
        setAutoResearchActive(false);
        loopActiveRef.current = false;
        setCurrentGene(null);
        setCompleted(queue.length);
        return;
      }
      queueIndexRef.current = nextIdx;
      setCompleted(idx + 1);
      // Delay before next gene
      const timer = setTimeout(() => {
        launchNext(nextIdx);
      }, 2000);
      return () => clearTimeout(timer);
    }

    // First launch or recovering from no currentGene
    if (!currentGene && queue.length > 0) {
      launchNext(idx);
    }

    function launchNext(i: number) {
      const item = queue[i];
      if (!item) return;

      // Find the gene in the genome's gene list
      const genomeGene = genome!.genes.find(
        (g: GenomeGene) => g.locus_tag === item.locus_tag
      );
      if (!genomeGene || !genomeGene.protein_sequence) {
        // Skip genes without protein sequence
        queueIndexRef.current = i + 1;
        setCompleted((c) => c + 1);
        if (i + 1 >= queue.length) {
          setAutoResearchActive(false);
          loopActiveRef.current = false;
          setCurrentGene(null);
        }
        return;
      }

      setCurrentGene(item.locus_tag);
      analyzeGene(genomeGene);
    }
  }, [
    autoResearchActive,
    genome,
    geneAnalysisStatus,
    currentGene,
    queue,
    selectedGene,
    analyzeGene,
  ]);

  const progress = totalQueued > 0 ? completed / totalQueued : 0;

  return {
    autoResearchActive,
    currentGene,
    completed,
    totalQueued,
    progress,
    hydrating,
    showSearch,
    toggleSearch,
  };
}
