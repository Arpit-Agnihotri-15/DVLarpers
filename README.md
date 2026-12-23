<p align="center">
  <a href="https://sanjaya-dvlarpers.vercel.app/"><img src="docs/assets/sanjaya.png" width="100%" alt="Sanjaya — Hear what’s in view. English and Hindi."></a>
</p>

<h1 align="center">Sanjaya 3.0 · AI visual assistance</h1>

<p align="center">
  Hear what the camera sees, read a label aloud, and ask questions about a photo.<br>
  Use English or हिन्दी on a phone or computer. Start as a guest.
</p>

<p align="center">
  <a href="https://sanjaya-dvlarpers.vercel.app/"><strong>Open web app on Vercel</strong></a> &nbsp; · &nbsp;
  <a href="https://sanjaya-dvlarpers.vercel.app/demo.html"><strong>Watch demo (1:57)</strong></a> &nbsp; · &nbsp;
  <a href="https://github.com/Arpit-Agnihotri-15/DVLarpers/releases/download/v3.0.0/Sanjaya-3.0.apk"><strong>Download APK</strong></a> &nbsp; · &nbsp;
  <a href="docs/Sanjaya_HOD.pptx"><strong>HOD PowerPoint</strong></a>
</p>

<p align="center">
  <a href="https://sanjaya-dvlarpers.vercel.app/"><img src="docs/assets/app.svg" alt="Open the web demo"></a>
  <a href="#accessibility"><img src="docs/assets/language.svg" alt="Languages · English and Hindi"></a>
  <a href="#how-it-works"><img src="docs/assets/detector.svg" alt="Vision · YOLOX"></a>
  <a href="#how-it-works"><img src="docs/assets/ocr.svg" alt="OCR · Tesseract"></a>
  <a href="#local-development"><img src="docs/assets/framework.svg" alt="Next.js 16"></a>
</p>

## Hackathon submission

**Team DVlarpers**

Archit Shrivastava, Arpit Agnihotri, Neha Gupta, and Sanskriti Pandey

Code Variant National Level Hackathon · CV-P03-035 · AI Visual Assistance & Emergency Support

