# Eight-phase release checklist

Use a controlled indoor scene. Never rely on a detection to decide whether it is safe to move. SOS is a simulation.

| Phase | Available in this build | Outstanding validation or work |
| --- | --- | --- |
| 1. Vision | Fast and detailed live modes, frame timing, low-light adjustment, box matching and small-angle OCR correction | Measure accuracy and latency on independent labeled scenes and low-end phones. No retraining claim. |
| 2. Assistant | English and Hindi controls, page lookup, spatial comparisons, line extraction and two-photo count comparisons | Broader language evaluation, open-ended reasoning and chart interpretation |
| 3. Accessibility | Spoken setup, guided framing, optional steady capture and vibration where supported | TalkBack, VoiceOver and sessions with blind and low-vision users |
| 4. Accounts | Profile download, global sign-out and optional per-note passphrase protection | Verify provider email, OAuth, recovery, deletion and session revocation with test accounts |
| 5. Interface | Hash shortcuts, browser history, separate reader, camera and note controls | Cross-device layout review and further component separation |
| 6. Daily tools | Local PDF and image reading, text search, persistent local section markers, export, tags and bookmarked notes | Personal object training and persistent cross-device reading position |
| 7. Delivery | Browser checks on GitHub, opt-in offline shell and Android build workflow | Storage eviction and upgrade tests, production monitoring and outage drills |
| 8. Android | Signed [native app](APK_PLAN.md), offline camera inference, OCR, codes and speech, signed bundle | Physical device testing, signed upgrade checks and store review |

## Reproduce the checks

Run `npm ci`, `npx playwright install chromium`, `npm run lint`, `npm run build` and `npm test` with TEST_BROWSER set to chromium. The lint script runs TypeScript. Browser checks include synthetic camera inputs. Passing them does not establish real-world recognition accuracy.
