# API

## POST /api/analyze

Send multipart data with image (JPEG, WebP or PNG, up to 4,000,000 bytes, single frame, maximum 25 megapixels) and mode (scene or text). Local browser mode does not use this endpoint. Server mode does not require an account. External cloud requests are disabled.

All results include mode, provider and unclear. Scene adds speech, hi, objects, and items with name, hindi, normalized x/y centers, width, height and optional model score. Text adds original text. Display the provider and uncertainty.

400 malformed, 401 missing cloud authorization, 403 origin, 413 size, 415 unsupported, 429 busy, 503 unavailable, 504 timeout. No-store responses. Try the public samples on localhost.

    curl -F image=@public/scene.jpg -F mode=scene http://localhost:3000/api/analyze
    curl -F image=@public/label.png -F mode=text http://localhost:3000/api/analyze

## POST /api/account

Same-origin JSON only. Actions are register and login with username and password, session for renewal, preferences with lang, auto and rate plus optional validated options inside the preferences object, and logout. Responses return profile or null. Tokens stay in HttpOnly cookies. No image, contact alias, OCR result or location is accepted as preference metadata.

Additional actions include rename and password. Email registration, recover, google and delete depend on deployment settings. GET /api/account handles the short-lived PKCE code exchange. See README for flags.

## POST /api/intent

Send JSON up to 2,048 bytes with three required fields and an optional `availableControls` array of known action names. The response contains one allowlisted tool, such as `{"tool":"describe"}`. The server performs no app action. The client checks the tool again before dispatch.

```json
{"transcript":"Kya mere saamne kuch hai?","currentPage":"home","lang":"hi"}
```

- `transcript` contains 1–240 characters. The page must be a known destination. Language is `en` or `hi`.
- The client and route match supported commands with the bundled model first. The optional online provider is disabled by default, even when a key exists. With the server flag `SANJAYA_ENABLE_CLOUD_INTENT` explicitly enabled, unmatched voice commands require session opt-in. The client sends `x-intent-consent: cloudflare` or `x-intent-consent: anthropic` matching the server selection. Cloudflare Workers AI runs Llama 3.1 8B Instruct in JSON mode. The server validates the single action against its allowlist. For contextual actions, it also intersects the supplied list with controls allowed on the current page. The client announces each online suggestion and waits for separate confirmation. On confirmation it rechecks that the target is visible and enabled. Changing page or ending the voice session discards the suggestion. For example, a tool named `control:analyze` is valid only when the photo analysis control is available on a reading or scene screen. No audio, image, account information or chat history is included.
- Unknown commands, missing provider configuration, invalid model output and provider timeouts return `clarify`. The client supplies localized wording. SOS confirmations stay in the open dialog and never use this route.
- Cross-site requests, unsupported media types and invalid payloads are rejected. Provider calls have a five-second timeout and per-instance limits of three concurrent calls and 40 requests per minute. Apply deployment-wide limits separately.

After a production build, run `SANJAYA_TEST_CLOUDFLARE=true npx playwright test tests/commands.spec.ts` on a free test port. The test server uses dummy credentials. The consent test intercepts the intent request and the route test mocks the provider response. Neither test measures real speech accuracy or model quality.
