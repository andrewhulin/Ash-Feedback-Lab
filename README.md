# Ash Feedback Lab

**AI persona characters review your Figma designs and give character-driven feedback in a 3D sandbox.**

Each character has a detailed backstory, personality, and real-world perspective. They walk through your Figma screens one by one, react to what they see, and leave structured feedback — organized by screen on a live Kanban board. When they're done, you can ask each character follow-up questions in their voice.

---

## What It Looks Like

A Three.js 3D office fills the screen. Animated characters sit at desks and work through your Figma file. As they review each screen, feedback cards appear in the Kanban board on the right. The Activity Log on the left shows their thoughts and reactions in real time. Click any character to inspect their backstory and source research quotes, or open a chat to ask them follow-up questions once the review is done.

---

## Before You Start

You'll need three things installed or set up before running the app:

**1. Node.js (version 18 or higher)**

Node.js is the runtime that powers the local development server. If you don't have it:

- Go to [nodejs.org](https://nodejs.org) and download the **LTS** version (the one labeled "Recommended For Most Users")
- Run the installer and follow the prompts
- To verify it worked, open Terminal (Mac) or Command Prompt (Windows) and type `node --version` — you should see something like `v20.x.x`

**2. An LLM API key**

The app uses an AI model to power each character. You need an API key from one of these providers:

| Provider | Where to get a key | Key format |
|---|---|---|
| **Anthropic (Claude)** — recommended | [console.anthropic.com](https://console.anthropic.com) → API Keys | `sk-ant-...` |
| **Google Gemini** | [aistudio.google.com](https://aistudio.google.com) → Get API key | `AIza...` |
| **OpenAI** | [platform.openai.com](https://platform.openai.com) → API keys | `sk-...` |

The key is entered directly in the app — it stays in your browser's local storage and is never sent anywhere except the provider's API. You can use any of the three providers.

**3. A Figma personal access token** (only needed to load your designs)

- Log in to Figma, then go to your **Account Settings** (click your profile photo → Settings)
- Scroll down to **Personal access tokens** and click **Generate new token**
- Give it a name (e.g. "Ash Feedback Lab"), set expiration to whatever you prefer, and copy the token — it starts with `figd_`
- Save it somewhere safe; you won't be able to see it again

---

## Getting the Code

### If you're familiar with Git:
```bash
git clone https://github.com/YOUR_REPO_URL/ash-feedback-lab.git
cd ash-feedback-lab
```

### If you're not familiar with Git:
1. Go to the repository page on GitHub
2. Click the green **Code** button near the top right
3. Select **Download ZIP**
4. Unzip the downloaded file somewhere you can find it (like your Desktop)
5. Open Terminal (Mac: press `Cmd + Space`, type "Terminal") or Command Prompt (Windows: press `Win + R`, type "cmd")
6. Navigate into the project folder. For example if you unzipped it to your Desktop:
   ```
   cd ~/Desktop/ash-feedback-lab
   ```

---

## Setup

All commands below should be run from inside the `App` folder:

```bash
cd "App"
```

### Step 1 — Install dependencies (one-time)

```bash
npm install
```

This downloads all the libraries the app needs. It may take a minute. You only need to do this once.

### Step 2 — Load your Figma designs (one-time per project)

This step exports all your Figma screens as images and saves them locally. You only need to re-run this when your designs change.

**Option A — using a `.env` file (easier for repeated use):**

Create a file called `.env` inside the `App` folder with this content:
```
FIGMA_TOKEN=figd_your_token_here
```
Then run:
```bash
npm run fetch-screens "https://www.figma.com/design/YOUR_FILE_KEY/Your-File-Name?node-id=0-1"
```

**Option B — inline (one-off):**
```bash
FIGMA_TOKEN=figd_your_token_here npm run fetch-screens "https://www.figma.com/design/YOUR_FILE_KEY/Your-File-Name?node-id=0-1"
```

> **How to find your Figma URL:** Open your Figma file in the browser. The URL in your address bar is what you paste in. Make sure it includes `?node-id=0-1` or similar at the end — if it doesn't, click on the canvas and the URL will update.

This saves a `public/screens.json` file. Once this is done, you don't need your Figma token again to run the app.

### Step 3 — Start the app

```bash
npm run dev
```

You'll see output like:
```
  VITE v6.x.x  ready in 500ms
  ➜  Local:   http://localhost:3000/
```

Open **http://localhost:3000** in your browser.

---

## Using the App

**1. Enter your API key**

On first load, the app will prompt you for an LLM API key. Paste the key you got from Anthropic, Google, or OpenAI. Select the matching provider from the dropdown. The key is saved in your browser — you only need to do this once per browser.

**2. Pick your characters**

Click the character badge in the header (shows the number of characters selected) to open the character picker. You'll see all available characters with their backstories, expertise areas, and the real research that inspired them. Select the ones you want — you can pick any combination from any set. There's also a **Create Your Own Character** option if you want to add a custom persona.

**3. Connect your Figma file**

Click the **Figma** button in the header. If you ran `fetch-screens` in Step 2, your screens load automatically. If you prefer to load a file live, paste the Figma URL and your token in the modal.

**4. Start the review**

Click **Start Review**. Each character will begin working through your screens in order — one screen at a time, giving exactly one feedback card per screen. Watch the 3D scene as they react, think aloud, and express emotions. Feedback populates the Kanban board on the right, organized by screen name.

**5. Ask follow-up questions**

Once all characters have finished reviewing every screen, the "Ask Follow-up" button in the Inspector panel (right side) becomes active. Click any character in the 3D scene to select them, then hit **Ask Follow-up** to open a chat. Ask anything in natural language — "Why did that screen confuse you?", "Would you trust this app with your health data?", "What would make this better for someone your age?" — and they'll respond in character.

---

## Characters

The app ships with three sets of characters, each designed for a different research angle:

| Set | Characters | Focus |
|---|---|---|
| **Interview Insights** | Gloria (68, retired teacher), Marcus (47, warehouse manager), Priya (20, CS student) | Synthesized from real user interview archetypes |
| **Edge Cases** | Jordan (19, anxious student), Diana (34, overwhelmed parent), Ray (52, guarded divorcee) | Undertested demographics and stress scenarios |
| **Accessibility Focus** | Sam (28, blind QA engineer), Mika (23, ADHD designer), Elise (41, ESL nurse) | Inclusive design and accessibility perspective |

Each character has a personality, a detailed backstory, a mission statement, and source quotes from real research that inspired their creation. Their feedback references their own life experiences — not generic design heuristics.

---

## Supported LLM Providers

The app supports three providers out of the box. Switch between them in the API key modal:

| Provider | Recommended model | Notes |
|---|---|---|
| **Anthropic Claude** | claude-sonnet-4-5 | Best visual analysis of Figma screenshots |
| **Google Gemini** | gemini-2.0-flash | Fast, good multimodal support |
| **OpenAI** | gpt-4o | Strong general performance |

---

## Project Structure

```
App/
├── public/
│   └── screens.json          # Pre-fetched Figma screens (generated by fetch-screens)
├── scripts/
│   └── fetch-screens.mjs     # Script to export Figma screens as static JSON
├── src/
│   ├── components/           # React UI (Kanban, Inspector, Logs, Modals, Chat)
│   ├── data/
│   │   └── agents.ts         # Character definitions — backstories, expertise, quotes
│   ├── hooks/
│   │   └── useAgencyOrchestrator.ts  # Screen-by-screen review loop
│   ├── prompts/
│   │   └── agentPrompts.ts   # System prompt construction per character
│   ├── services/
│   │   ├── agencyService.ts       # LLM API integration (vision + tool calls)
│   │   ├── figmaService.ts        # Figma API client
│   │   ├── toolHandlerService.ts  # Tool execution (give_feedback, think_aloud, etc.)
│   │   └── llm/                   # Multi-provider LLM adapters
│   ├── store/
│   │   └── agencyStore.ts    # Zustand state (feedback, logs, phase, screens)
│   └── three/                # 3D engine — scene, character rendering, navigation
├── .env                      # Your API keys (create this yourself, not committed)
├── package.json
└── vite.config.ts            # Vite dev server + Anthropic/Figma API proxy
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, TypeScript, TailwindCSS |
| 3D Engine | Three.js with WebGPU renderer, GPU instancing, TSL shaders |
| State | Zustand |
| LLM | Anthropic / Gemini / OpenAI (BYOK, proxied through Vite dev server) |
| Design data | Figma REST API or pre-fetched static JSON |

---

## Troubleshooting

**"API key not valid" error**
Double-check that you selected the correct provider in the modal to match your key. Anthropic keys start with `sk-ant-`, OpenAI keys start with `sk-`, and Gemini keys start with `AIza`.

**Figma screens not loading**
Make sure you ran `npm run fetch-screens` with a valid Figma URL and token. Check that `public/screens.json` exists and isn't empty. The Figma URL must point to an actual file (not a prototype link).

**"npm: command not found"**
Node.js isn't installed or isn't on your PATH. Reinstall from [nodejs.org](https://nodejs.org).

**The 3D scene is blank or laggy**
The 3D engine uses WebGPU, which requires a modern browser. Use the latest version of Chrome or Edge. Safari and Firefox have limited WebGPU support.

**Characters give feedback on wrong screens**
If you updated your Figma file, re-run `npm run fetch-screens` to refresh the screenshots.

---

## License

Source code is MIT licensed. The 3D office and character models are © Arturo Paracuellos (unboring.net) under CC BY-NC 4.0 — free for personal and educational use, not for commercial use without permission.
