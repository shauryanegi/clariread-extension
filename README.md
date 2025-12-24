<p align="center">
  <img src="icons/logo-premium.png" width="200" height="200" alt="ClariRead Logo">
</p>

# ClariRead 📖✨

A privacy-first browser extension that extracts structured notes, action items, and key facts from any webpage.

## Features

- **Structured Extraction**: Get summaries, action items, key facts, and open questions
- **Multiple LLM Options**: 
  - 🆓 **Groq** (Free) - Fast inference with Llama 3.1
  - 🆓 **Gemini** (Free tier) - Google's Gemini Flash
  - 💳 **OpenAI** - GPT-4o-mini (BYOK)
  - 💳 **Anthropic** - Claude 3 Haiku (BYOK)
  - 🏠 **Ollama** - Run locally, fully offline
  - 📝 **Basic Mode** - No LLM needed (limited)
- **Privacy First**: API keys stored locally, zero telemetry
- **Cross-Browser**: Works on Chrome and Firefox
- **Export**: Copy as Markdown with one click

## 🚀 Installation

### Option 1: Install from Source (Recommended for Developers)

**Chrome / Edge / Brave**
1. Clone this repository.
2. Run `npm install` then `npm run build:chrome`.
3. Open `chrome://extensions`.
4. Enable **Developer mode** (top right).
5. Click **Load unpacked** and select the `dist` folder.

**Firefox**
1. Clone this repository.
2. Run `npm install` then `npm run build:firefox`.
3. Open `about:debugging#/runtime/this-firefox`.
4. Click **Load Temporary Add-on...**
5. Select `dist/manifest.json`.

### Option 2: Install from Release Package

If you have downloaded the `.zip` release (`clariread-chrome.zip` or `clariread-firefox.zip`):

1. **Unzip** the file.
2. Follow the "Load unpacked" (Chrome) or "Load Temporary Add-on" (Firefox) steps above, selecting the unzipped folder.

## Development

```bash
# Install dependencies
npm install

# Build for Chrome
npm run build:chrome

# Build for Firefox
npm run build:firefox

# Watch mode (auto-rebuild)
npm run watch
```

## Project Structure

```
clariread/
├── src/
│   ├── content/      # Page content extraction
│   ├── background/   # Service worker
│   ├── llm/          # LLM provider adapters
│   ├── panel/        # Side panel UI
│   ├── options/      # Settings page
│   └── utils/        # Browser API, storage, prompts
├── dist/             # Built output
└── icons/            # Extension icons
```

## Privacy

- ✅ API keys stored in local browser storage only
- ✅ Content sent only to your chosen LLM provider
- ✅ No analytics, tracking, or telemetry
- ✅ No server-side component

## License

MIT
