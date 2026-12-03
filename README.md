<p align="center"><img src="docs/iterleaf.svg" width="104" alt="Iterleaf"></p>
<h1 align="center">Iterleaf</h1>
<p align="center"><b>Learn. Reflect. Evolve.</b></p>
<p align="center"><b>English</b> · <a href="README.ko.md">한국어</a></p>

<br>

<h2 align="center">Everyone learns<br>at their own pace.</h2>

<p align="center">From planning to understanding, tracking and review.<br>One space that grows with the way you learn.</p>

<p align="center"><a href="#getting-started-mac"><img src="docs/brand/start-en.svg" height="60" alt="Get Iterleaf"></a> <a href="https://t2easure.github.io/Iterleaf/?lang=en"><img src="docs/brand/demo-en.svg" height="60" alt="Try it online"></a></p>

<p align="center"><a href="https://t2easure.github.io/Iterleaf/?lang=en"><img src="docs/screenshots/tour-en.gif" width="880" alt="Iterleaf tour: today, exam rail, schedule, subjects, study log, search, ask about a subject"></a></p>

<table align="center">
<tr>
<td align="center" width="260"><img src="docs/brand/plan.svg" width="34" alt=""><br><b>Plan</b><br><sub>A plan that fits you</sub></td>
<td align="center" width="260"><img src="docs/brand/reflect.svg" width="34" alt=""><br><b>Reflect</b><br><sub>Study to understand</sub></td>
<td align="center" width="260"><img src="docs/brand/evolve.svg" width="34" alt=""><br><b>Evolve</b><br><sub>Learning that adapts</sub></td>
</tr>
</table>

<br>

Some days you get further than planned. Other days a single page takes hours to understand.

That isn't a failed plan. It's proof that you are learning.

Iterleaf records how you study, learns from it, and changes with you. Plans, materials, notes, questions and review: every scattered moment of studying, connected in one place.

**Instead of you keeping up with the plan, the plan keeps up with you.**

## Why Iterleaf?

### Why does studying take so many tools?

The schedule lives in a calendar, slides in a folder, notes in a notes app, and questions in an AI chat.

Studying is one process, but the tools are disconnected. What you learned today, what you still don't get, and what to study tomorrow are left for you to piece together.

Iterleaf started from that frustration.

A single study space where planning and doing, understanding and review are connected, and today's learning shapes tomorrow's plan.

**Not another study tool, but a different way of studying.**

<br>

## Tour

### Today
Today's tasks, a timer, time studied today with three rings (study, review, quiz), days left until each exam and how ready you are for each subject. Check off a task and its progress goes up and the rest of the schedule is rebuilt.

### Exam rail
Everything from today to your last exam on one line. The nearest exam gently pulses; hover over a pin to see readiness, remaining work and the next task.

<p align="center"><img src="docs/screenshots/rail-light-en.jpg" width="880" alt="Exam rail"></p>

### Schedule
Tasks are placed within your daily available hours, earliest exam first, so each subject is done by the day before its exam. View it as a calendar, list or timeline. The screen turns dark at night.

<p align="center"><img src="docs/screenshots/plan-night-en.jpg" width="880" alt="Schedule (night)"></p>

### Subjects
Estimated time, time left, progress and planned date for each task. Keep lecture materials in each subject's library and link the pages each task covers.

<p align="center"><img src="docs/screenshots/subjects-light-en.jpg" width="880" alt="Subjects"></p>

### Ask about a subject (⌘J)
Stuck while studying? Just ask. **The AI reads the lecture materials you uploaded** and answers in your language and cites the pages it used as `(material p.N)`. Click a citation to open that page.

- Comparisons as tables, key points in bold: answers you can study from directly.
- Paste (⌘V) or drop a screenshot of a problem and ask about it.
- Pick a range for a **quiz** (5 or 10 questions) or a **mock exam** (10–20 questions). One click makes a **weak-spot note** of concepts you keep missing, or a **one-page summary** for the night before. Questions you got wrong come back in the next quiz.
- Each subject keeps its own conversation, and answers are based on the material you are viewing.
- Select text in a note or a PDF and an **"Ask AI"** button appears; click it to ask about that passage.

<p align="center"><img src="docs/screenshots/chat-light-en.jpg" width="880" alt="Ask about a subject"></p>

### Study notes
Add lecture materials and lecture transcripts (several, each titled by class), write your instructions, and the AI writes study notes in a pen-color style (definitions blue, exam points red, examples green) along with a task list. **Figures, charts and diagrams from the slides are placed where each one is explained.** If you pick your own handwritten notes PDF as the base, **the original pages stay untouched**, and only the new content is inserted between the right pages. Progress shows in the sidebar while it works.

