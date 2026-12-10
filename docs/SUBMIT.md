# Submitting Cerberus Katz to Claude, ChatGPT and Antigravity

Nobody can guarantee approval. This package is built to pass each store's published checklist and to avoid the behaviours their policies reject.

## 0. Build and check
```
npm run build:marketplace
npm run validate:marketplace
```
Output: `dist/marketplace/` (Claude + Antigravity) and `dist/chatgpt-plugin.zip` (ChatGPT). The `marketplace` profile loads only 24 read-only tools. Tools for redteam, AI-detector evasion, multi-model API keys, local learning/cloud sync and file export are **not** in the package.

Publish the slim tree as the root of the `marketplace` branch (the CI workflow does this, or push `dist/marketplace` contents manually).

## 1. Claude
1. Open claude.ai/directory/manage, choose **Plugin bundle**.
2. Repository `Love-or-tire/cerberus`, branch `marketplace`, no sub-path.
3. Fill in listing fields; privacy, terms and support URLs come from `plugin.json`.

## 2. ChatGPT
1. Deploy `mcp-http.js` on an HTTPS host with `KATZ_PROFILE=marketplace`, `KATZ_TRUST_PROXY=1`, `OPENAI_APPS_CHALLENGE=<token from the dashboard>`.
2. Edit `marketplace/config.json`: set `publicMcpUrl` to `https://YOUR-HOST/mcp`; set `demo_recording_url` in `scripts/build-marketplace.mjs` (or the built manifest). Rebuild.
3. Verify your developer identity in the OpenAI dashboard, upload `dist/chatgpt-plugin.zip`, complete domain verification, provide a demo video.
4. Test cases are in `marketplace/chatgpt.test-cases.json`.

## 3. Antigravity
1. `agy plugin validate --strict dist/marketplace` (needs the Antigravity CLI).
2. Submit the repository/branch with the form linked from antigravity.google/docs/marketplace.

## Things only you can do
Identity verification, the hosted HTTPS server, the demo recording, and the store forms. If a store rejects the name "Cerberus Katz" as taken, change `name`/`displayName` in `marketplace/config.json` and rebuild.
