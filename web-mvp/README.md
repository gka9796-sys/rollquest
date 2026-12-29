# RollQuest 웹 MVP — 2026-12-29

기존 helper/rollquest Python·LCU 체험판 및 기존 웹 앱을 변경하지 않은 별도 구현입니다. Figma Mission4 디자인 기반의 밝은 민트 토큰, 퀘몽 SVG, 메뉴 SVG를 사용합니다. 현재 미션 목록은 실제 Riot 데이터가 아니라 사용자 입력으로 시작합니다.

## 실행 방법
1. ZIP을 폴더에 압축 해제합니다.
2. index.html을 Chrome, Edge, Safari에서 엽니다. 인터넷 없이 화면이 열리며 설치파일, 로그인, API 키가 필요하지 않습니다.
3. '계정 추가'로 별칭을 등록하고 LoL/TFT를 선택합니다. '+ 미션 추가'에서 이름, 유형, 마감, 목표량, 실제 보상을 입력합니다. 플레이 후 +1 또는 완료를 누릅니다.
4. '마감'에서 현재·목표 누적 XP, 최근 판당 평균 XP, 마감일을 입력하면 남은 경험치, 판수 및 일별 계획을 계산합니다. 판당 평균 XP 0은 미측정입니다.
5. '기록'에서 JSON 백업 내보내기/가져오기를 이용합니다. 가져오기는 현재 기록을 교체하므로 기존 데이터를 먼저 백업하세요.

브라우저의 localStorage(file://) 처리 방식은 환경에 따라 다를 수 있습니다. 안정적인 저장을 위해 로컬 정적 서버 또는 HTTPS 사이트에서 실행하는 것을 권장합니다. 개발 환경에서 Python이 설치되어 있다면 폴더에서 `python -m http.server 8000` 후 http://localhost:8000 접속. Python은 일반 웹 배포에는 필요하지 않습니다.

## 저장 및 추적
- 계정은 실제 Riot 계정이 아닌 별칭입니다. 계정별/게임별 수동 미션·패스·활동 기록·방문일 분리.
- 별도의 localStorage 키 사용: 기존 app.html의 저장 데이터를 직접 변경하거나 자동 이전하지 않습니다.
- 경험치 계산: 남은 XP = max(0, 목표 XP - 현재 XP); 총 판수 = ceil(남은 XP/판당 평균 XP); 일별 판수 = ceil(총 판수/(오늘과 마감일을 포함한 달력 일수)). 미측정 및 만료는 판수 없음. 실제 XP·패스 정책 변경 및 미션 보상 수령 여부는 사용자가 반영해야 합니다.
- 방문·미션 활동은 현재 브라우저에만 저장. 중앙 집계·동기화·GA 추적 태그 없음. 사전 동의 없이 서버에 데이터를 전송하지 않습니다.
- 미션 보상, 정확한 현재 미션 진행률의 자동 취득, OCR, Riot RSO 인증, LCU, 프로세스 조회 및 키는 포함하지 않았습니다.
- 파일 기반 백업은 유효한 JSON과 버전·계정/미션 ID 및 숫자·날짜 값을 검증하지만 여러 기기 간 합치지는 않습니다.

## 배포 경로
기존 gka9796-sys/rollquest 저장소의 web-mvp/ 경로에만 추가합니다. 실서비스 주소: https://gka9796-sys.github.io/rollquest/web-mvp/ (Pages 배포가 완료된 후 접속). 별도 설치가 필요하지 않습니다. 기존 데이터의 자동 이전은 하지 않습니다. 이 체험판은 검색 색인 제외(noindex)입니다.

## 공식 정책 확인
- Riot Developer Portal: https://developer.riotgames.com/docs/portal
- League of Legends API docs: https://developer.riotgames.com/docs/lol
- TFT docs: https://developer.riotgames.com/docs/tft
Personal API key는 개인/소수 비공개 테스트용이며 일반 공개 베타에는 Production key 필요. RSO도 Production 앱 및 별도 승인 필요. LCU는 공식 지원 API가 아닌 로컬 서비스이며 한국 리전 관련 제한은 Riot의 최신 답변 및 앱별 승인 조건을 재확인해야 함. 저장소의 체험판 승인 설명을 공개 웹앱 자동 미션 권한으로 해석하지 않음.
자동화는 Riot 앱 930146의 허용 범위 및 승인되고 지원되는 데이터 접근 방법 확인 후 별도 설계.

## 검증
- `node --test test.js` 단위 테스트 4개 통과: 날짜, 패스 계산 포함일, 특수값, 계정/게임 데이터 격리·백업 검증.
- JavaScript 문법 통과, HTML 구조 및 원본 Figma SVG 7개 파싱 완료.
- 별도 AI 독립 코드 검수 후 표시 오류, ID 중복 검증, 모달 Enter 동작 수정.
- Browser E2E는 실행 환경에 Chromium 실행 본체가 없어 미완료(local_instance_required). browser-test.py는 추후 해당 환경에서 실행하기 위한 테스트입니다. 현재 실제 화면·모바일 레이아웃 검증 및 사용자 PC에서의 file:// 저장 검증을 완료했다고 주장하지 않습니다.
- Riot 권한 신청·수익화: 미실행. 기존 GitHub 파일은 변경하지 않고 웹 MVP 폴더만 추가합니다. 실제 접속 검증은 배포 후 별도 기록합니다.

## OCR 및 방문 통계 (v2)
- 미션 보드 좋은 첫 경로: 현재 계정/게임 선택 → 스크린샷 OCR → 이미지 선택(또는 예제) → 인식 → 미션 값 확인 → 가져오기 확인.
- OCR 모델은 기존 저장소의 로컬 Tesseract 한국어/영어 모델을 재사용합니다. 업로드 이미지·인식 원문·미션 기록은 서버로 전송하지 않습니다. 미션별 마감 추정값·목표는 반드시 직접 검토하십시오.
- 동일 유형, 제목(공백 무시), 마감일, 목표량이면 중복으로 간주합니다. 진행량은 더 높은 값만 반영하며 기존 보상/조건은 보존합니다.
- 방문 통계는 **동의 후에만** 기존 GA4 속성으로 전송합니다. 광고 동의는 항상 거절이며, 계정 ID, 별칭, 미션 제목, OCR 원문, 이미지는 전송하지 않습니다.
- 지표: page_view, rq_visit(기기별 KST 일 최초), rq_return_visit(이전에 동의 방문한 브라우저의 다른 날짜), rq_screen, rq_ocr_open, rq_ocr_result, rq_ocr_imported, rq_mission_saved, rq_mission_progress, rq_mission_completed, rq_pass_saved. 브라우저 로컬 기준이라 사람 수/실제 재방문 수와 일치하지 않을 수 있습니다.
- QA는 URL의 rq qa 모드 `?rqqa=1`에서 세션 동안 rq_qa_ 접두사와 debug_mode로 분리됩니다. GA4 DebugView에서 실제 수신 여부를 확인하세요. 개발자 트래픽 필터 상태에 따라 QA 방문 자체가 일반 방문 보고서에 집계될 수 있습니다.
- 검증: `node --test test.js qa/ocr-analytics.test.js`.