<p align="center"><img src="docs/screenshots/notes-light-en.jpg" width="880" alt="Study notes"></p>

### Study log
Actual study time by day and subject, with a calendar. As your log grows, "Estimate from materials" uses your own pace (time per page, actual vs. estimated) to re-estimate the remaining tasks.

<p align="center"><img src="docs/screenshots/records-light-en.jpg" width="880" alt="Study log"></p>

### Also
- Adjust the plan by chatting: progress, estimates, pinned dates, exam dates, adding or removing subjects, default study hours
- Transitions that connect screens, a light that follows the cursor, a focus mode for the timer
- Automatic dark screen from 10 p.m. to 6 a.m.

## Getting started (Mac)

> Before installing, you can try the screens and scheduling in the [online demo](https://t2easure.github.io/Iterleaf/?lang=en). The demo has no AI features (notes, asking, AI plan changes), and what you enter is saved only in that browser.

1. Open **Terminal** (search "Terminal" in Spotlight, or Applications › Utilities › Terminal).
2. Paste this line and press Enter.

   ```bash
   curl -fsSL https://raw.githubusercontent.com/t2easure/Iterleaf/main/install.sh | bash
   ```

   - It downloads the app to `Iterleaf` in your home folder and installs what it needs (Node.js, and Codex for ChatGPT) inside that folder only. The first install takes 5–10 minutes.
   - When it's done, the app opens in your browser and an **Iterleaf icon appears on your Desktop**. From then on, double-click the icon and it opens in a few seconds.
   - New versions are applied automatically. Your study log and notes are kept.
3. When the app opens, choose your language (English or 한국어; you can change it later in Settings), then follow the steps on the first screen.

   <img src="docs/screenshots/welcome-light-en.jpg" width="720" alt="First screen">

   - **Connect AI:** choose ChatGPT or Claude, click "Connect ChatGPT account" (or Claude) and sign in in the browser window that opens. It stays connected until you disconnect.
   - **Add subjects:** two example subjects are included to show how it works. Edit them, or clear them with "Delete examples and start fresh" and add your own (name, exam date, units to study).
   - **Make notes:** add lecture materials on the subject screen.
4. **The first run right after installing** runs in the Terminal window you installed from. Keep that window open (minimizing is fine); closing it stops the app.
   **When you start it from the Desktop icon later**, a loading screen appears and the app starts in the background, with no Terminal window. To quit, use Settings › Quit Iterleaf.

> If you download the ZIP and double-click `시작하기.command`, macOS may block it as unverified. Use the one-line install above, or click **Done** on the warning, then **Open Anyway** at the bottom of **System Settings › Privacy & Security**.

### AI settings

In Settings, choose the AI (ChatGPT / Claude), the model, and the reasoning effort (separately for notes and for everything else).

<img src="docs/screenshots/settings-light-en.jpg" width="720" alt="AI settings">

### AI usage

- **ChatGPT plan:** runs through OpenAI's official Codex. It counts against your Codex usage, separate from ChatGPT chat.
- **Claude plan:** runs through Anthropic's official Claude Code. It counts against your Claude plan usage.
- Either way, your 5-hour and weekly usage is shown at the bottom left.
- "Estimate from materials" and note making keep running after you close the window, with progress in the sidebar.
- A set of notes usually takes 5–30 minutes.

## Where is my data?

- Subjects, schedule, log and materials are stored **only on your computer**: in browser storage and the app's `data/` folder. Generated notes are in `notes/`.
- The app sends nothing to its own server. Only when you use an AI feature are the selected materials sent to ChatGPT or Claude under your own account.
- The app only opens on your own computer (`127.0.0.1`), so other devices on the same Wi-Fi can't reach it.
- Export and import a JSON or zip backup in Settings.

## Development

```bash
npm install
npm run dev          # http://127.0.0.1:3000
npm test             # scheduling and AI response tests
npm run build:html   # single HTML file without a server (no AI features)
```

- Demo: pushing to main runs [.github/workflows/demo.yml](.github/workflows/demo.yml), which publishes the single HTML file to GitHub Pages.
- README images: [scripts/readme/](scripts/readme/) (captured with fictional sample data; the animated preview at the top is `tour.mjs`)

- Scheduling: [lib/scheduler.ts](lib/scheduler.ts)
- AI runner (shared by Claude Code / Codex): [lib/server/ai.ts](lib/server/ai.ts)
- Note template: [lib/noteTemplate.ts](lib/noteTemplate.ts)

Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4 and zustand.
