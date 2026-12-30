#!/usr/bin/env python3
"""
Portable fcntl.flock wrapper around domino_v52.py for race-free multi-agent /
4-Lane Even-Odd Wavefront parallel Domino tile generation and commits.

Usage (identical arguments to domino_v52.py):
  python3 scripts/atomic_domino.py guide --work ./work_domino --tile T10
  python3 scripts/atomic_domino.py commit --work ./work_domino --tile T10 --raw ./raw.png --max-shift 3
"""
from __future__ import annotations

import os
import subprocess
import sys
from pathlib import Path

try:
    import fcntl
except ImportError:  # Windows fallback
    fcntl = None  # type: ignore[assignment]


def _resolve_lock_dir(argv: list[str]) -> Path:
    for flag in ("--work", "--out", "--out-dir", "--bridge-dir"):
        if flag in argv:
            idx = argv.index(flag)
            if idx + 1 < len(argv):
                p = Path(argv[idx + 1]).expanduser().resolve()
                return p.parent if p.suffix else p
    return Path.cwd()


def main() -> int:
    tool = Path(__file__).resolve().parent / "domino_v52.py"
    if not tool.exists():
        sys.stderr.write(f"[atomic_domino] Missing {tool}\n")
        return 2

    lock_dir = _resolve_lock_dir(sys.argv[1:])
    lock_dir.mkdir(parents=True, exist_ok=True)
    lock_path = lock_dir / ".domino.lock"

    cmd = [sys.executable, str(tool), *sys.argv[1:]]
    if fcntl is None:
        return subprocess.run(cmd).returncode

    with open(lock_path, "w") as lf:
        fcntl.flock(lf, fcntl.LOCK_EX)
        try:
            res = subprocess.run(cmd)
        finally:
            fcntl.flock(lf, fcntl.LOCK_UN)
    return res.returncode


if __name__ == "__main__":
    raise SystemExit(main())
