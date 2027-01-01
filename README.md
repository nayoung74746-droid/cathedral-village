# 성당 마을 (cathedral-village)

도트 캐릭터가 광장, 성당, 기도실을 실시간으로 돌아다니는 작은 마을이에요. 동시 접속 100명을 목표로 만들었어요.

![광장](shots/1-plaza.png)

## 구성

| 파일 | 하는 일 |
|---|---|
| `server.js` | 게임 서버. 페이지 파일과 실시간 연결(WebSocket)을 함께 제공해요 |
| `public/index.html` | 브라우저 화면 (맵, 캐릭터, 조작, 채팅) |
| `public/world.js` | 맵 구성과 충돌 규칙. 글자 배열을 고치면 맵이 바뀌어요 |
| `libido.js` | 리비도(444.naru.pub)에 위치·말풍선·전체 채팅을 바로 전달하는 통로 (`/libido`) |
| `bots.js` | 부하 시험용 가짜 접속자 |
| `deploy/` | 서버 설치와 자동 업데이트 스크립트 |

## 내 컴퓨터에서 실행

```bash
npm install
npm start          # http://localhost:8080
npm run bots -- 100 30   # 가짜 접속자 100명, 30초
```

## 서버 운영 (iwinv)

**main 브랜치에 올라온 코드는 1분 안에 서버에 자동으로 반영돼요.** 서버가 GitHub에서 새 버전을 스스로 확인해서 받아요.

### 처음 한 번만 하는 설치
1. iwinv에서 Ubuntu 24.04 서버를 만들고, 방화벽에서 22, 80, 443번 포트를 열어요.
2. iwinv 웹 콘솔에 root로 로그인해서 `deploy/bootstrap.sh`의 내용을 붙여 넣어요.
3. 화면에 나온 `ssh-ed25519 …` 한 줄을 GitHub 저장소의 **Settings → Deploy keys → Add deploy key**에 붙여 넣어요. "Allow write access"는 체크하지 않아요.
4. 몇 분 뒤 화면에 접속 주소(`https://숫자-숫자-숫자-숫자.sslip.io`)가 나오면 끝이에요.

### 자주 쓰는 명령 (서버에서)

```bash
systemctl status cathedral-village        # 게임 서버 상태
journalctl -u cathedral-village -n 50     # 게임 서버 로그
journalctl -u cathedral-village-update -n 20   # 자동 업데이트 기록
bash /opt/cathedral-village/deploy/setup.sh    # 설정 다시 적용
```

### 상태 확인 (브라우저에서)
- `https://주소/version`: 지금 돌아가는 버전과 접속자 수
- `https://주소/stats`: CPU, 메모리, 전송량

### 내 도메인 연결
도메인의 A 레코드를 서버 IP로 맞춰요. 그다음 서버의 `/etc/cathedral-village/domain` 파일에 도메인을 적고 `setup.sh`를 다시 실행해요. HTTPS 인증서는 자동으로 받아요.

## 추가 요금 방지 (트래픽 한도)

iwinv `vgna_1_n`은 한 달 트래픽 600GB(하루 20GB)까지 기본 요금에 포함돼요. 서버는 10초마다 인터넷으로 내보낸 양을 세어서 이 안에서만 움직여요.

| 사용량 (하루·한 달 중 더 많이 쓴 쪽) | 동작 |
|---|---|
| 70% 미만 | 보통 (초당 5번 위치 전송) |
| 70~90% | 절약 (초당 3번) |
| 90~100% | 더 절약 (초당 2번) |
| 100% (하루 19GB 또는 한 달 560GB) | 문을 닫고 안내를 띄움. 다음 날 0시 또는 다음 달 1일(한국 시간)에 다시 열림 |

한도는 `deploy/setup.sh`의 `DAY_GB`, `MONTH_GB`로 바꿀 수 있어요. 지금 사용량은 `https://주소/stats`의 `traffic`에서 볼 수 있어요.

## 시험 결과

200명이 모두 광장에서 계속 걸을 때 (가장 무거운 경우):

| | 처음 버전 | 지금 버전 (초당 5번 + 압축) |
|---|---|---|
| 서버가 내보내는 양 | 초당 4.28MB | 초당 0.87MB |
| CPU (1코어 기준) | 약 10% | 약 20% |
| 메모리 | 약 60MB | 약 120MB |
