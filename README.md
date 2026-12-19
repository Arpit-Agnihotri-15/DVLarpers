# Sanjaya · Visual assistance in English and Hindi

**Code Variant CV-P03-035** · [Launch Sanjaya](https://sanjaya-dvlarpers.vercel.app) · [Watch the walkthrough](https://raw.githubusercontent.com/Arpit-Agnihotri-15/DVLarpers/main/docs/Sanjaya-demo.mp4) · [Release tests](docs/TESTING.md)

<img src="docs/phone.png" width="172" alt="Scan to open the HTTPS app on a phone">

## Start live detection

Choose **Live detection** then **Start camera**. Hold the phone still indoors. Choose **People only** for a shorter report. Frames stay in this browser. Sanjaya reports up to four groups by image position after two overlapping detections, prioritizing people. It never tries to recognize a face or identity. Choose **Speech off** to mute updates or **Repeat detection** to hear the latest result. Stop the camera before moving. The frame rate depends on the device.

Open **Menu → Personal setup** for the seven-step survey. **Discover** groups tools by purpose. **Activity** holds up to 30 explicitly saved text entries in this tab by default. Browser storage is readable on shared devices. Clear saved entries before leaving. **Settings** offers text size, contrast, motion, camera, reader mode, shortcuts, speech and storage controls.

## Start with a photo

- **Describe surroundings** identifies objects, gives relative positions and displays a numbered photo map. Context Lens answers supported questions such as “Where is the bottle?” or “What is on the table?” The previous image is never a live view.
- **Read text** uses English and Hindi OCR, including small screenshots and dark-background text. Crop or rotate before scanning. Play, repeat, copy, or ask for the lines with numbers.
- **Pocket tools** provides magnification, high contrast, approximate center color and local QR/barcode decoding. Links stay as plain text.
- **Account** creates a username and password. Save language, speech speed and automatic playback. Use a password manager. There is no email recovery. All private tools work as a guest.
- **Demo SOS** practices asking for help with a fictional contact and optional local location preview. No one is contacted.

For controlled indoor use. Detection and OCR can be wrong. Never rely on this for navigation, safety decisions, medication instructions or emergency response.

## Choose where analysis runs

| Choice | Contents sent | Engine |
| --- | --- | --- |
| On device, default | Model downloads only. No image upload | YOLOX-S, Tesseract.js |
| Sanjaya server | Normalized image to this server after Analyze photo | Same engines on Node |

The first on-device scene run downloads about 36 MB of model weights plus runtime files. The detector covers 80 common categories. It compares the original and mirrored image and suppresses weak or conflicting matches. Device voices and microphone input can use browser services. Disable speech for sensitive text. No account scan history is saved.

## Development

Use current Node.js (tested locally with 25.6.1), npm and Chrome. Initial installation requires access to GitHub and the npm registry.

    git clone https://github.com/Arpit-Agnihotri-15/DVLarpers.git
    cd DVLarpers
    npm ci
    npm run dev

Open http://localhost:3000. The install script verifies YOLOX-S weights by checksum and stages OCR and WASM files. If interrupted, run `node scripts/models.mjs`. Local recognition requires no secrets.

    npm run lint
    npm run build
    npm test
    npm run start

Lint runs strict TypeScript checks. Playwright starts or reuses a production server on port 3180. Use Chrome, or install Chromium and set TEST_BROWSER=chromium. On phones open the HTTPS app and choose Install or Add to Home Screen if available. No native APK or offline guarantee.

## Deployment and integrations

Import the GitHub repository in Vercel with the Next.js preset and allow npm lifecycle scripts. Use the Node runtime, default project root and npm run build. Redeploy after changes. Verify both [API samples](docs/API.md). For local configuration copy .env.example to .env.local. Never commit secrets.

| Variable | Use |
| --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | Supabase project URL |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Supabase publishable client key |
| SUPABASE_FUNCTION_JWT | Server-side legacy anon JWT for the registration Edge Function, never a service-role key |
| SANJAYA_REGISTRATION_KEY | Server-only random registration secret |

To deploy your own account backend, create a dedicated Supabase project with email/password auth. Use a random registration secret of at least 32 bytes. Replace __SERVER_TOKEN_DIGEST__ in [the function template](supabase/register.ts.template) with its lowercase SHA-256 hex digest, then deploy the file as index.ts under register-sanjaya with JWT verification enabled. The Edge runtime supplies its own admin key. The username uses a non-deliverable internal identifier. Username registration never sends mail and never verifies ownership of a real address. No application tables are needed.

### Optional account providers

Username accounts work independently of the following flags. Only enable a provider after configuring and testing its real credentials in an isolated environment. Add the exact HTTPS app URL ending in /api/account to Supabase Auth redirect URLs. Use the same browser for the PKCE callback.

- Email verification and password recovery require working SMTP and confirmation enabled in Supabase. Set NEXT_PUBLIC_EMAIL_AUTH=true after verifying delivery.
- For Google OAuth, configure the Google client ID and secret in Supabase Auth and register Supabase’s displayed callback in Google. Set NEXT_PUBLIC_GOOGLE_AUTH=true after testing. Public flags require a new build.
- Permanent self-deletion requires SUPABASE_SERVICE_ROLE_KEY on the server only. Leave it absent unless approved and protected. The endpoint resolves the current authenticated user and requires DELETE confirmation. Local text on other devices must be cleared there.

[Testing report](docs/TESTING_REPORT.md) · [Known limitations](docs/KNOWN_LIMITATIONS.md) · [Accessibility audit](docs/ACCESSIBILITY_AUDIT.md) · [Journeys](docs/USER_JOURNEY_AUDIT.md) · [Android plan](docs/APK_PLAN.md)

[Architecture](docs/ARCHITECTURE.md) · [Security](docs/SECURITY.md) · [Accessibility](docs/ACCESSIBILITY.md) · [Market comparison](docs/COMPARISON.md) · [Walkthrough](docs/DEMO.md) · [Original v1 plan](BUILD_PLAN.md)

Built with Next.js, TypeScript, [YOLOX](https://github.com/Megvii-BaseDetection/YOLOX), ONNX Runtime Web, Tesseract.js, ZXing, Supabase Auth, Lucide and Sharp. The indoor test scene and camera illustration are generated assets. Recognition runs anew for every image.
