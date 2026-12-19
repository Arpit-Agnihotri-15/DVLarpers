# Architecture

Next.js App Router hosts a bilingual client, two Node routes and static model assets. Assistant coordinates file selection, processing selection, speech, cancellation and the current result. Review edits in the browser. Pocket tools reads text, barcodes and color locally. Voice keeps up to 12 turns per conversation. Local intents include arithmetic, units, time, scan follow-ups and app instructions. A user-confirmed Wikipedia request can return a linked article excerpt. SOS operates without any dispatch endpoint.

## Processing

1. Camera and gallery controls decode a still, normalize orientation through the browser, resize and draw to a fresh canvas. The user can rotate and crop. Preview URLs are revoked on replacement or dismissal. No photo is uploaded during selection.
2. On device is the default. The browser downloads library files and model weights from the app origin. ONNX Runtime Web runs YOLOX Nano at 416 pixels in a dedicated worker. Still photos use a second mirrored pass. A weak or empty result falls back to YOLOX-S at 640 pixels. Uniform images skip inference. Detailed mode selects the larger worker directly. The capture loop transfers a single image buffer, awaits completion and samples the newest frame. Idle vision workers terminate after 90 seconds. Tesseract.js reuses an idle worker for up to 60 seconds. No silent escalation to server processing. A slow or unsupported phone can explicitly choose Sanjaya server.
3. Server mode normalizes decoded pixels with Sharp. YOLOX operates on 640-square padded BGR tensors. Decode three feature levels, suppress overlapping proposals, and match labels and positions against a horizontally mirrored pass. Reject unmatched detections and weak pairs. The UI displays model scores, which are not calibrated probabilities. The map represents approximate 2D box centers, not distances. A table overlap rule cannot establish physical contact.
4. OCR detects uniform screenshot margins and contrasting text, crops with padding, adjusts scale, and supports dark backgrounds. Tesseract uses English and Hindi language packs. The recognizer can retry alternate segmentation modes. Low-confidence words become [unclear]. A disagreement can mark the result uncertain. Even high-scoring OCR can misread a number.
5. Live uses the browser detector on successive frames. The assistant interrupts the camera on navigation, page hiding and SOS. External image providers are disabled.
6. Local component state retains one result for questions. No image history is synchronized. Supabase Auth stores credentials and optional language, rate and automatic speech preferences. The username maps to an internal non-deliverable identifier. Email and OAuth are separate configuration-gated flows. The signup Edge Function template is under supabase/.

## Lifecycle

Cancellation prevents stale callbacks, including speech over SOS. Active inference may finish after cancellation. Location is requested only after confirmation. Closing the dialog clears coordinates. The PWA requires HTTPS and model downloads. There is no native APK or guaranteed offline cache.
