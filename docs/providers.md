# Providers

Penwright talks to every provider through the OpenAI-compatible
`POST {base URL}/chat/completions` API. `GET {base URL}/models` powers the **Load
models** button. Each provider keeps its own base URL, key, model, and fallback model,
so you can switch between them without retyping.

| Provider | Base URL | Default model | Key |
|---|---|---|---|
| OpenRouter | `https://openrouter.ai/api/v1` | `openrouter/free` → fallback `deepseek/deepseek-v4.1-flash` | required |
| OpenAI | `https://api.openai.com/v1` | `gpt-6-luna` | required |
| DeepSeek | `https://api.deepseek.com` | `deepseek-flash` | required |
| Kilo Gateway (Kilo Code) | `https://ai-gateway.kilo.ai/api/v1` | `kilo-auto/free` | optional for free models |
| Command Code | `https://api.commandcode.ai/provider/v1` | `deepseek/deepseek-v4-flash` | required |
| ClinePass (Cline) | `https://api.cline.bot/api/v1` | `cline-pass/deepseek-v4.1-flash` | required |
| Z.ai GLM Coding Plan | `https://api.z.ai/api/coding/paas/v4` | enter a GLM model id | required |
| Moonshot (Kimi) | `https://api.moonshot.ai/v1` | choose with *Load models* | required |
| Groq | `https://api.groq.com/openai/v1` | choose with *Load models* | required |
| Cerebras | `https://api.cerebras.ai/v1` | choose with *Load models* | required |
| Google Gemini | `https://generativelanguage.googleapis.com/v1beta/openai` | choose with *Load models* | required |
| Mistral | `https://api.mistral.ai/v1` | choose with *Load models* | required |
| Ollama | `http://localhost:11434/v1` | choose with *Load models* | none |
| LM Studio | `http://localhost:1234/v1` | choose with *Load models* | none |
| Unsloth Studio | `http://localhost:8888/v1` | choose with *Load models* | `sk-unsloth-…` |
| Custom | your URL | your model | optional |

## Fallback model

If the main model returns an error (rate limit, outage, unknown model, policy
rejection) or output that isn't the expected JSON, Penwright sends the same request to
the fallback model. After a failure the main model is skipped for 5 minutes, so a model
that is down doesn't add a failed round trip to every check. The panel header shows
which model answered.

If a check still ends in a rate limit (`429`) because there is no fallback model, or
the fallback is rate limited too, Penwright opens the options page with a notice
saying what to change. It does this at most once every 10 minutes.

## OpenRouter

Get a key at <https://openrouter.ai/keys>.

`openrouter/free` routes each request to whichever free model is available. Free models
are rate limited (roughly 20 requests per minute, and a daily cap that is higher once
your account has credits), so the default fallback is `deepseek/deepseek-v4.1-flash`:
fast, good at minimal edits, and cheap (about $0.05 per million input tokens and $0.20
per million output tokens at the time of writing). A typical check is a few hundred
tokens.

**Zero data retention.** Free models are served by providers that may log prompts. If
your OpenRouter [privacy settings](https://openrouter.ai/settings/privacy) require zero
data retention, OpenRouter refuses every free model with a `ZDR violation` error and the
fallback answers every request. To use free models, allow those providers in the privacy
settings. To never try free models, set the main model to the paid one and clear the
fallback.

Any OpenRouter model id works, e.g. `anthropic/claude-haiku-5.5`, `openai/gpt-6-luna`,
`google/gemma-4-31b-it:free`.

## OpenAI

Get a key at <https://platform.openai.com/api-keys>. Penwright requests JSON mode and
leaves the temperature at the model default (current OpenAI models reject other values).

## DeepSeek

Get a key at <https://platform.deepseek.com/api_keys>. `deepseek-flash` is the current
fast model; `deepseek-v4-pro` is the larger one.

## Kilo Gateway (Kilo Code)

The default provider. The gateway behind Kilo Code. Its default model `kilo-auto/free` routes each request to a free
model and works without a key (about 200 requests per hour per IP). For paid models and
higher limits, sign in at <https://app.kilo.ai>, open **Your Profile** on your personal
account, and copy the API key at the bottom of the page. Model ids follow OpenRouter's
`vendor/model` form; *Load models* lists them.

## Command Code

Uses the Command Code Provider API. API access needs a plan that includes it (the free
Go plan does not). Create a key at <https://commandcode.ai/settings/keys>. *Load models*
shows the live list, including free `:free` models that are rate limited per day.

## ClinePass (Cline)

ClinePass is Cline's subscription for open-weight coding models. Create a key under
**Settings → API Keys** at <https://app.cline.bot>. Model ids start with `cline-pass/`,
for example `cline-pass/glm-5.3-flash` or `cline-pass/qwen3.7-max`. Penwright sends the
`X-Response-Format: openai` header that ClinePass needs to return the standard OpenAI
reply shape. Type the model id: *Load models* lists Cline's pay-as-you-go catalog, which
has no `cline-pass/` ids, and those models use Cline credits instead of the pass.

## Z.ai GLM Coding Plan

Uses the Coding Plan endpoint, so requests count against your plan quota. Coding Plan
keys work only with this endpoint: the standard `https://api.z.ai/api/paas/v4` bills
normal API usage instead. Enter a GLM model id from Z.ai's docs.

## Moonshot (Kimi), Groq, Cerebras, Google Gemini, Mistral

Paste the provider's API key (the options page links to its key page), press *Load
models*, and pick a model. Small, fast models are enough for corrections. Gemini uses
Google's OpenAI-compatible endpoint.

## Ollama

```sh
ollama serve
ollama pull qwen3:4b      # or any instruction-tuned model
```

Then choose **Ollama**, press **Load models**, and pick one.

Ollama refuses requests from browser extensions unless `OLLAMA_ORIGINS` is set. You
don't need to set it: Penwright removes the `Origin` header from its own requests to
`localhost`, `127.0.0.1`, and `[::1]` with a `declarativeNetRequest` session rule that
matches only requests the extension itself starts. Web pages' requests to local servers
keep their `Origin`.

If Ollama runs on another machine, use **Custom** with that host's URL and start Ollama
with `OLLAMA_ORIGINS=chrome-extension://*`.

## LM Studio

Start the local server (Developer tab → Start server), load a model, then choose **LM
Studio** and press **Load models**. JSON mode isn't requested from local servers (LM
Studio rejects `json_object`); Penwright parses JSON out of the reply instead.

## Unsloth Studio

Start `unsloth studio` (default port 8888). Create an API key under your avatar →
Settings → API; it starts with `sk-unsloth-`. Only the model currently loaded in
Studio is served.

## Custom endpoint

Anything that implements OpenAI's `/chat/completions`: vLLM, llama.cpp `llama-server`,
LiteLLM, LocalAI, Together, Fireworks, OpenCode Zen, a corporate gateway… Enter the
base URL up to and including `/v1`.

## Choosing a model

Corrections need a model that follows instructions and returns JSON reliably. Small
local models (under ~4B parameters) tend to rephrase too much or break the JSON; the
fallback catches the second problem but not the first. Rewrites benefit more from larger
models than corrections do.

To compare models on OpenRouter, run `npm run bench -- model-a model-b` (see
[development](development.md)).
