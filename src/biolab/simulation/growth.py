"""Growth and division simulation module.

Tracks mass accumulation from protein synthesis and triggers
cell division when mass doubles.
"""
from __future__ import annotations

import math

from biolab.simulation.state import CellState

# M. genitalium physical constants (Maier 2011)
INITIAL_DRY_MASS = 10.5    # femtograms
INITIAL_VOLUME = 0.05       # femtoliters
DIVISION_MASS_THRESHOLD = 21.0  # 2x initial dry mass


class GrowthModule:
    """Growth and division module."""

    def step(self, state: CellState, dt: float) -> None:
        """Execute one growth timestep."""
        total_protein = float(state.protein_counts.sum())
        protein_mass = total_protein * 0.0664e-3  # fg
        current_dry_mass = protein_mass / 0.55

        previous_mass = state.dry_mass if state.dry_mass > 0 else current_dry_mass
        state.dry_mass = current_dry_mass

        if previous_mass > 0 and dt > 0:
            state.growth_rate = math.log(state.dry_mass / previous_mass) / dt

        state.volume = INITIAL_VOLUME * (state.dry_mass / INITIAL_DRY_MASS)
        state.volume = max(state.volume, INITIAL_VOLUME * 0.5)

        state.mass_accumulated = state.dry_mass

        if state.dry_mass >= DIVISION_MASS_THRESHOLD:
            self._divide(state)

    def _divide(self, state: CellState) -> None:
        """Cell division: halve macromolecule counts and mass."""
        state.division_count += 1
        state.protein_counts *= 0.5
        state.mrna_counts *= 0.5
        state.dry_mass *= 0.5
        state.volume *= 0.5
        state.mass_accumulated = 0.0
