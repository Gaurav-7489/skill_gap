"""Generate a same-origin Vercel rewrite for an existing HTTPS API hostname."""

import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("backend_origin")
args = parser.parse_args()
origin = args.backend_origin.rstrip("/")
parts = urlsplit(origin)
if parts.scheme != "https" or not parts.hostname or parts.username or parts.password or parts.path or parts.query or parts.fragment:
    parser.error("Provide the HTTPS origin of your Render API without a path.")
config = Path(__file__).resolve().parents[1] / "frontend" / "vercel.json"
settings = json.loads(config.read_text())
settings["rewrites"] = [
    {"source": "/api/:path*", "destination": f"{origin}/api/:path*"},
    {"source": "/(.*)", "destination": "/index.html"},
]
config.write_text(json.dumps(settings, indent=2) + "\n")
print(config)
