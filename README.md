# Evo Phonetics

Indonesian phonetic respelling, fully processed on-device. English (US CMU), Mandarin (Pinyin), Cantonese (Jyutping). No API key, account, LLM, or server processing. The PWA caches all dictionaries on the initial online visit. Offline voices depend on installed system voices.

## Run

`npm run dev` then open http://localhost:8080. `npm test` verifies dictionary integrity and conversion behavior. Deployment: Cloudflare Pages direct upload (`public/` as output, no build command), or `npx wrangler pages deploy public --project-name evo-phonetics --branch main`.

## Limitations

Respelling is an Indonesian-oriented approximation rather than IPA. Chinese characters can be polyphonic; the engine applies common phrase overrides and otherwise uses one dictionary reading. English names and unknown tokens use an approximate fallback and are flagged. Mandarin tone sandhi only covers basic neighboring third tones and 一/不. Cantonese needs explicit language selection. No lyric or song database is included.

## Data licenses

See public/credits.html and public/licenses. CMU dictionary, pinyin-data and Rime Cantonese data have been compacted for client delivery. Attribution retained. Application source separate from third-party dictionary licenses.