| Resource | Link |
| --- | --- |
| Web app | [Launch as a guest](https://sanjaya-dvlarpers.vercel.app/) · [Phone QR](docs/phone.png) |
| Narrated walkthrough | [Download MP4](https://github.com/Arpit-Agnihotri-15/DVLarpers/releases/download/v3.0.0/Sanjaya-demo.mp4) · [Captions](https://github.com/Arpit-Agnihotri-15/DVLarpers/releases/download/v3.0.0/Sanjaya-demo.vtt) · [Presenter script](docs/DEMO_SCRIPT.md) |
| Android 8.0 and later | [Signed APK, 108 MB](https://github.com/Arpit-Agnihotri-15/DVLarpers/releases/download/v3.0.0/Sanjaya-3.0.apk) · [Installation guide](docs/APK_PLAN.md) |
| HOD presentation | [Nine slides with speaker notes](docs/Sanjaya_HOD.pptx) covering published Indian research, the working voice demo, proposed reading checks and evaluation plan. |
| Hackathon presentation | [Download five slides with speaker notes](https://github.com/Arpit-Agnihotri-15/DVLarpers/releases/download/v3.0.0/Sanjaya-DVlarpers.pptx) |
| Source and downloads | [Source repository](https://github.com/Arpit-Agnihotri-15/DVLarpers) · [Release files](https://github.com/Arpit-Agnihotri-15/DVLarpers/releases/tag/v3.0.0) · [SHA-256 checksums](https://github.com/Arpit-Agnihotri-15/DVLarpers/releases/download/v3.0.0/SHA256SUMS.txt) |

The video shows the web app using a simulated indoor camera feed and test location permissions. Recognition runs on the sample images. No emergency message leaves the app.

| Start | What to watch for |
| --- | --- |
| 0:10 | Live detection identifies a chair, table, bottle and cup. |
| 0:23 | A still photo produces a spoken description and a position map. |
| 0:37 | Ask Sanjaya answers questions about the bottle and chair. |
| 0:49 | The reader extracts “MANGO JUICE” and “250 ml” and switches languages. |
| 1:04 | Search a two-page PDF and mark the matching section. |
| 1:17 | Scan a QR code, save a label and recognize it again. |
| 1:30 | Confirm simulated SOS with location, deny access, then proceed without location. |

## Android 3.0

Use the [Android guide](docs/APK_PLAN.md) for native offline detection, speech, gallery, English and Hindi OCR, and barcode scanning. The APK and bundle are signed separately from the public source. The web app provides additional tools including PDFs, account controls, Ask Sanjaya and simulated SOS.

[Demo script](docs/DEMO_SCRIPT.md) · [Narrated video](docs/Sanjaya-demo.mp4) · [Measurements](docs/PERFORMANCE.md)

## Web workflows

- **Read text** → select a PDF or up to ten page images. Search a phrase, mark a section, download the text or ask “read page 2”.
- **Describe** → analyze a scene and select **Use for comparison**. Analyze another photo and ask to compare detected counts.
- **Pocket tools** → scan a code, give it a name and scan it again to hear the name. Choose **Remember on this browser** to keep the name after reloading. The browser stores the name and a code fingerprint. Identical codes share the same label.
- **Activity** → tag a note, bookmark it or protect it with a passphrase. Locks cover the saved copy only. The original scan, downloads and spoken output remain accessible. There is no passphrase recovery.
- **Settings** → save an offline backup while online. Open the tools you need before disconnecting. Browser storage limits can evict files.

[Eight-phase release checklist](docs/RELEASE_STATUS.md) · [Android app](docs/APK_PLAN.md)

## Table of contents

- [Hackathon submission](#hackathon-submission)
- [Android 3.0](#android-30)
- [Web workflows](#web-workflows)
- [Why Sanjaya](#why-sanjaya)
- [Quick start](#quick-start)
- [Features](#features)
- [Accessibility](#accessibility)
- [Privacy and safety](#privacy-and-safety)
- [How it works](#how-it-works)
- [Local development](#local-development)
- [Testing and performance](#testing-and-performance)
- [Deployment and accounts](#deployment-and-accounts)
- [Troubleshooting](#troubleshooting)
- [Documentation](#documentation)
- [Contributing](#contributing)

## Why Sanjaya

Finding a bottle on a crowded table and reading the amount printed on it are two different tasks. Sanjaya lets a blind or low-vision user start with a spoken description, ask where the bottle appears, then switch to a close-up of the label.

- **Choose what to hear.** Filter live announcements to people, repeat a result, or leave speech to your screen reader.
- **Check the evidence.** Compare the description with a numbered photo map, or review the exact lines the text reader extracted.
- **Keep control of the camera.** Live frames stay on the device. You can try both sample scans without granting camera access.

<p align="center">
  <a href="docs/assets/home.png"><img src="docs/assets/home.png" width="31%" alt="Home screen with Live detection, Describe surroundings, Read text and Ask Sanjaya"></a>
  <a href="docs/assets/scene.png"><img src="docs/assets/scene.png" width="31%" alt="Scene report showing a chair on the left and a table, bottle and cup on the right"></a>
  <a href="docs/assets/text.png"><img src="docs/assets/text.png" width="31%" alt="Text reader showing MANGO JUICE and 250 ml with speech, save and copy controls"></a>
</p>

<p align="center"><em>Home · Scene description and object map · Label reader</em></p>

## Quick start

<img align="right" src="docs/phone.png" width="118" alt="QR code for the Sanjaya web app linked below">

1. [Open Sanjaya](https://sanjaya-dvlarpers.vercel.app/) and choose **Get started**. No account or API key is required.
2. Choose **Describe surroundings → Try sample → Analyze photo**. Allow time for the first model download.
3. Open **Ask Sanjaya** and ask “Where is the bottle?” The sample places it on the right.
4. Return **Home** and choose **Read text → Try sample → Analyze photo**. Check that the result includes **MANGO JUICE** and **250 ml**.

<br clear="right">

### Try the live camera

Stand or sit still in a familiar indoor space. Choose **Live detection**, select the front or rear camera, then press **Start camera**. Grant camera access and hold the view steady for two readings. Try **People only** or **Repeat detection**. Press **Stop camera** when finished.

> [!IMPORTANT]
> Sanjaya is for controlled indoor practice. It can miss objects and misread text. Left and right describe the camera image. Never rely on it for navigation, hazard detection, medication instructions or emergency response. **Demo SOS sends no message and contacts nobody.**

## Features

| Tool | What you can do |
| --- | --- |
| **Live detection** | Hear changes in the scene and see object boxes. People take priority in announcements. The app does not identify individuals. |
| **Describe surroundings** | Capture, upload or try a sample photo. Review the object map or select **Detailed scan** for small or hard-to-see items. |
| **Read text** | Crop or rotate a page, read it in sections, inspect label details, and replay or copy the text. Verify important numbers against the original. |
| **Pocket tools** | Use one photo to read text, magnify details, increase contrast, estimate the center color or decode a QR code or barcode. Decoded links stay as text. |
| **Ask Sanjaya** | Type or speak a question about the last scan. Without a photo, try “15% of 240” followed by “+ 5”, or “3 kg to g”. Confirm a Wikipedia lookup for public topics. |
| **Activity** | Save up to 30 text entries, rename them, listen again or delete them. Only entries you explicitly save appear here. |
| **Demo SOS** | Rehearse a request for help with a fictional contact. Preview location after confirmation, practice denial, or simulate without location. |

## Accessibility

Open **Menu → Personal setup** for a seven-step walkthrough. You can revisit individual preferences in **Settings**.

- Switch between English and हिन्दी. The reader preserves the original scanned text.
- Adjust text size, contrast, theme, focus indicators, motion and control size.
- Choose speech language, speed, pitch and shorter descriptions. **Screen reader mode** suppresses automatic app speech to reduce overlapping voices.
- Pin frequently used tools to Home. Use **Stop speech** to interrupt a reading without leaving the screen.

See the [accessibility audit](docs/ACCESSIBILITY_AUDIT.md) for keyboard, reflow and screen reader testing notes.

### Talk from any web screen

**Start voice control** is the first keyboard-focusable control inside the workspace on every screen. Activate it once (and grant the browser's microphone permission if prompted), then wait for the high tone and speak one command. A lower tone marks the end; after spoken feedback or analysis, the microphone reopens so you can give the next command without tapping. Say **Help** for commands or **Stop listening** to end the session. The session also stops after a recognition timeout/error, when the page is hidden, or when you change microphone privacy mode. It never starts on its own. Browser microphone support and permission are required.

Say **Keep listening** (सुनते रहो) to retry after quiet turns for up to two minutes of inactivity. **Pause commands** (आदेश रोको) keeps the microphone active but ignores ordinary commands. Say **Resume commands**, **Hey Sanjaya** or **फिर सुनो** on its own, then wait for the tone. **Stop listening** (सुनना बंद करो) turns the microphone off. The browser may process speech while paused. A hidden tab, an error, a silent dialog or repeated immediate disconnects can end the session sooner. No background wake word runs after the session ends.

For one command only, use **Talk** in the bottom bar. The menu and SOS dialog have their own Talk button; during a voice-control session, commands in those dialogs stay scoped to the dialog. When you open **Ask Sanjaya**, the same session lets you ask follow-up questions about your last scan; alternatively use its microphone or type. Browser permission prompts, file picking and account forms still need the device's accessibility tools; voice control is not a substitute for a screen reader.

| What you want | English | हिन्दी |
| --- | --- | --- |
| Open a screen without starting its camera | Open Read text · Open settings | पाठ पढ़ें खोलें · सेटिंग्स खोलें |
| Take one photo and analyze it on this device | Read text · What’s in front of me? | पाठ पढ़ें · मेरे सामने क्या है? |
| Control live detection | Start live · People only · Stop camera | लाइव शुरू करें · केवल लोग · कैमरा रोकें |
| Control speech | Repeat · Slower · Faster · Stop | दोहराओ · धीरे बोलो · तेज बोलो · रुको |
| Save or read a result | Save text · Read in sections · Read section · Next | पाठ सहेजें · भागों में पढ़ें · भाग सुनें · आगे |
| Change language | Hindi · English | हिंदी · अंग्रेज़ी |
| Navigate | Go back · Home · Go home · Home screen · Help | वापस · होम · होम पर जाओ · सहायता |
| Practice an alert | SOS, then Yes or Cancel | एस ओ एस, फिर हाँ या रद्द करें |

For a camera-free voice demo, choose **Start voice control**. Wait for the high tone before each command. Say **Open Read text**, **Try sample**, **Analyze photo**, **Repeat**, **Save text**, **Go home**, then **Stop listening**. The sample reads “MANGO JUICE” and “250 ml”. If the microphone times out, start voice control again. If the speech service is unavailable, use the matching buttons or type **Go home** in Ask Sanjaya.

Hold the camera steady for about two seconds after permission is granted. Say **Open Read text** or **Open Describe surroundings** to use the gallery, **Try sample** and **Analyze photo**, or **Guided camera** and **Capture now**. Server analysis still requires choosing the server mode. Voice commands cannot grant browser permissions, submit account forms or delete notes.

**Yes** previews Demo SOS without location. Only a separate **With location** confirmation in the dialog requests it. Nothing is dispatched.

### Free-form commands without an API key

The app first checks exact commands and then runs a small, bundled multilingual intent model. Its labeled text examples and nearest-neighbor inference code are in [intent-model.ts](src/services/intent-model.ts). It compares token and character-trigram similarity, rejects low-confidence or ambiguous matches, and works without a connection once the app is loaded. It is a task-specific classifier, not a general chatbot. It cannot confirm SOS or grant permissions.

Try these variations in Talk:

| English | Hindi / Hinglish |
| --- | --- |
| Could you tell me what is in front of me right now? | Mere saamne kya dikh raha hai? |
| Read the writing on this packet for me | इस पैकेट पर क्या लिखा है? |
| Turn off the live camera | Camera band kar do |
| Can you open the settings page? | मुझे सेटिंग्स में ले जाओ |
| Talk more slowly | थोड़ा धीरे बोलिए |

The default microphone uses your browser's speech service, which may need a network connection. For private offline speech, open **Settings → Local voice commands**. Select **Check offline speech support**, download the current language pack if offered, then enable **Local-only microphone**. A compatible browser and an installed language pack for en-IN / hi-IN are required. Local-only mode refuses remote recognition and remote synthesized voices. If not supported, type a command in **Ask Sanjaya**. Use **Settings → Offline backup** to save the app for offline reopening and **Screen reader mode** for polite announcements without automatic app speech. No API key or paid service is required for any of these command-matching features.

## Privacy and safety

| Action | Where the data goes |
| --- | --- |
| Live detection, Pocket tools or **On device** scans | The browser downloads model files. Image processing stays on the device. |
| **Sanjaya server** scan | Choosing this mode and pressing **Analyze photo** sends a processed image to the app server. The app does not save it to an account. |
| Voice input and speech | The local intent model runs in the browser. Default browser speech services may process audio or text online. Local-only microphone mode requires device-side input and output voices. |
| Optional AI commands (disabled by default) | With explicit opt-in, Sanjaya receives unmatched command text, language, available action names and current screen and sends them to the selected provider (Cloudflare or Anthropic). The app does not save them. Provider data policies apply. |
| **Search Wikipedia** | After confirmation, the browser sends the displayed topic directly to Wikipedia. The request excludes images and previous turns. Chat clears when you leave or clear it. |
| Saved text and accounts | Saved text stays in the tab by default. Notes are readable unless you lock them individually with a passphrase. Browser storage is optional. Supabase handles sign-in and preferences you choose to sync. |
| Demo SOS | Coordinates stay in the preview and clear when you close it. No alert leaves the app. |

On a shared device, clear **Activity** before signing out. Revoke camera, microphone or location permission in your browser’s site settings. Read the [security notes](docs/SECURITY.md) and [known limitations](docs/KNOWN_LIMITATIONS.md).

## How it works

| Component | Implementation |
| --- | --- |
| Android | CameraX, YOLOX Nano via ONNX Runtime, ML Kit for Latin and Devanagari text and codes, Android speech synthesis |
| Web interface | Next.js App Router, React, TypeScript and Lucide icons |
| Live recognition | [YOLOX Nano](https://github.com/Megvii-BaseDetection/YOLOX) at 416 × 416 through ONNX Runtime Web in a dedicated worker. Consecutive frames must agree before an announcement. |
| Still photos | Compare the original and mirrored image. Weak or empty fast results retry with YOLOX-S at 640 × 640. Uniform images skip inference. |
| Text and codes | Tesseract.js with English and Hindi language data. Code scanning tries the device decoder where supported, then ZXing with rotation, inversion and center crops. |
| Questions | Local rules handle supported questions, calculations and follow-ups. Optional Wikipedia answers include a source link. General-purpose generative chat is unavailable. |
| Server and accounts | Next.js route handlers, Sharp for image processing, optional Supabase Auth and Vercel hosting |

The detectors cover **80 common categories**. Nano uses approximately **3.7 MB** of weights. Detailed scans use a separate **35.9 MB** model. Runtime and language files add to the first download. Offline availability depends on the browser cache.

## Local development

Use Node.js, npm, Git and a modern browser. The project was tested with Node.js 25.6.1 and Chrome. The first install needs access to npm and GitHub.

```bash
git clone https://github.com/Arpit-Agnihotri-15/DVLarpers.git
cd DVLarpers
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Guest recognition works without environment variables. The install script verifies both detector downloads by checksum and stages the runtime and OCR assets in `public/engines/`.

<details>
<summary><strong>Repository layout</strong></summary>

```text
src/
  app/           Pages, styles and API routes
  components/    Camera, reader, chat, settings, accounts and SOS
  services/      Inference workers, OCR, barcode decoding and questions
scripts/         Model installation and browser benchmark
public/          Branding, sample images and generated runtime assets
supabase/        Username registration function template
tests/           Playwright and accessibility checks
docs/            Screenshots, architecture, audits and demo material
```

</details>

## Testing and performance

```bash
npm run lint
npm run build
npm test
```

`npm run lint` runs TypeScript checks. Playwright starts or reuses a production server on port 3180. The default browser is Chrome. For Chromium, install it with `npx playwright install chromium` and set `TEST_BROWSER=chromium` in your shell.

To measure detection and reading speed, run `npm run start -- -p 3180` after building. In another terminal, run `node scripts/benchmark.cjs`.

[Web checks](https://github.com/Arpit-Agnihotri-15/DVLarpers/actions/runs/50483174141) passed all 29 tests. The [Android emulator run](https://github.com/Arpit-Agnihotri-15/DVLarpers/actions/runs/50482970292) checked sample detection, OCR, QR decoding and camera start and stop using the debug build. Physical-device testing of the signed APK remains open.

| Deployed web app in desktop Chrome | First measurement | Repeat |
| --- | ---: | ---: |
| Live camera result | 5.09 s | 0.93 s |
| Label transcription | 5.30 s | 0.93 s |
| Still photo after live detection | 1.54 s | Unmeasured |

These are single observations using a simulated camera stream and a phone-sized browser window. See [benchmark methodology](docs/PERFORMANCE.md) for the setup and limitations. Recognition accuracy across unfamiliar images and native phone latency remain unmeasured.

## Deployment and accounts

Import this repository into Vercel using the Next.js preset, repository root and Node runtime. Allow npm lifecycle scripts so the model assets are installed. Build with `npm run build`. After deployment, verify the [API samples](docs/API.md) and test camera permissions over HTTPS.

### Optional online voice commands

Leave `SANJAYA_ENABLE_CLOUD_INTENT=false` for local intent recognition. The browser speech service is separate. For an optional [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/get-started/rest-api/) fallback, the project maintainer can set these server environment variables in Vercel and redeploy. Use the Workers Free plan to prevent paid overages. [Limits and pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/).

| Variable | Server value |
| --- | --- |
| SANJAYA_ENABLE_CLOUD_INTENT | true |
| SANJAYA_INTENT_PROVIDER | cloudflare |
| CLOUDFLARE_ACCOUNT_ID | Workers AI account ID |
| CLOUDFLARE_AI_TOKEN | Account-scoped Workers AI API token, stored as a secret |

Never commit a token or expose it through a public browser variable. Missing Cloudflare credentials, invalid replies and quota errors never switch to Anthropic. Existing Anthropic deployments still work with the provider set to `anthropic` or omitted and their original enable flag and key.

On Home, start voice control and say **Enable online commands** (ऑनलाइन आदेश चालू करो). Listen to the disclosure and say **Allow online commands** (ऑनलाइन आदेश स्वीकार) within 45 seconds or **Cancel**. Say **Disable online commands** (ऑनलाइन आदेश बंद करो) to revoke. Settings offers the same option. Permission lasts until revocation, local-only mode or reload. Stopping listening closes the microphone but does not reset this page-level choice. The provider can suggest only one supported command. Because a model can misunderstand a phrase, Sanjaya announces each online suggestion and requires a separate **Confirm command** (आदेश चलाओ) within 45 seconds. **Cancel** rejects it. Familiar local commands execute immediately. Navigation, stopping the voice session and revocation discard pending suggestions. It can also select a visible photo action (such as Try sample, Analyze photo, Another photo or Save text) or an available reading or live-camera control. Both the server and client check that the action is permitted in the current context. The AI cannot confirm SOS, grant permissions, delete notes or change privacy settings through these controls. Open **Type a command** under Voice control to exercise the same command pipeline without microphone input. Ask Sanjaya questions and dialog replies stay in their own flows. In Ask Sanjaya, explicitly start an app request with “Command” (आदेश) to use the same command router, such as “Command enable online commands”. Ordinary scan questions are still handled locally.

<details>
<summary><strong>Optional Supabase account setup</strong></summary>

For local development, put configuration in `.env.local`. For production, use the project’s environment settings and redeploy. Keep secrets out of Git.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable client key |
| `SUPABASE_FUNCTION_JWT` | Server-side legacy anon JWT for the registration function. Never use a service-role key here. |
| `SANJAYA_REGISTRATION_KEY` | Server-only random registration secret of at least 32 bytes |

1. Enable email and password authentication in a dedicated Supabase project.
2. Replace `__SERVER_TOKEN_DIGEST__` in the [registration template](supabase/register.ts.template) with the lowercase SHA-256 hex digest of the registration secret.
3. Deploy the template as `index.ts` in the `register-sanjaya` Edge Function with JWT verification enabled. The Edge runtime provides its admin key.

Username accounts use an internal, non-deliverable address. They have no email recovery. No application tables are required.

**Optional providers** require separate configuration and testing. Allow the exact HTTPS callback URL ending in `/api/account` in Supabase Auth. Complete the PKCE flow in the same browser.

- **Email** requires working SMTP and confirmation. Verify delivery before setting `NEXT_PUBLIC_EMAIL_AUTH=true`.
- **Google** requires OAuth credentials in Supabase Auth and the Supabase callback registered with Google. Set `NEXT_PUBLIC_GOOGLE_AUTH=true` only after testing.
- **Account deletion** requires `SUPABASE_SERVICE_ROLE_KEY` on the server only. Leave it unset unless approved and protected. Deleting an account does not erase local text on other devices.

</details>

## Troubleshooting

| Symptom | What to try |
| --- | --- |
| Camera does not start | Use HTTPS or localhost, allow the camera in site settings and close other camera apps. |
| First scan takes time | Keep the connection active during model downloads. If local installation was interrupted, run `node scripts/models.mjs`. |
| A small object is missing | Hold still, move the camera closer while stationary, or take a photo and select **Detailed scan**. |
| Text or codes are unclear | Reduce glare, straighten the page and keep all code edges visible. Crop text to one label or paragraph. |
| Speech is silent | Check device volume, installed language voices, **Speech on** and screen reader mode. |

## Documentation

| Topic | Resources |
| --- | --- |
| Demonstration | [Current demo steps](docs/DEMO.md) · [Narrated demo with simulated camera feed](docs/Sanjaya-demo.mp4) · [Phone QR](docs/phone.png) |
| Engineering | [Architecture](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Performance](docs/PERFORMANCE.md) |
| Quality | [Testing report](docs/TESTING_REPORT.md) · [User journeys](docs/USER_JOURNEY_AUDIT.md) · [Accessibility](docs/ACCESSIBILITY_AUDIT.md) |
| Scope | [Security](docs/SECURITY.md) · [Limitations](docs/KNOWN_LIMITATIONS.md) · [Product comparison](docs/COMPARISON.md) · [Android app](docs/APK_PLAN.md) |

## Contributing

[Report a bug](https://github.com/Arpit-Agnihotri-15/DVLarpers/issues/new) with your browser, device, language, steps and expected result. If possible, reproduce the issue with a built-in sample. Keep private images, locations, passwords and account details out of public issues.

For code changes, include a regression test and run the checks above. For interface changes, check narrow screens, keyboard focus and both languages.

---

<p align="center"><strong>Code Variant · CV-P03-035</strong><br>AI Visual Assistance &amp; Emergency Support · DVLarpers</p>
<p align="center"><a href="#table-of-contents">Back to contents ↑</a></p>
