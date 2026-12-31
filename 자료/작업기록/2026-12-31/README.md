# 2026-12-31 작업 기록 (리비도 · https://444.naru.pub)

채팅을 새로 시작해도 이어서 할 수 있게 남겨 둔 기록이에요.
실제 게임 코드는 모두 나루 사이트에 올라가 있고, 여기 있는 것은 **사본**이에요.

## 오늘 게임에 넣은 것 (모두 켜져 있음)

| 무엇 | 파일 (나루 사이트) | 끄는 법 |
|---|---|---|
| 메뉴 열 때 깜빡임 없애기 (불러온 내용 3분 기억) | `game/fastq.js` | 주소 뒤 `?fq=0` |
| [전체 비우기]는 전체 채팅만 지움 (1:1 그대로) | `game/postfix.js` | |
| 1:1 메시지 수정 (2026-12-31 고침: 고친 뒤 바로 보낸 새 메시지가 윗 메시지 글로 보이던 것) (마우스 올리면 「수정」, 우클릭 [수정·복사], 「(수정됨)」) | `game/pmedit.js` · `_naru/mutations/pmedit.js` · `_naru/queries/pmedit.js` | `?pe=0` |
| 1:1 수정 안내 카드 (계정당 한 번) | `game/plus.js` (pmedit) · 표 `pm_tip` | |
| 뱀파이어끼리 흡혈도 🔔 알림에 뜸 | `_naru/queries/notice.js` | |
| 🔔 [전체] 칸에서 봐도 「확인함」 | `game/bell.js` | |
| 제작 책에서 바꾼 아이템 이름이 거래·상점·우편·알림에도 보임 | `game/itemname.js` · `game/craft.js` (names) | `?in=0` |
| 1:1 흡혈·정화·기도 버튼 (1:1 대화에만 표시, 전체 채팅 X, 당한 사람 🔔 O) | `game/pmact.js` · `game/app.html` (pmActHtml) · `_naru/mutations/game.js` (act pm) | `?pa=0` |
| 관계도 하트에 커서를 올리면 「하트 N% · 관계」 말풍선 | `game/relui.js` (hearts) | |
| 지도 그림이 안 뜨던 것(「10초가 지나도 지도 그림이…」): 그림 파일을 한꺼번에 받고 멈춘 요청은 8초 뒤 다시 · 오류 상자는 20초로 | `game/townmap.js` · `game/avatar.js` | |
| PNG 프로필이어도 지도(광장·주점·지하묘지·성당·만남)에서는 도트로 걸음 (왼쪽 프로필 칸은 PNG 그대로) | `game/room/plaza.js` · `tavern.js` · `catacomb.js` · `church.js` · `meet.js` (`false && c.mode === "png"`) | |
| 1:1 알림: 1:1 탭·대화 목록·접은 채팅 브로치에 빨간 숫자, 「띵」 소리(🔔 단추로 끄기), 화면 아래 작은 알림(누르면 대화 열림), 🔔는 채팅창 바로 밑 오른쪽(자리가 없으면 화면 맨 아래). 보내면 맨 아래 고정, 채팅창 스크롤 막대 숨김. 읽음 기록은 브라우저마다 | `game/pmnote.js` | `?pn=0` |
| 출처 페이지: 코드·글꼴·Fancy Mansion Furniture Set(0-mem0ry, 진홍 저택 세트) 추가 | `game/credits.html` | |
| 로제타 상점 NPC 그림, 입대증·책 프로필 창 가운데 · 책 프로필 소개 스크롤 · 책 테마 글씨 5포인트 작게 · 올린 사진이 남 화면에서 깨지던 것 고침 | `game/room/npc/` · `game/relui.js` | |

`game/` 폴더 사본: 이 폴더의 `game/`

## 미리보기만 하고 아직 안 넣은 것

- **숲 탐험 지도 새 도트** (nb3-pixel-craft 규칙으로 코드로 찍음) — `미리보기/숲지도/`
  - 다시 만들기: `python3 도구/forest_map_gen.py <출력폴더>` → `new448.png`, `fmap_0~3.png`(448×88 네 조각), `new896.png`
  - 게임에 넣으려면 `fmap_0~3.png` 를 webp 로 바꿔 `game/ui/explore/fmap_0~3.webp` 에 덮어쓰기 (이전 그림 백업 먼저)
  - 미리보기 `index.html` 은 `old.png`(지금 지도)·`medals.png`(구역 동그라미 그림)도 불러요. 출처가 분명하지 않은 에셋이 섞여 있어 공개 저장소에는 안 넣었어요.
- **1:1 흡혈·정화·기도 미리보기** — `미리보기/1대1-흡혈정화기도/` (이건 이제 게임에 들어감)

## 다음에 이어서 할 때 알아 둘 것

- 스크립트 캐시 번호: `game/avatar.js` 의 `V = "c66"` — game/*.js 를 고치면 하나 올리기
- 다음 마이그레이션 번호: **0175** (`_naru/migrations/`)
- 시험은 임시 계정(초대코드 마이그레이션 → register → join)으로 하고, 끝나면 삭제 마이그레이션으로 지우기
- 출처 확인 남은 것:
  - 마이룸 넥서스 가구 모드(PlatinumCats 등)는 2026-11-26 그림 교체 뒤 안 쓰는 것 같음 → 다시 넣은 적 없으면 출처에서 빼도 됨
  - HXW 분수, pixelarticons, 글꼴 Cursed Gothika · Heir of Light, LICENSE.txt(GPL) 출처 모름
  - 무료 팩(Dev Essentials, Forge, main-characters-home, 픽소르, Cemetery Medieval) 라이선스 확인 필요
- 제작 책에서 바꾼 이름: 성수 혈액 팩 → 푸른 혈액팩, 푸른 혈액 팩 → 얼음 혈액 팩 (서버·가방 기록은 원래 이름)
- 유료 에셋은 이 저장소(공개)에 넣지 않기

## GitHub 도트 코드

`자료/github/` 에 사본이 있어요 (목록은 `자료/README.md`).
지도·장면은 **nb3-pixel-craft**, 아이콘은 **pixel-atlas** 를 먼저 써요.

## ⚠ 남은 일 (2026-12-31 밤)
- 나루 서버 업데이트(`_naru/` 저장)가 「updating the site did not finish」로 계속 멈춤 → 마이그레이션 0171~0174 가 아직 안 돌았을 수 있음
- 테스트 계정 **QA지도A**(아이디 qampa1231)와 초대코드 QAPNB1231X 가 남아 있음 → 나루가 다시 돌면 0171·0172·0174 가 지움. 로그인해서 아직 있으면 다시 지우기
