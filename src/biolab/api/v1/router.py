"""Aggregate v1 routers."""

from fastapi import APIRouter

from biolab.api.v1.genes import router as genes_router
from biolab.api.v1.genomes import router as genomes_router
from biolab.api.v1.evidence import router as evidence_router
from biolab.api.v1.hypotheses import router as hypotheses_router
from biolab.api.v1.usage import router as usage_router
from biolab.api.v1.validation import router as validation_router
from biolab.api.v1.simulation import router as simulation_router

router = APIRouter(prefix="/api/v1")
router.include_router(genes_router)
router.include_router(genomes_router)
router.include_router(evidence_router)
router.include_router(hypotheses_router)
router.include_router(usage_router)
router.include_router(validation_router)
router.include_router(simulation_router)
