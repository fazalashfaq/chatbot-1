import sys
from pathlib import Path

# Make the repo root importable so tests can import chat_utils and the
# app file can be located regardless of where pytest is invoked from.
REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT))
