#!/usr/bin/env bash
# 서버 설정: root로 실행해요. 여러 번 실행해도 안전해요.
# 처음 설치할 때와, 새 버전이 올라올 때(update.sh가 부름) 실행돼요.
set -euo pipefail

APP_DIR=/opt/cathedral-village
APP_USER=village
PORT=3000
CONF_DIR=/etc/cathedral-village
export DEBIAN_FRONTEND=noninteractive
log() { echo "[설정] $*"; }

# ---------- 1. 필요한 프로그램 ----------
if ! command -v node >/dev/null || ! node -v | grep -q '^v22'; then
  log "Node.js 22 설치"
  apt-get update -y
  apt-get install -y ca-certificates curl gnupg git
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

if ! command -v caddy >/dev/null; then
  log "Caddy 설치 (HTTPS 인증서를 자동으로 받아요)"
  apt-get install -y curl gnupg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi

if ! dpkg -s unattended-upgrades >/dev/null 2>&1; then
  log "보안 업데이트 자동 설치 켜기"
  apt-get install -y unattended-upgrades
fi

# 메모리 1GB 서버를 위한 여유 공간(스왑) 1GB
if [ ! -f /swapfile ]; then
  log "스왑 1GB 만들기"
  if fallocate -l 1G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile; then
    echo '/swapfile none swap sw 0 0' >> /etc/fstab
  else
    log "스왑을 만들지 못했어요 (없어도 동작해요)"
  fi
fi

# ---------- 2. 앱 ----------
id -u "$APP_USER" >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin "$APP_USER"
cd "$APP_DIR"
git rev-parse --short HEAD > VERSION
log "패키지 설치"
npm ci --omit=dev --no-audit --no-fund

# ---------- 3. 주소 정하기 ----------
# 도메인이 없으면 IP로 만든 무료 주소(예: 1-2-3-4.sslip.io)를 써요.
# 내 도메인을 쓰려면 /etc/cathedral-village/domain 파일에 도메인을 적고 이 스크립트를 다시 실행해요.
mkdir -p "$CONF_DIR"
if [ ! -s "$CONF_DIR/domain" ]; then
  IP=$(curl -fsS -4 --max-time 10 https://api.ipify.org || hostname -I | awk '{print $1}')
  echo "$(echo "$IP" | tr . -).sslip.io" > "$CONF_DIR/domain"
fi
DOMAIN=$(tr -d '[:space:]' < "$CONF_DIR/domain")

# ---------- 4. 서비스 ----------
cat > /etc/systemd/system/cathedral-village.service <<EOF
[Unit]
Description=Cathedral Village game server
After=network.target

[Service]
User=$APP_USER
WorkingDirectory=$APP_DIR
Environment=PORT=$PORT HOST=127.0.0.1 MAX_PLAYERS=200
# 추가 요금 방지: iwinv 기본 제공(하루 20GB, 한 달 600GB)보다 낮게 잡은 한도
Environment=DAY_GB=19 MONTH_GB=560
# 트래픽 기록을 /var/lib/cathedral-village 에 저장 (재시작해도 이어서 셈)
StateDirectory=cathedral-village
ExecStart=$(command -v node) server.js
Restart=always
RestartSec=2
MemoryMax=400M
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF

# 1분마다 GitHub에 새 버전이 있는지 확인
cat > /etc/systemd/system/cathedral-village-update.service <<EOF
[Unit]
Description=Cathedral Village auto update

[Service]
Type=oneshot
ExecStart=/bin/bash $APP_DIR/deploy/update.sh
EOF
cat > /etc/systemd/system/cathedral-village-update.timer <<EOF
[Unit]
Description=Check for a new Cathedral Village version every minute

[Timer]
OnBootSec=1min
OnUnitActiveSec=1min

[Install]
WantedBy=timers.target
EOF

cat > /etc/caddy/Caddyfile <<EOF
$DOMAIN {
	reverse_proxy 127.0.0.1:$PORT
}
EOF

systemctl daemon-reload
systemctl enable --now cathedral-village-update.timer >/dev/null
systemctl enable cathedral-village >/dev/null
systemctl restart cathedral-village
systemctl enable caddy >/dev/null
systemctl reload caddy 2>/dev/null || systemctl restart caddy

# ---------- 5. 확인 ----------
sleep 2
if curl -fsS "http://127.0.0.1:$PORT/version" >/dev/null; then
  log "게임 서버 정상 실행 중 (버전 $(cat VERSION))"
else
  log "게임 서버가 응답하지 않아요: journalctl -u cathedral-village -n 50 으로 확인하세요"
  exit 1
fi
echo
echo "=============================================="
echo " 접속 주소: https://$DOMAIN"
echo "=============================================="
