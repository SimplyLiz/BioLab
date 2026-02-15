"""LLM service — synchronous adapter for DNASyn's DB-backed services.

This is a thin sync wrapper around the async llm_synthesis module.
DNASyn services (validation_service, etc.) call llm_service.synthesize(prompt)
synchronously. This module bridges that to the async providers.
"""

import logging

import httpx

from biolab.config import settings

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = (
    "You are a molecular biology expert specializing in minimal genomes "
    "and gene function prediction. Analyze the evidence provided and "
    "synthesize a hypothesis about the gene's function. Be specific, "
    "cite the evidence, and rate your confidence."
)


def synthesize(prompt: str) -> str:
    """Send a prompt to the configured LLM provider and return the response text.

    Synchronous entry point for DB-backed services.
    """
    provider = settings.llm_provider.lower()
    if provider == "openai":
        return _openai(prompt)
    elif provider == "anthropic":
        return _anthropic(prompt)
    elif provider == "ollama":
        return _ollama(prompt)
    else:
        raise ValueError(f"Unknown LLM provider: {provider}")


def _openai(prompt: str) -> str:
    from openai import OpenAI

    client = OpenAI(api_key=settings.openai_api_key)
    response = client.chat.completions.create(
        model=settings.llm_model,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt},
        ],
        temperature=0.3,
        max_tokens=2000,
    )
    return response.choices[0].message.content or ""


def _anthropic(prompt: str) -> str:
    resp = httpx.post(
        "https://api.anthropic.com/v1/messages",
        headers={
            "x-api-key": settings.anthropic_api_key,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
        },
        json={
            "model": settings.llm_model,
            "max_tokens": 2000,
            "system": SYSTEM_PROMPT,
            "messages": [{"role": "user", "content": prompt}],
        },
        timeout=120,
    )
    resp.raise_for_status()
    data = resp.json()
    return data["content"][0]["text"]


def _ollama(prompt: str) -> str:
    resp = httpx.post(
        f"{settings.ollama_url}/api/generate",
        json={
            "model": settings.llm_model,
            "prompt": prompt,
            "system": SYSTEM_PROMPT,
            "stream": False,
        },
        timeout=300,
    )
    resp.raise_for_status()
    return resp.json().get("response", "")
