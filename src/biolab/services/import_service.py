"""Import service -- bridges parsers to DB."""

from pathlib import Path

from sqlalchemy.orm import Session

from biolab.exceptions import ImportError_, ParseError
from biolab.ingestion.genbank import ParsedGene, parse_genbank
from biolab.ingestion.fasta import parse_fasta
from biolab.db.models.gene import Gene


def _is_unknown_function(product: str | None) -> bool:
    """Check if a gene product indicates unknown function."""
    if not product:
        return True
    product_lower = product.lower()
    return any(
        term in product_lower
        for term in ["hypothetical", "uncharacterized", "unknown function", "putative"]
    )


def _parsed_gene_to_model(pg: ParsedGene) -> Gene:
    """Convert a parsed gene dataclass to a Gene ORM model."""
    essentiality = "unknown"

    return Gene(
        locus_tag=pg.locus_tag,
        name=pg.name,
        sequence=pg.sequence,
        protein_sequence=pg.protein_sequence,
        length=pg.length,
        strand=pg.strand,
        start=pg.start,
        end=pg.end,
        product=pg.product,
        essentiality=essentiality,
    )


def import_genbank(db: Session, path: Path | str) -> dict:
    """Import genes from a GenBank file into the database."""
    path = Path(path)
    if not path.exists():
        raise ImportError_(f"File not found: {path}")

    try:
        result = parse_genbank(path)
    except Exception as exc:
        raise ParseError(f"Failed to parse GenBank file: {exc}") from exc

    imported = 0
    skipped = 0
    for pg in result.genes:
        existing = db.query(Gene).filter(Gene.locus_tag == pg.locus_tag).first()
        if existing:
            skipped += 1
            continue

        gene = _parsed_gene_to_model(pg)
        db.add(gene)
        imported += 1

    db.commit()

    unknown_count = sum(
        1 for pg in result.genes if _is_unknown_function(pg.product)
    )

    return {
        "file": str(path),
        "accession": result.accession,
        "organism": result.organism,
        "total_features": len(result.genes),
        "imported": imported,
        "skipped": skipped,
        "unknown_function": unknown_count,
    }


def import_fasta(db: Session, path: Path | str) -> dict:
    """Import sequences from a FASTA file as genes (minimal info)."""
    path = Path(path)
    if not path.exists():
        raise ImportError_(f"File not found: {path}")

    try:
        entries = parse_fasta(path)
    except Exception as exc:
        raise ParseError(f"Failed to parse FASTA file: {exc}") from exc

    imported = 0
    skipped = 0
    for entry in entries:
        existing = db.query(Gene).filter(Gene.locus_tag == entry.id).first()
        if existing:
            skipped += 1
            continue

        gene = Gene(
            locus_tag=entry.id,
            sequence=entry.sequence,
            length=entry.length,
            strand=0,
            start=0,
            end=entry.length,
            notes=entry.description,
        )
        db.add(gene)
        imported += 1

    db.commit()
    return {
        "file": str(path),
        "total_entries": len(entries),
        "imported": imported,
        "skipped": skipped,
    }
