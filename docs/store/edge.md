# Microsoft Edge Add-ons submission

Copy-paste content for [Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/),
in the order the form asks for it. Images are in this folder; rebuild them with
`python3 scripts/store-assets.py` after `npm run screenshots`.

## 1. Package

Upload `dist/penwright-<version>-chromium.zip` (`npm run zip`). This first upload has to be
done by hand; CI only updates an existing product. Afterwards, copy the product ID from
the extension overview into the `EDGE_PRODUCT_ID` secret (see
[development](../development.md#repository-secrets)).

## 2. Availability

- **Visibility:** Public
- **Markets:** All markets

## 3. Properties

| Field | Value |
|---|---|
| Category | Productivity |
| Website | _public project page (see note below)_ |
| Support contact detail | _public issues page or a support email_ |
| Mature content | unchecked |

## 4. Privacy

### Single purpose description

```
Penwright checks and rewrites the text the user types in web page text fields. It sends the text of the focused field to a language model endpoint that the user configures (OpenRouter, OpenAI, DeepSeek, a local server such as Ollama or LM Studio, or any OpenAI-compatible URL), then shows the suggested grammar, spelling and punctuation fixes, or a rewrite in the chosen tone and formality, as a word-level diff the user can review and apply to the field.
```

### Permission justification

**storage**

```
Stores the user's settings on the device: provider, base URL, API key, model names, tone and formality defaults, timing preferences, theme, and the list of sites where the extension is turned off. Nothing is synced or sent anywhere else.
```

**declarativeNetRequestWithHostAccess**

```
Adds one session rule that removes the Origin header from requests the extension itself makes to localhost, 127.0.0.1 and [::1]. Local model servers such as Ollama reject requests that carry a browser-extension Origin, so without this rule users would have to change their server's configuration. The rule matches only requests initiated by the extension (initiatorDomains is the extension's own ID), so requests made by web pages are never modified.
```

**Host permissions (`<all_urls>`)**

```
Needed for two reasons. (1) The content script shows the Penwright badge and suggestion panel in text areas, text inputs and rich-text editors on any website where the user writes, including fields inside iframes; the user can turn it off per site from the toolbar popup or options page. (2) The extension calls whatever model endpoint the user enters in the options (a cloud provider, a self-hosted server, or localhost), so the set of hosts is not known in advance. The content script only reads the text of the field the user is focused on, never password fields, and does nothing until the user types or clicks the badge.
```

### Remote code

**No, I am not using remote code.** (All scripts ship in the package; the model returns
JSON text that is displayed, never executed.)

### Data usage

Tick:

- **Website content** – the text of the field being edited is sent to the model endpoint.
- **Personal communications** – that text is often an email, chat message, or post.
- **Authentication information** – optional but safer to tick: the user's own provider API
  key is stored locally and sent only to that provider.

Leave the rest unticked (no personally identifiable information beyond what the user
types, no health, financial, location, web history, or user activity data).

Certify all three statements (no selling or transferring data outside the approved use,
no use unrelated to the single purpose, no creditworthiness or lending use).

### Privacy policy URL

_Public URL of [privacy.md](../privacy.md)._ It already covers what is sent, where, what is
stored, and why each permission is needed.

## 5. Store listing (English)

**Extension name** and **Short description** come from the manifest and are read-only here:

- Penwright – LLM writing assistant
- Grammar fixes, tone and formality rewrites in any text field, powered by the LLM you choose.

### Description

```
Penwright is a lightweight, open-source writing assistant that runs on the language model you choose. Type in any text field and Penwright checks your text when you pause, shows each fix as a word-level diff, and writes back only the changes you keep. A second tab rewrites your text in the tone and formality you pick.

YOUR MODEL, YOUR KEY
• Works with OpenRouter (free models out of the box, with a low-cost fallback when they are busy), OpenAI, DeepSeek, and local servers: Ollama, LM Studio, and Unsloth Studio.
• Any OpenAI-compatible endpoint also works: vLLM, llama.cpp, LiteLLM, Groq, Together, a company gateway, and more.
• Each provider remembers its own URL, key, and model, so you can switch without retyping. A fallback model answers when the main one fails or is rate limited.
• Run a local model and your text never leaves your computer.

FIX GRAMMAR, SPELLING, AND PUNCTUATION
• A small badge in the corner of the field shows when Penwright is checking and how many suggestions it found.
• The panel shows your whole text with each change marked, plus a card per change explaining why.
• Click any change to skip it. Apply writes the rest into the field through the editor's own input path, so Ctrl+Z still works and your formatting stays intact.
• Edits are kept minimal: Penwright fixes mistakes without rephrasing your writing.
• Choose American, British, Australian, or Canadian English, or keep the variant you write in.

REWRITE IN THE RIGHT TONE
• Eight tones: neutral, friendly, confident, professional, diplomatic, concise, persuasive, and empathetic.
• A five-step formality scale from very casual to very formal.
• Review the rewrite as a diff, then apply it or copy it.

WORKS WHERE YOU WRITE
• Text areas, text inputs, and rich-text editors, including fields inside iframes: email, chat, social media, forms, documents.
• Turn it off for any site in one click from the toolbar, or check only when you click the badge.
• Skips password fields, code editors, and fields that opt out.
• Espresso-and-gold theme that follows dark mode, or a GitHub-style light theme.

PRIVATE BY DESIGN
• No account, no Penwright server, no analytics, no tracking, no ads.
• Your text goes only to the endpoint you configure, and only the field you are editing is sent.
• Settings and API keys are stored only in your browser.

GETTING STARTED
1. Install Penwright. The options page opens.
2. Pick a provider and paste your API key (not needed for Ollama or LM Studio). A free OpenRouter key is enough to start.
3. Press Test connection, then start typing in any text field.

Penwright is free and MIT-licensed. It uses your own provider account; any usage costs are between you and that provider.
```

### Images

| Field | File |
|---|---|
| Extension logo (300×300) | `logo-300.png` |
| Small promotional tile (440×280) | `promo-small-440x280.png` |
| Large promotional tile (1400×560) | _optional, not provided_ |
| Screenshot 1 – corrections | `screenshot-1.png` |
| Screenshot 2 – tone & rewrite | `screenshot-2.png` |
| Screenshot 3 – dark mode | `screenshot-3.png` |
| Screenshot 4 – options | `screenshot-4.png` |
| Screenshot 5 – toolbar popup | `screenshot-5.png` |
| Screenshot 6 – GitHub light theme | `screenshot-6.png` |

### Search terms (max 7 terms, 21 words, 30 characters each)

```
grammar checker
writing assistant
AI rewrite
tone
proofreading
spell check
LLM
```

## 6. Notes for certification

Replace the placeholder with a test key before submitting. An OpenRouter key with a small
credit limit (for example $1, set under openrouter.ai → Keys → Edit → Credit limit) is
enough; revoke it after approval.

```
Penwright needs a language model endpoint to do anything. To test it:

1. After installing, the options page opens (or right-click the toolbar icon → Extension options).
2. Provider: OpenRouter (selected by default). Paste this test API key: <TEST_OPENROUTER_KEY>
3. Press "Test connection". A green result shows the model that answered and its fix for a sample sentence.
4. Open any page with a text field (for example https://www.w3schools.com/tags/tryit.asp?filename=tryhtml_textarea or any webmail compose window) and type a sentence with mistakes, such as: "Thanks for you quick reply. I has reviewed the proposal and their are a few point we should discuss."
5. After a short pause, the square badge in the bottom-right of the field shows a number. Click it to open the panel: changes are shown as a diff; click a change to skip it, then press Apply.
6. Switch to the "Tone & rewrite" tab, pick a tone and formality, and press Rewrite.
7. The toolbar popup can turn the extension off for the current site.

Notes:
- No account or sign-in is required. The extension has no server of its own; the text of the focused field is sent only to the endpoint configured in step 2.
- The default model "openrouter/free" is rate limited by OpenRouter; if it is busy, the fallback model (deepseek/deepseek-v4.1-flash) answers instead. The model that answered is shown in the panel header.
- declarativeNetRequestWithHostAccess is used only to strip the Origin header from the extension's own requests to localhost, so local servers like Ollama accept them.
- Without a key, the badge shows "!" with the message "Add your API key"; this is expected.
```
