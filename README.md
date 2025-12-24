<p align="center">
  <img src="icons/logo-premium.png" width="180" height="180" alt="ClariRead Logo">
</p>

# ClariRead 📖✨

**Turn Information Overload into Instant Clarity.**

ClariRead is a privacy-first browser extension that transforms messy, long webpages into clean, structured insights. Unlike other summarizers that just give you a wall of text, ClariRead acts as an intelligent analyst, extracting:
- 🎯 **Executive Summaries**
- ✅ **Action Items**
- 💡 **Key Facts & Figures**
- ❓ **Thought-Provoking Questions**

Best of all? **It's 100% private.** Your browsing history never leaves your device. You bring your own AI intelligence (API key) or run it entirely offline with Ollama.

---

## ✨ Features

- **Privacy by Design**: No tracking, no analytics, no middleman servers.
- **Flexible Intelligence**: Support for:
  - 🆓 **Groq** (Fast Llama 3.1) - *Recommended for speed*
  - 🧠 **OpenAI** (GPT-4o)
  - 🤖 **Anthropic** (Claude 3.5 Sonnet)
  - 🏠 **Ollama** (100% Offline / Local)
  - ✨ **Gemini** (Google's Flash models)
- **Structured Output**: Get usable notes, not just generic paragraphs.
- **One-Click Export**: Copy everything to Markdown for Notion, Obsidian, or your favorite notes app.

---

## 🚀 How to Install (For Everyone)

You don't need to be a developer to use ClariRead! We provide ready-to-use packages.

### 1️⃣ Download
Go to the code list above and download the **`.zip`** file for your browser:
- **Chrome / Brave / Edge:** Download `clariread-chrome.zip`
- **Firefox:** Download `clariread-firefox.zip`

*(Don't see them? You can also click the green "Code" button -> "Download ZIP", unzip it, and look inside)*

### 2️⃣ Install on Chrome / Edge / Brave
1. **Unzip** the `clariread-chrome.zip` file you just downloaded. You should now have a folder named `clariread-chrome`.
2. Open your browser and go to `chrome://extensions`.
3. Toggle **Developer mode** on in the top right corner.
4. Click the **Load unpacked** button (top left).
5. Select the **folder** you unzipped (`clariread-chrome`).
6. Done! 🎉 Pin the extension to your toolbar.

### 3️⃣ Install on Firefox
1. **Unzip** the `clariread-firefox.zip` file.
2. Open Firefox and enter `about:debugging` in the address bar.
3. Click **"This Firefox"** on the left.
4. Click **"Load Temporary Add-on..."**
5. Go into the folder you unzipped and select the `manifest.json` file.
6. Done! 🦊

---

## ⚙️ Setup & Usage

1. Click the **ClariRead icon** in your browser toolbar.
2. Click the **Settings (⚙️)** icon in the corner.
3. Choose your AI Provider.
   - *Recommendation:* Create a **free** account at [console.groq.com](https://console.groq.com), get an API Key, and paste it in. It's incredibly fast and free.
4. Navigate to any article or page you want to read.
5. Click **"Summarize Page"**.

---

## 💻 For Developers (Build from Source)

If you want to contribute or modify the code:

```bash
# 1. Clone the repo
git clone https://github.com/shauryanegi/clariread-extension.git
cd clariread-extension

# 2. Install dependencies
npm install

# 3. Build
npm run build:chrome   # For Chrome
npm run build:firefox  # For Firefox

# 4. Load dist/ folder
# Load the 'dist' folder as an unpacked extension in your browser.
```

## 🔒 Privacy Policy

ClariRead is "Local-First Software".
- **We do not collect data.**
- **We do not have a backend server.**
- Your API keys are saved in your browser's local storage.
- Page content is sent **directly** from your browser to your chosen AI provider (e.g., OpenAI or Groq) and nowhere else.

## License
MIT
