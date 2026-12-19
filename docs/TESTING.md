# Release checks · 19 December 2026

Local environment: Windows, Node 25.6.1, npm 11.19.1, Chrome through Playwright. No Gemini key or Supabase configuration.

| Check | Observed result |
| --- | --- |
| npm ci | Passed. Verified cached detector files and copied language packs. |
| npm run lint | Passed strict TypeScript checks. |
| npm run build | Passed optimized Next.js build with Webpack. |
| npm test | Seven tests passed against production mode. |
| Public HTTPS | Unauthenticated home, scene and OCR requests all returned 200. Chrome loaded both sample results on a mobile-sized viewport. |
| Scene | Found chair, dining table and bottle. Mirroring moved the bottle answer from right to left. Blank input returned uncertainty. |
| OCR | MANGO JUICE and 250 ml on separate lines. Blank returned empty. Unclear UI used a test response. |
| Input and recovery | Corrupt files, mismatched MIME, oversized file and unknown mode rejected. Aborted network request retried. SOS interrupted analysis. |
| Speech and language | Real Chrome English playback events observed. Leaving the scene interrupted playback. Label playback ended normally. Automated speech spies verified repeat, stop and Hindi language choice. Missing Hindi voice and missing API fallbacks tested. |
| SOS | Mock browser permission outcomes covered grant, denial, timeout, retry, pending cancellation, preview clearing, duplicate prevention and no test coordinates in observed request bodies or URLs. |
| Accessibility | Keyboard focus, Escape and restoration passed. Axe reported zero violations on capture and SOS screens tested. Layout widths 320, 390, 640 and 1280 plus 200% CSS zoom checked for horizontal overflow. |
| Recording | Decoded MP4, inspected sampled frames and checked narration timings. |

No physical phone, real camera shutter, real GPS, microphone transcription, Hindi voice output, TalkBack, VoiceOver, native browser zoom, installed PWA or APK was validated. File controls were exercised by injecting test files. No live Google OAuth, password recovery, or Gemini request was made. The prototype has no guarantee of recognition, navigation safety, or emergency delivery.
