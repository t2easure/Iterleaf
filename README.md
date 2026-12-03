<p align="center"><img src="docs/iterleaf.svg" width="96" alt="Iterleaf"></p>
<h1 align="center">Iterleaf</h1>
<p align="center"><b>Learn. Reflect. Evolve.</b><br>공부할수록 나에게 맞춰지는 학습 공간</p>

<p align="center"><img src="docs/screenshots/today-light.jpg" width="880" alt="오늘 화면"></p>

시험 날짜와 공부할 단원을 넣으면, 시험 전날까지 매일 할 공부를 자동으로 짜 주는 Mac용 공부 앱입니다. 공부한 만큼 기록하면 남은 공부를 내 실제 속도에 맞춰 다시 배치합니다.

강의자료 PDF와 녹음 전사본을 넣으면 AI가 시험 대비 정리본과 공부 항목을 만들어 줍니다. AI는 **내 ChatGPT 플랜이나 Claude 플랜**으로 돌아가고, 유료 API 키는 쓰지 않습니다.

## 둘러보기

### 오늘
오늘 할 공부, 타이머, 오늘 공부한 시간과 세 겹 링(공부·복습·퀴즈), 시험까지 남은 날과 과목별 준비도를 한 화면에서 봅니다. 공부 항목을 체크하면 진행률이 오르고 남은 일정이 다시 짜입니다.

### 시험 레일
오늘부터 마지막 시험까지 한 줄로 보여 줍니다. 가장 가까운 시험이 천천히 맥동하고, 핀에 마우스를 올리면 준비도와 남은 공부, 다음 할 항목이 뜹니다.

<p align="center"><img src="docs/screenshots/rail-light.jpg" width="880" alt="시험 레일 미리보기"></p>

### 전체 일정
시험이 빠른 과목부터, 시험 전날까지 끝나게 하루 공부 가능 시간 안에서 배치합니다. 달력·목록·타임라인으로 볼 수 있고, 밤에는 어두운 화면으로 바뀝니다.

<p align="center"><img src="docs/screenshots/plan-night.jpg" width="880" alt="전체 일정 (밤 화면)"></p>

### 과목
공부 항목별 예상 시간·남은 시간·진행률·예정일을 봅니다. 자료함에 강의자료를 모아 두고, 항목마다 볼 쪽을 연결할 수 있습니다.

<p align="center"><img src="docs/screenshots/subjects-light.jpg" width="880" alt="과목 화면"></p>

### 정리본 만들기
강의자료와 녹음 전사본(여러 개, 수업별 제목)을 넣고 지시사항을 적으면 AI가 펜 색 양식(정의 파랑·시험 빨강·예시 초록)의 정리본과 공부 항목을 만들어 줍니다. 손으로 쓴 필기본 PDF를 기준으로 고르면 **원본은 한 쪽도 바꾸지 않고**, 새 내용만 알맞은 쪽 사이에 끼운 PDF를 만듭니다. 만드는 동안 왼쪽 바에 진행 상황이 보입니다.

<p align="center"><img src="docs/screenshots/notes-light.jpg" width="880" alt="정리본 만들기"></p>

### 공부 기록
날짜별·과목별 실제 공부 시간과 달력. 기록이 쌓이면 '자료로 시간 계산'이 내 속도(쪽당 시간, 예상 대비 배수)를 반영해 남은 항목의 시간을 다시 추정합니다.

<p align="center"><img src="docs/screenshots/records-light.jpg" width="880" alt="공부 기록"></p>

### 그 밖에
- 자료 기반 질문·퀴즈·약점 노트, 대화로 계획 조정
- 화면 사이를 이어 주는 전환, 커서를 따라오는 빛, 타이머 몰입 모드
- 밤 10시~아침 6시 자동 어두운 화면

## 시작하기 (Mac)

