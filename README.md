# Sanjaya · AI visual assistance and emergency support

**Code Variant CV-P03-035** · [Open the app](https://sanjaya-dvlarpers.vercel.app) · [Download the narrated demo](https://raw.githubusercontent.com/Arpit-Agnihotri-15/DVLarpers/main/docs/Sanjaya-demo.mp4) · [Test report](docs/TESTING.md)

<img src="docs/phone.png" width="180" alt="Scan to open the Sanjaya HTTPS demo on a phone">

Sanjaya answers questions about a single photograph in English or Hindi. It can read printed text aloud in its original language. The SOS simulation lets you practice asking a fictional contact for help without sending a message.

**For controlled indoor demonstrations only.** Recognition can be wrong. Never rely on it for navigation, detecting hazards, or emergency response. No real contact or emergency service receives anything.

## Try it in a minute

1. Open the [HTTPS demo](https://sanjaya-dvlarpers.vercel.app) and choose **Get started**. Guest access is the default. Use the language switch at any time.
2. Choose **Describe surroundings → Try sample → Analyze photo**. Listen to the description or select Play again. The sample is an original AI-generated indoor illustration rendered as a photo. The detector runs on every request.
3. Choose **Ask Sanjaya → Where is the bottle?** Context Lens uses the detected boxes from that photo. It cannot see changes after the shot.
4. From Home choose **Read text → Try sample → Analyze photo**. Check the two lines against the [label](public/label.png).
5. Try **Demo SOS**. Cancel is focused first. Confirm only if you want a local location preview. You can decline and explicitly choose to simulate without location.

## Run locally

Use a recent Node.js installation (22.12+ or 24 LTS recommended), npm and Chrome. Local validation used Node 25.6.1 and npm 11.19.1. A first install needs internet access to npm and storage.googleapis.com for the pinned COCO-SSD model. No API key, database, phone number or account is required.

    git clone https://github.com/Arpit-Agnihotri-15/DVLarpers.git
    cd DVLarpers
    npm ci
    npm run dev

Open http://localhost:3000. If model setup was interrupted, rerun `node scripts/models.mjs`. It verifies the weights by SHA-256 and copies the English and Hindi OCR language files. The server can then analyze images without a third-party inference API. The browser still needs a connection to that server.

## Validation and release

    npm run lint
    npm run build
    npm test
    npm run start

Lint runs strict TypeScript checks. The tests launch the production server on port 3180 or reuse one already there. Use Chrome, or install Chromium via `npx playwright install chromium` and set TEST_BROWSER=chromium. Run the deterministic tests without a Gemini key. On mobile, open the HTTPS deployment and use the browser’s Install or Add to Home Screen action if offered. A manifest and icons are included. No offline guarantee or native APK.

## Configuration

Copy .env.example to .env.local only for optional integrations. Restart the server after changes. The public demo uses COCO-SSD and Tesseract on the Next.js server.

| Variable | Use |
| --- | --- |
| GEMINI_API_KEY | Server-only. Enables sending normalized photos to Gemini with disclosure before analysis. If the call fails, the server tries local inference. |
| GEMINI_MODEL | Image-capable model ID. Default gemini-2.5-flash. Check availability for your account. |
| NEXT_PUBLIC_SUPABASE_URL | Optional Supabase project URL |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Public client key only. Never use a service role key. |

For Supabase, set both public variables at build time, enable email and optionally Google in the provider console, configure the Google callback shown there and allow the origin URLs for local and deployed redirects. Account actions appear in Settings. Password recovery links return to the app. Analysis and SOS work independently of sign-in.

For Vercel import the repository as a Next.js project, leave the root at the repository root and allow npm lifecycle scripts. Build with npm run build. Set any optional environment variables in project settings, then redeploy. Verify both sample requests in [API.md](docs/API.md). Keep the node runtime and bundled model files.

## Engineering notes

[Architecture](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Privacy and limitations](docs/SECURITY.md) · [Accessibility](docs/ACCESSIBILITY.md) · [Presentation script](docs/DEMO.md) · [Original build plan](BUILD_PLAN.md)

Built with Next.js, React, TypeScript, Lucide, Sharp, Zod, TensorFlow.js / COCO-SSD Lite MobileNet V2, Tesseract.js and optional Supabase Auth. The original logo, landscape, sample scene and generated label are included. Model files are fetched from the TensorFlow.js model host and Tesseract language packages at installation.
