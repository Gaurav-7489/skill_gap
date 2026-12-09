"""Download the optional MiniLM model before running offline."""

from pathlib import Path

from huggingface_hub import snapshot_download

destination = Path(__file__).resolve().parents[1] / "var" / "models" / "all-MiniLM-L6-v2"
snapshot_download(
    repo_id="sentence-transformers/all-MiniLM-L6-v2",
    local_dir=destination,
    allow_patterns=["*.json", "*.txt", "model.safetensors"],
)
print(destination)