1. **터미널**을 엽니다 (Spotlight에서 `터미널` 검색, 또는 응용 프로그램 › 유틸리티 › 터미널).
2. 아래 한 줄을 복사해 붙여 넣고 Enter를 누릅니다.

   ```bash
   curl -fsSL https://raw.githubusercontent.com/t2easure/Iterleaf/main/install.sh | bash
   ```

   - 홈 폴더의 `Iterleaf`에 앱을 받고, 필요한 프로그램(Node.js, ChatGPT 연결용 Codex)을 그 폴더 안에만 설치합니다. 처음에는 5~10분 걸립니다.
   - 끝나면 브라우저에 앱이 열리고, **바탕화면에 `Iterleaf 시작` 아이콘**이 생깁니다. 다음부터는 이 아이콘을 더블클릭하면 몇 초 만에 켜집니다.
   - 새 버전이 나오면 같은 한 줄을 다시 실행하면 됩니다. 내 공부 기록과 정리본은 그대로 남습니다.
3. 브라우저에 앱이 열리면 첫 화면의 안내대로 합니다.

   <img src="docs/screenshots/welcome-light.jpg" width="720" alt="첫 화면 안내">

   - **AI 연결:** ChatGPT 또는 Claude를 고르고 "계정 연결"을 누른 뒤, 열린 브라우저 창에서 로그인합니다. 한 번 연결하면 연결을 끊기 전까지 유지됩니다.
   - **과목 추가:** 처음에는 어떻게 쓰는지 보이도록 예시 과목 2개가 들어 있습니다. 예시를 고쳐 쓰거나, "예시 지우고 새로 넣기"로 지운 뒤 내 과목(이름, 시험일, 공부할 단원)을 넣습니다.
   - **정리본 만들기:** 과목 화면에서 강의자료를 넣습니다.
4. 앱을 쓰는 동안 검은 터미널 창은 열어 두세요(최소화는 괜찮아요). 닫으면 앱이 꺼집니다.

> ZIP으로 받아 `시작하기.command`를 더블클릭하면 macOS가 "열지 않음" 경고로 막을 수 있습니다. 그럴 때는 위의 한 줄 설치를 쓰거나, 경고에서 **완료**를 누른 뒤 **시스템 설정 › 개인정보 보호 및 보안** 맨 아래의 **그래도 열기**를 누르세요.

### AI 설정

설정에서 쓸 AI(ChatGPT / Claude), 모델, 생각 깊이(정리본용과 그 밖의 기능용 따로)를 고를 수 있습니다.

<img src="docs/screenshots/settings-light.jpg" width="720" alt="AI 설정">

### AI 사용량

- **ChatGPT 플랜:** OpenAI의 공식 프로그램 Codex로 돌아갑니다. ChatGPT 채팅과는 별도인 Codex 사용량에서 차감됩니다.
- **Claude 플랜:** Anthropic의 공식 프로그램 Claude Code로 돌아갑니다. Claude 플랜 사용량에서 차감되고, 왼쪽 아래에 사용량이 표시됩니다.
- 정리본 하나에 보통 5~30분 걸립니다. 만드는 동안 왼쪽 바에 진행 상황이 보이고, 창을 닫아도 계속 만들어집니다.

## 내 데이터는 어디에 있나요

- 과목, 일정, 기록, 자료는 **내 컴퓨터에만** 저장됩니다. 브라우저 저장소와 앱 폴더의 `data/`에 있고, 정리본 원본은 `notes/`에 있습니다.
- 이 앱이 따로 서버로 보내는 것은 없습니다. AI 기능을 쓸 때만 고른 자료가 내 계정의 ChatGPT 또는 Claude로 보내집니다.
- 앱은 내 컴퓨터(`127.0.0.1`)에서만 열려서 같은 와이파이의 다른 기기에서는 접속할 수 없습니다.
- 설정의 백업에서 JSON이나 zip으로 내보내고 가져올 수 있습니다.

## 개발

```bash
npm install
npm run dev          # http://127.0.0.1:3000
npm test             # 일정 계산·AI 응답 처리 테스트
npm run build:html   # 서버 없이 여는 단일 HTML (AI 기능 제외)
```

- 일정 계산: [lib/scheduler.ts](lib/scheduler.ts)
- AI 실행(Claude Code / Codex 공통): [lib/server/ai.ts](lib/server/ai.ts)
- 정리본 양식: [lib/noteTemplate.ts](lib/noteTemplate.ts)

Next.js 16, React 19, TypeScript, Tailwind CSS 4, zustand로 만들었습니다.
