# Release checks · 19 December 2026

Windows, Chrome, Playwright, Node 25.6.1 and npm 11.19.1. These are targeted regression checks, not a representative accuracy benchmark.

| Case | Observed |
| --- | --- |
| Install, type check and optimized build | npm ci, npm run lint and npm run build succeeded |
| Original scene | v1 missed a cup. YOLOX-S returned chair, cup, bottle and dining table. A mirrored image reversed the bottle position |
| Independent scene | The [YOLOX example](https://github.com/Megvii-BaseDetection/YOLOX/blob/main/assets/dog.jpg) returned a dog and a bicycle. The detector did not return the background vehicle |
| Tiny synthetic screenshot regressions | A 9px dark word on white was empty in the previous pipeline. A light 10px word on dark was read as helo. Both read hello on the new production site. The actual user screenshot was not provided |
| Compact receipt | Invoice 0248, Tea bags 25g and Total 145.50. The space before g was dropped. The test normalizes whitespace |
| OCR label | MANGO JUICE and 250 ml on separate lines. Blank image returned no text. Unclear UI used a fixture |
| Public cloud path | Signed-in production API returned provider Gemini for the sample label and for a scene with a chair, table, bottle and mug after the schema update. First attempts fell back to YOLOX |
| Account | Real production registration, saving preferences, logout, login and session reload passed. Both production session cookies were Secure and HttpOnly |
| Input and recovery | File type, size, invalid mode, malformed data, request failure and retry, consent, interruption, and server origin and authentication checks |
| Speech | English playback events observed. Automated speech spies checked repeat, stop and Hindi language selection. Missing Hindi voice and unavailable API paths tested |
| SOS | Simulated permission grant, denial, timeout, retry and pending cancellation. Checked preview cleanup and no test coordinates in observed request URLs or bodies |
| Accessibility | Keyboard and dialog focus, Escape and focus restoration. Axe checks on capture and SOS. Widths 320, 390, 640 and 1280, plus CSS zoom at 200% |
| Local tools | Color estimate on red, magnifier operation and QR decoding without navigation. Screenshot tests watch for upload requests |

Unverified on real hardware: physical camera capture, GPS, TalkBack, VoiceOver, Hindi audio, microphone dictation, installed PWA and native browser zoom. No APK. More testing is needed for handwriting, closely spaced characters, low light, unfamiliar objects and devices with limited memory.
The eleven test cases passed across the main run and a targeted rerun after correcting the crop test to inspect multipart FormData before transmission. The crop test measured 450 × 255 pixels from a 900 × 510 source with no EXIF data. The narrated MP4 was decoded and sampled visually.
