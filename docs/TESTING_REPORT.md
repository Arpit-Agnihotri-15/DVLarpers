# Web release checks

Run npm ci, npm run lint, npm run build and npm test. Playwright runs Chrome with one worker. Use a secure context or localhost.

- Pass one completed 12 of 12 tests, including the local camera, on a production build. Mobile screenshot inspection found a hover contrast issue on the live button. Added explicit foreground and background styles.
- Pass two completed 13 of 13 tests on the updated build including the setup and saved-text journey. See tests/assistant.spec.ts for changed-scene, dark and light tiny screenshots, compact receipts, invalid input, context, OCR, crop, QR, speech failures, accessibility and simulated SOS checks.
- Separate people-only check passed. To reproduce, place a permitted image containing people at tmp/people.jpg and run the live test with PEOPLE=1. Tested with the [Ultralytics sample](https://github.com/ultralytics/ultralytics/blob/main/ultralytics/assets/bus.jpg) as a static fixture. It is excluded from the repository.
- The live tests replace the camera with a canvas stream and intercept speech synthesis. Real browser inference must produce a visible box and a matching spoken description. A six-second steady interval checks duplicate speech. Tests also check for unexpected POST requests, track shutdown on SOS and denied permission.
- These are smoke checks on specific examples. No measured population accuracy, physical-camera latency, audible pronunciation or device-specific accessibility claim follows. Provider-dependent account operations need their own staging acceptance run. See KNOWN_LIMITATIONS.md.
- Final targeted run passed all three setup and live tests, including late permission, manual stop and hidden-page release.
- Production smoke on d7b249a passed 3/3 against the public URL including People only, the setup and reading journey, denied permission, manual stop, page hide and SOS. A follow-up CSS adjustment removes a transient low-contrast frame when the pointer enters the live button.
