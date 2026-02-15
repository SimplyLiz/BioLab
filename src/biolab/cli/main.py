"""CLI entry point."""

import typer

from biolab.cli.genes import app as genes_app

app = typer.Typer(
    name="biolab",
    help="BioLab — Unified Bioinformatics Platform",
    no_args_is_help=True,
)

app.add_typer(genes_app, name="genes", help="Gene operations")


def _register_lazy():
    """Register subcommands that have heavier imports."""
    from biolab.cli.analyze import app as analyze_app
    from biolab.cli.export import app as export_app
    from biolab.cli.db import init_cmd

    app.add_typer(analyze_app, name="analyze", help="Deep gene analysis & LLM synthesis")
    app.add_typer(export_app, name="export", help="Export data for cross-project integration")
    app.command(name="init")(init_cmd)


_register_lazy()


if __name__ == "__main__":
    app()
