# Architecture

Next.js App Router hosts a bilingual client, two Node routes and static model assets. Assistant coordinates file selection, processing selection, speech, cancellation and the current result. Review edits in the browser. Tools reads barcodes and color locally. Voice matches a limited set of English and Hindi intents against Lens data. SOS operates without any dispatch endpoint.

## Processing

1. Camera and gallery controls decode a still, normalize orientation through the browser, resize and draw to a fresh canvas. The user can rotate and crop. Preview URLs are revoked on replacement or dismissal. No photo is uploaded during selection.
2. On device is the default. The browser downloads versioned library files and model weights from the app origin. ONNX Runtime Web runs YOLOX-S in WebAssembly. Tesseract.js uses a same-origin worker. No silent escalation to server processing. A slow or unsupported phone can explicitly choose Sanjaya server.
3. Server mode normalizes decoded pixels with Sharp. YOLOX operates on 640-square padded BGR tensors. Decode three feature levels, suppress overlapping proposals, and match labels and positions against a horizontally mirrored pass. Reject unmatched detections and weak pairs. The UI displays model scores, which are not calibrated probabilities. The map represents approximate 2D box centers, not distances. A table overlap rule cannot establish physical contact.
4. OCR detects uniform screenshot margins and contrasting text, crops with padding, adjusts scale, and supports dark backgrounds. Tesseract uses English and Hindi language packs. The recognizer can retry alternate segmentation modes. Low-confidence words become [unclear]. A disagreement can mark the result uncertain. Even high-scoring OCR can misread a number.
5. Cloud mode requires a valid account and an explicit user choice. An image goes to Google Gemini only on that path. A structured response is validated with Zod. Bounding boxes use integer coordinates from 0 to 1000 and are normalized before display. Provider errors use the server engine and a fallback notice. Check provider on each result.
6. Local component state retains one result for questions. No image history is synchronized. Supabase Auth stores credentials and optional language, rate and automatic speech preferences. The username maps to an internal non-deliverable identifier. No real email address is collected. The signup Edge Function template is under supabase/.

## Lifecycle

Cancellation prevents stale callbacks, including speech over SOS. Active inference may finish after cancellation. Location is requested only after confirmation. Closing the dialog clears coordinates. The PWA requires HTTPS and model downloads. There is no native APK or guaranteed offline cache.
