# 롤퀘스트(RollQuest)

## 현재 구성

| 페이지·저장소 | 경로 | 역할 |
| --- | --- | --- |
| [홈](https://gka9796-sys.github.io/rollquest/) | `index.html` | 롤퀘스트를 소개하고 각 기능과 설문으로 연결하는 대표 랜딩 페이지 |
| [미션 보드](https://gka9796-sys.github.io/rollquest/web-mvp/) | `web-mvp/` | 계정 별칭·게임별로 미션과 마감 관리, [스크린샷으로 미션 등록](https://gka9796-sys.github.io/rollquest/web-mvp/ocr.html) |
| [마감 계산기](https://gka9796-sys.github.io/rollquest/bxp/) | `bxp/` | 목표 단계와 남은 BXP로 하루에 필요한 판 수 계산 |
| [스크린샷 인식](https://gka9796-sys.github.io/rollquest/scanner.html) | `scanner.html` | 브라우저에서 미션 문자를 인식하고 검토한 목록을 체험판으로 전달 |
| [체험판](https://gka9796-sys.github.io/rollquest/app.html) | `app.html` | 예시 미션 체크, 마감 카운트다운, 하루 판 수 계산 |
| [미니앱](https://gka9796-sys.github.io/rollquest/rollquest-app/) | `rollquest-app/` | 앱인토스·와플에 삽입하는 LoL·TFT 패스 미션 보드 |
| [14개 언어](https://gka9796-sys.github.io/rollquest/world/) | `world/` | 언어 선택과 언어별 소개·설문 |
| [법적 고지](https://gka9796-sys.github.io/rollquest/legal/) | `legal/` | 개인정보 처리방침, 이용약관, 보안 안내 등 보호 문서 |
| [바로툴](https://gka9796-sys.github.io/rollquest/barotool/) | `barotool/` | 생활·실무 도구를 제공하는 별도 프로젝트 |
| 도메인 확인 파일 | `riot.txt` | 라이엇 도메인 소유 확인용 보호 파일 |
| 저장소 | [gka9796-sys/rollquest](https://github.com/gka9796-sys/rollquest) | GitHub Pages 정적 사이트 소스 |
| 도우미 저장소 | [gka9796-sys/rollquest-helper](https://github.com/gka9796-sys/rollquest-helper) | 롤퀘스트 도우미 소스 |

## 브랜드 표기

한국어는 **롤퀘스트**, 영어는 **RollQuest**, 두 이름을 함께 쓸 때는 **롤퀘스트(RollQuest)**로 씁니다. 페이지 제목, 공유 미리보기, 본문과 하단 고지에 같은 표기를 사용합니다. 보호 문서는 원문을 유지합니다.

## 공통 내비게이션

[홈](https://gka9796-sys.github.io/rollquest/)에서 모든 기능으로 이동할 수 있습니다. 일반 페이지 하단의 허브 링크는 다음 순서로 배치합니다.

홈 · 미션 보드 · 마감 계산기 · 스크린샷 인식 · 체험판 · 미니앱 · 14개 언어 · 법적 고지 · GitHub

홈 상단에는 미션 보드와 마감 계산기 바로가기를 둡니다. 마감 계산기와 미션 보드, 미션 보드의 스크린샷 등록 화면에서는 상단 **← 롤퀘스트 홈**을 눌러 돌아갑니다. 허브의 내부 링크에는 페이지 위치에 맞는 상대 경로를 씁니다. 법적 고지와 미니앱에는 공통 허브 링크를 추가하지 않습니다.

## BXP 계산 기준

LoL 한 판을 평균 35분으로 가정합니다. **분당 1.3 BXP × 35분 = 판당 45.5 BXP**입니다. 실제 획득량은 플레이 시간과 보상 조건에 따라 달라집니다.

- 기본값에는 승리 보너스(+30%), 파티 보너스(+30%), 일일·주간·이벤트 미션 보상을 포함하지 않습니다.
- 마감 계산기와 체험판에서는 판당 평균을 0.5 BXP 단위로 바꿀 수 있습니다. 체험판은 선택한 일일·주간 목표 보상을 필요한 BXP에서 따로 뺍니다.
- 미니앱의 예시 기준값은 LoL 판당 45.5 BXP, TFT 판당 400 패스 XP입니다. 미션 보드에서는 사용자가 최근 판당 평균 XP를 직접 입력합니다.

## 대표 설문

| 대상 | 설문 | 사용하는 곳 |
| --- | --- | --- |
| 한국어 | [한국어 설문 열기](https://docs.google.com/forms/d/e/1FAIpQLSd04PmkFxfTsr6JZm5oLEQVGwaoTdAJVu-nTrtd__F3BqeI0A/viewform) | 홈의 설문 영역, 체험판, 마감 계산기, `world/ko/` |
| 영어·다국어 | [영어 설문 열기](https://docs.google.com/forms/d/e/1FAIpQLSdVEEuzQXnrhG88tskJudcTbSo1b_aL4fot8GMMwOCzOpES8Q/viewform) | 한국어를 제외한 13개 언어 페이지 |

### 구버전·접수 종료 검토

현재 페이지에는 아래 두 폼으로 연결되는 링크가 없습니다. [체험판 설문 교체 이력](https://github.com/gka9796-sys/rollquest/commit/4f88997fbd4ae507d41e74fca7528d9ccb894630)에서 확인한 공개 양식 ID를 구분용으로 남깁니다. 접수 종료 여부는 각 폼 소유자가 결정합니다.

| 구분 | 구버전 양식 ID |
| --- | --- |
| 2026-12-12 교체 후 사용한 설문 | `1FAIpQLSeT_jK37prePDWz_kis_ILXwX2u6yiqC4rvBX6UDWjXFxKjyg` |
| 2026-12-12 교체 전 사용한 설문 | `1FAIpQLScjEDAUnvEniLGRBFp_GmzjB18Mxg23zEVcGIcwvQM43e_iXw` |

## 미리보기와 배포

이 사이트는 별도 빌드가 필요 없습니다. 로컬에서 확인할 때는 저장소 루트에서 `python3 -m http.server 8000 --bind 127.0.0.1`을 실행하고 [로컬 홈](http://127.0.0.1:8000/)을 엽니다. 두 스크린샷 인식 화면은 루트의 `assets/vendor/`에 있는 OCR 엔진과 한국어·영어 데이터를 사용합니다.

GitHub Pages의 배포 원본은 **`gh-pages` 브랜치의 루트**입니다. `main`만 수정하면 공개 사이트는 바뀌지 않습니다. 두 브랜치는 `gh-pages`를 기준으로 같은 내용을 유지하는 것이 원칙입니다.

1. 로컬에서 허브 링크와 모바일 화면, 계산기 기본값과 설문 연결을 확인합니다.
2. 검토가 끝난 변경을 `gh-pages`에 반영하고 원격 브랜치에 푸시합니다. `main`의 기존 변경을 검토한 뒤 두 브랜치의 파일 내용을 맞춥니다.
3. Pages 배포가 끝나면 [공개 홈](https://gka9796-sys.github.io/rollquest/)에서 변경한 페이지로 이동해 결과를 확인합니다.

## 보호 파일과 별도 프로젝트

- `legal/index.html`, `legal/privacy.html`, `legal/terms.html`, `legal/security.html`, 루트 `riot.txt`는 바이트 단위로 보존합니다. 수정·삭제·이동하지 않습니다.
- 미니앱의 경로, 파일명, 메타 태그와 기존 기능을 유지합니다. `rollquest-app/index.html`에 외부 링크를 추가하지 않습니다.
- 기존 URL, GA4 측정 ID `G-P548PBEVTQ`와 설문·계산기 등 기존 이벤트 코드를 유지합니다. 미션 보드의 방문 통계는 사용자가 동의한 뒤에만 전송됩니다.
- 바로툴은 롤퀘스트 허브와 [루트 사이트맵](sitemap.xml)에서 제외합니다. [바로툴 사이트맵](barotool/sitemap.xml)에는 바로툴 홈 한 곳만 등록합니다.

## 변경 이력

| 날짜 | 주요 변경 |
| --- | --- |
| 2026-12-30 | 개발명 QuestHub를 공식 표기로 교체하고 공통 허브, LoL 판당 45.5 BXP 기준, 대표 설문 2개를 정리했습니다. 바로툴 사이트맵을 분리했습니다. |
| 2026-12-29 | 미션 보드에 계정·게임별 기록, 스크린샷 인식, 동의 기반 방문 통계를 도입했습니다. |
| 2026-12-12~13 | 설문 연결과 클릭·노출 계측을 정비하고 마감 계산기의 검색 색인을 허용했습니다. 체험판과 계산기의 마감일 표시 기준을 맞췄습니다. |
| 2026-12-08~09 | ‘오늘 1분’ 요약과 연속 체크, 공유 이미지, 다국어 사이트맵, GA4 방문 통계를 추가했습니다. |
| 2026-11-23~28 | 랜딩 페이지와 미션 체험판을 만들고 스크린샷 인식 기능을 추가해 GitHub Pages에 배포했습니다. |
