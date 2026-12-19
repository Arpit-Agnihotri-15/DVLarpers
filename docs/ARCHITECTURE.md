# Architecture

The App Router renders a language-aware client application. The server page passes only the Gemini-enabled flag to the interface. Assistant owns the selected image, latest result, screen transitions and speech cancellation. Voice maps a bounded set of English and Hindi intents to Lens functions. SOS uses a native dialog and a request generation number to invalidate late geolocation callbacks.

## Image path

1. A file input accepts camera capture or a gallery image. Browser canvas scales personal photos to 1800 pixels on the longest edge, removes metadata, and re-encodes as JPEG. The app creates a temporary object URL for preview.
2. Analyze photo submits a multipart request. A generation number prevents an interrupted result from speaking over SOS. AbortController cancels the browser request. In-flight CPU work can finish on the server.
3. The Node route caps input, checks bytes and mode, normalizes the image and enforces an instance-wide concurrency limit. A Zod-validated service selects Gemini when configured, otherwise COCO-SSD or Tesseract. Response provider names reveal which engine ran.
4. COCO-SSD loads verified weights once per warm process using the WASM backend. Up to five detections over the score threshold are described from normalized box centers. Scores are model outputs, not calibrated probabilities. The table heuristic compares box overlap and vertical proximity. A single view cannot establish physical contact or depth.
5. The OCR worker loads English and Hindi together and is terminated after each request. Low-scoring words below 45 become [unclear]. OCR can still misread digits or spacing. No automatic translation.
6. Context Lens uses only the latest structured result. The current tab holds the text and positions until replaced, cleared or reloaded. Photos are released after analysis. A future multi-image version would need explicit retention consent and visible timestamps.

## Extensions

Optional Supabase Auth is isolated in Account. Only language, first-visit state and speech preference use application local storage. The fictional alias is session-only. A future account-backed settings service could expose owner-scoped preferences and separately consented fictional contacts with row-level access policies. No alert history or location database is created.

The repository has no Android SDK dependency. The app depends on server routes. A static Capacitor export would require a separate HTTPS backend and testing of file capture, microphone and location permissions in WebView. The current release uses the web manifest.
