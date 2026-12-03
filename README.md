# Penwright

**A lightweight, open-source writing assistant for Chromium browsers, powered by the
LLM you choose.** Type in any text field; Penwright checks your text when you pause,
shows the fixes as a word-level diff, and writes back the ones you keep. A second tab
rewrites the text in the tone and formality you pick.

![Corrections panel next to an email draft](docs/screenshots/corrections.png)

- **Your model, your key.** Kilo Gateway, OpenRouter, OpenAI, DeepSeek, ClinePass,
  Command Code, Groq, Google Gemini, NVIDIA NIM, Requesty, Cerebras, Ollama, LM Studio,
  or any OpenAI-compatible endpoint. Works out of the box with no key: the default is
  Kilo Gateway's free model.
- **Chain free tiers.** List providers in priority order; when one is rate limited or
  times out, the next answers and the first sits out a cool-down. Several free keys
  cover everyday checking without paying.
- **Fix grammar, spelling, and punctuation** with minimal edits. Click any change to
  skip it; Apply keeps your editor's undo history and formatting.
- **Rewrite in 8 tones** (friendly, confident, professional, diplomatic, concise,
  persuasive, empathetic, neutral) on a 5-step casual ↔ formal scale.
- **Works where you write:** text areas, text inputs, and rich-text (contenteditable)
  editors, including fields inside iframes.
- **Small and private:** Manifest V3, plain JavaScript, no build step, no runtime
  dependencies, under 40 KB zipped. No analytics; text goes only to the endpoint you set.

| Tone & rewrite | Dark mode | Popup |
|---|---|---|
| ![Rewrite](docs/screenshots/rewrite.png) | ![Dark mode](docs/screenshots/corrections-dark.png) | ![Popup](docs/screenshots/popup.png) |

## Install

Penwright runs in Chrome, Edge, Brave, Arc, Vivaldi, Opera, and other Chromium browsers
(version 116 or later).

1. Download or clone this repository.
2. Open `chrome://extensions` (or `edge://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and select the `src/` folder.
4. That's it. Type in any text field and click the Penwright badge to check it. The
   default provider is Kilo Gateway's free model (`kilo-auto/free`), which needs no key.

Check-as-you-type is off by default, because the free model is shared and rate limited.
Turn it on in the popup or the options. To use your own key or another provider, open
the options page.

## Quick start with each provider

| Provider | What you need |
|---|---|
| OpenRouter | An API key. Default model `openrouter/free`, fallback `deepseek/deepseek-v4.1-flash`. |
| OpenAI | An API key. Default `gpt-6-luna`. |
| DeepSeek | An API key. Default `deepseek-flash`. |
| Kilo Gateway (Kilo Code, default) | Nothing for the default `kilo-auto/free`. A Kilo key for paid models. |
| Command Code | A key from a plan with Provider API access. Default `deepseek/deepseek-v4-flash`. |
| ClinePass (Cline) | A ClinePass subscription and a Cline key. Default `cline-pass/deepseek-v4.1-flash`. |
| Z.ai GLM Coding Plan | A Coding Plan key and a GLM model id. |
| Groq, Google Gemini, NVIDIA NIM, Requesty | A free API key each. See [free tiers](docs/providers.md#free-tiers). |
| Cerebras | An API key (trial credit needs a card). Default `gpt-oss-120b`. |
| Moonshot (Kimi), Mistral | An API key, then **Load models**. |
| Ollama | `ollama serve` and a pulled model. No `OLLAMA_ORIGINS` setup needed. |
| LM Studio | Local server started with a model loaded. |
| Unsloth Studio | `unsloth studio` and an `sk-unsloth-…` key. |
| Custom | Any OpenAI-compatible `/v1` URL (vLLM, llama.cpp, LiteLLM, Together…). |

Details, including OpenRouter's zero-data-retention setting and free-model limits, are
in [docs/providers.md](docs/providers.md).

## Documentation

- [User guide](docs/user-guide.md): badge states, reviewing and applying changes,
  rewriting, settings, troubleshooting
- [Providers](docs/providers.md): setup for each provider, fallback behaviour, choosing
  a model
- [Privacy policy](docs/privacy.md): what is sent where, what is stored, permissions
- [Development](docs/development.md): architecture, tests, screenshots, releasing,
  contributing

## Development

```sh
npm install && npx playwright install chromium
npm test             # unit + end-to-end tests with the real extension (no network)
npm run test:live    # live OpenRouter tests; needs OPENROUTER_API_KEY or .env
npm run zip          # dist/penwright-<version>-{chromium,firefox}.zip
```

See [docs/development.md](docs/development.md).

## License

[MIT](LICENSE) © 2026 Linh Vu
