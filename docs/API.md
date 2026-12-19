# API

## POST /api/analyze

Send multipart data with image (JPEG, WebP or PNG, up to 4,000,000 bytes, single frame, maximum 25 megapixels) and mode (scene or text). Local browser mode does not use this endpoint. Server mode does not require an account. Gemini additionally requires the x-cloud-consent header set to gemini, an authenticated session cookie and a configured server key.

All results include mode, provider and unclear. Scene adds speech, hi, objects, and items with name, hindi, normalized x/y centers, width, height and optional model score. Text adds original text. A failed cloud request can return a successful server fallback with a reason code. Display the provider and uncertainty.

400 malformed, 401 missing cloud authorization, 403 origin, 413 size, 415 unsupported, 429 busy, 503 unavailable, 504 timeout. No-store responses. Try the public samples on localhost.

    curl -F image=@public/scene.jpg -F mode=scene http://localhost:3000/api/analyze
    curl -F image=@public/label.png -F mode=text http://localhost:3000/api/analyze

## POST /api/account

Same-origin JSON only. Actions are register and login with username and password, session for renewal, preferences with lang, auto and rate inside the preferences object, and logout. Responses return profile or null. Tokens stay in HttpOnly cookies. No image, contact alias, OCR result or location is accepted as preference metadata.
