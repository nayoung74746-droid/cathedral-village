#!/usr/bin/env bash
# 처음 한 번만: iwinv 웹 콘솔에서 root로 이 내용을 붙여 넣어 실행해요.
# 1) 서버 전용 키를 만들고 공개 키를 보여 줘요.
# 2) 그 키를 GitHub 저장소 Deploy keys에 등록할 때까지 기다렸다가,
# 3) 코드를 받아 setup.sh로 설치를 마쳐요.
set -e
apt-get update -y && apt-get install -y git curl
mkdir -p /root/.ssh && chmod 700 /root/.ssh
[ -f /root/.ssh/deploy_key ] || ssh-keygen -q -t ed25519 -N "" -C cathedral-village-server -f /root/.ssh/deploy_key
grep -q deploy_key /root/.ssh/config 2>/dev/null || printf 'Host github.com\n  IdentityFile /root/.ssh/deploy_key\n  StrictHostKeyChecking accept-new\n' >> /root/.ssh/config
echo; echo "===== 아래 한 줄을 GitHub > Settings > Deploy keys 에 등록하세요 ====="
cat /root/.ssh/deploy_key.pub
echo "===================================================================="; echo "등록을 기다리는 중…"
until git clone -q git@github.com:nayoung74746-droid/cathedral-village.git /opt/cathedral-village 2>/dev/null || [ -d /opt/cathedral-village/.git ]; do sleep 10; done
bash /opt/cathedral-village/deploy/setup.sh
