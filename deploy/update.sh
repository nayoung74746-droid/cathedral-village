#!/usr/bin/env bash
# GitHub main 브랜치에 새 커밋이 있으면 받아서 다시 설정해요. (1분마다 자동 실행)
set -euo pipefail
cd /opt/cathedral-village
git fetch -q origin main
if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
  echo "새 버전 발견: $(git rev-parse --short origin/main)"
  git reset -q --hard origin/main
  bash deploy/setup.sh
fi
