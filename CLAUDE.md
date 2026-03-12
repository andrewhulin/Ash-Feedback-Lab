# Ash Feedback Lab

## Project Overview
**Ash Feedback Lab** — a playful 3D sandbox where AI persona characters review Figma designs and give character-driven design feedback. The web app (Three.js 3D office) serves as the observation/feedback dashboard.

## Setup & How to Run

### Prerequisites
- Node.js 18+
- An LLM API key (Anthropic `sk-ant-...`, Gemini, or OpenAI) from your provider
- A Figma personal access token (`figd_...`) from [figma.com/developers/api](https://www.figma.com/developers/api#access-tokens)

### 1. Install dependencies (one-time)
```bash
cd "App"
npm install
```

### 2. Pre-fetch Figma screens (one-time per design)
```bash
FIGMA_TOKEN=figd_xxx npm run fetch-screens "https://www.figma.com/design/YOUR_FILE_KEY/Your-File?node-id=0-1"
```

Or create a `.env` file in `App/`:
```
FIGMA_TOKEN=figd_xxx
```
Then:
```bash
npm run fetch-screens "https://www.figma.com/design/YOUR_FILE_KEY/Your-File?node-id=0-1"
```

This saves all screens as `public/screens.json`. No Figma token is needed at runtime.

### 3. Start the web app
```bash
npm run dev
```

### 4. Open and configure
1. Visit **http://localhost:3000** in your browser
2. Enter your **LLM API key** when prompted (stored in localStorage)
3. Click the Figma button — pre-fetched screens load automatically
4. Pick a persona set and hit **Start Review**

### Alternative: Live Figma API (no pre-fetch)
If you skip step 2, you can paste a Figma URL directly in the app. This requires:
- A Figma personal access token set in the API Key modal
- The Vite dev server proxy (already configured)

## Key File Locations
- **Persona Data:** `App/src/data/agents.ts`
- **Figma Service:** `App/src/services/figmaService.ts`
- **Fetch Script:** `App/scripts/fetch-screens.mjs`
- **Pre-fetched Screens:** `App/public/screens.json`
- **Prompts:** `App/src/prompts/agentPrompts.ts`
- **Tool Definitions:** `App/src/services/llm/toolDefinitions.ts`
- **Tool Handlers:** `App/src/services/toolHandlerService.ts`
- **Agency Service:** `App/src/services/agencyService.ts`
- **Orchestrator Hook:** `App/src/hooks/useAgencyOrchestrator.ts`
- **Store:** `App/src/store/agencyStore.ts`
- **3D Engine:** `App/src/three/`

## Architecture Notes
- 3 persona sets (Interview Insights, Edge Cases, Accessibility Focus) with picker at startup
- Personas review Figma design screens (pre-fetched as static JSON or fetched live via API)
- Claude Vision analyzes screenshots and gives design feedback per persona character
- 4 tools: give_feedback, navigate_to_screen, think_aloud, express_emotion
- Feedback board (Kanban) organized by screen name
- LLM API via BYOK (Bring Your Own Key) with Vite proxy (Anthropic, Gemini, OpenAI)

## Error Log

| Date | Bug | Resolution |
|------|-----|------------|
| 2026-03-11 | Pre-existing `import.meta.env` TS errors in three/ engine files | Not our code. Vite handles these at build time. `npx tsc --noEmit` shows them but `vite build` succeeds. |
