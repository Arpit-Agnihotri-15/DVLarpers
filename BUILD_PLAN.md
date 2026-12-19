# Sanjaya | CV-P03-035

**Five hours from an empty folder.** Finish the entire demo by minute 210. Reserve the last 90 minutes for testing, recording and submission. The poster allows a web app, still images and simulated alerts. Use all three.

## What the user needs

Someone who cannot see the preview should be able to identify what is in a photo, hear the exact words on a label, and choose whether to include their location in a simulated request for help. Caregivers are represented by a fictional contact. No caregiver app is needed.

## First 15 minutes

- [ ] Pick one integration owner, one vision owner and one accessibility/SOS owner. With two people, merge integration and accessibility. Solo builders should follow the checkpoints below and keep the UI to one page.
- [ ] Choose the demo phone and browser. Photograph a chair beside a table with a bottle on top. Take a second, close-up photo of a printed two-line label such as “MANGO JUICE / 250 ml”. Keep faces and personal information out of both. Record the expected words separately for testing.
- [ ] Check access to an image-capable model such as Gemini with a real request using the scene photo. Confirm both quota and response time. Agree on the response shape below. If credentials are unavailable, start the local fallback immediately.
- [ ] Scaffold a Next.js app with TypeScript, App Router, npm and plain CSS. Initialize Git if needed. Keep secrets in .env.local and commit only an empty .env.example. Check the ignore rules before staging.

## Build schedule

| Elapsed | App and integration | Vision and reading | Accessibility and SOS | Exit test |
|---|---|---|---|---|
| 0:15–1:00 | One screen, camera file input, gallery and two local samples | Implement POST /api/analyze and test one real image | Build confirmation dialog and spoken output | Select a photo, get real object names, hear a test sentence |
| 1:00–2:00 | Connect both modes, loading, retry and repeat | Test both photos and a previously unseen photo, validate responses | Wire consent, location, denial and cancellation | Hear a scene and an exact label on the demo device |
| 2:00–2:45 | Put the build on HTTPS or use laptop localhost, verify production build | Handle blurry text, network failure and invalid results | Test granted and denied location, focus return and speech interruption | Complete both journeys without editing code |
| 2:45–3:30 | Merge, fix integration defects, freeze features | Prepare backup samples and verify results again | Run screen reader and keyboard checks | Rehearse an uninterrupted 90-second demo |
| 3:30–4:15 | Fix blockers only, test clean setup | Record a real successful run | Verify privacy copy and denial path | Recording and working build available |
| 4:15–5:00 | Finish README, review staged files, publish public repo | Check sample assets and setup instructions | Rehearse pitch, verify links signed out | Submit before minute 290, keep 10 minutes spare |

## Single-screen interaction

1. Put **Describe surroundings** and **Read text** first. Each opens input choices for taking a photo, choosing an image or trying a sample. Use native buttons and file inputs. Prefer the rear camera with capture="environment". Keep a separate gallery input without capture.
2. Explain that the selected image goes to an AI provider. Use an explicit **Analyze photo** action before upload. Announce progress and let the user cancel. Keep the photo available for a retry. Clear it when replaced or dismissed.
3. Show the result in large text and speak it. Provide **Repeat**, **Stop speaking** and a speech toggle for screen reader users. Cancel earlier speech before playing a new result. If automatic speech fails, offer a user-initiated **Play result**. Keep a polite status region and avoid duplicate announcements.
4. Keep **Demo SOS** reachable throughout, including while analysis is running. Interrupt speech and ignore stale analysis responses when SOS opens. Ensure the bottom control never covers content or keyboard focus.
5. Use high contrast, visible focus, text alongside icons, generous spacing and buttons at least 56 CSS pixels tall. Check at 200% zoom. Give controls meaningful names and test without looking at the screen.

## Vision contract

Use one server route and one image per request. Send multipart form data with image and mode (scene or text). Keep the provider key server-side. Validate file type and size, resize large photos before upload and set a timeout. Avoid logging images, recognized text or coordinates. Keep location completely separate from this route.

Example scene response

    {"objects":["chair","table","bottle"],"speech":"A chair is on the left. A bottle is on the table to the right.","unclear":false}

Example text response

    {"text":"MANGO JUICE\n250 ml","unclear":false}

Use the text field itself for speech in reading mode. Validate the shape before rendering. Render plain text. Ignore instructions embedded in images.

**Scene prompt** — Identify up to five clearly visible everyday objects. In two short sentences describe their positions from the viewer's perspective. Use left, center or right when clear. Do not infer distances, safe paths or hazards. If the photo is unclear, ask for another photo. Return only the requested JSON.

**Reading prompt** — Transcribe visible text exactly in reading order. Preserve numbers, units and line breaks. Never complete missing words. Mark illegible sections as [unclear]. If nothing is readable, return empty text and unclear true. Return only the requested JSON.

The model provides image-level identification and visual transcription. The brief does not request bounding boxes. If judging requires a dedicated OCR engine, use Tesseract.js for reading and test its language data on the demo device early.

### Recovery decisions

- **No usable API by minute 15** — Use browser COCO-SSD with TensorFlow.js for common objects and Tesseract.js for English labels. Turn detected box centers into left, center and right descriptions. Test model downloads immediately. Warm up both before presenting. A sample photo still needs real inference.
- **Camera fails** — Use gallery or bundled photos. The brief expressly accepts sample input.
- **Phone cannot request location** — Check HTTPS and site permissions. Use laptop localhost if needed. A phone accessing a laptop over plain HTTP on a LAN is a poor demo setup.
- **Slow or failed analysis** — After about 15 seconds, announce failure and offer retry. Keep SOS available. Use the recording of a real run if venue internet fails. Never present cached captions as live results.

## Consent and simulated alert

Open a labeled dialog with focus on Cancel. Ask “Simulate an alert to Asha, your demo contact, including your current location?” Explain that no one will be contacted. Support Escape and restore focus on close.

| User action or result | Required behavior |
|---|---|
| Cancel | Close with no location request and no simulated alert |
| Confirm with location | Only now call getCurrentPosition with an 8-second timeout. Disable duplicate requests |
| Granted | Show a local preview for Asha with location included. Announce “Demo alert simulated with location. No message was sent.” |
| Denied | Announce “Location denied. No alert sent.” Offer a separate “Simulate without location” action or Cancel |
| Timeout or unavailable | Explain that location could not be obtained. Offer retry, simulation without location or Cancel |
| Cancel while pending | Ignore late callbacks. Clear coordinates when the preview closes |

Never transmit coordinates, contact a real person or claim delivery. Keep a visible notice that this is an indoor prototype and cannot provide navigation or emergency assistance.

## Release checklist

- [ ] Scene identifies visible objects and speaks a useful spatial relationship. Swap the photo and verify that the answer changes.
- [ ] Compare the spoken and displayed label against the physical sample, including digits and units. Check a blank image for invented text.
- [ ] Check Repeat, Stop, denied camera access, slow network and SOS during analysis.
- [ ] Complete the flow by keyboard and with TalkBack or VoiceOver. Verify dialog focus and audible errors.
- [ ] Reset the site's location permission between runs or prepare two browser profiles, one allowed and one blocked. Confirm cancellation never triggers a permission prompt.
- [ ] Run npm run build and test a fresh install with npm ci. Include the lockfile. Verify no secrets, private images or real coordinates appear in the repository or recording.
- [ ] README covers challenge ID, features, prerequisites, setup, environment variable names, run commands, sample inputs, demo steps, limitations, privacy and recording link. Verify public access signed out.

## 90-second presentation

**0–10 seconds** — “Sanjaya helps someone who cannot see the screen answer three questions. What is around me? What does this label say? Can I ask someone I trust for help?”

**10–35 seconds** — Photograph the indoor scene. Let the app speak without narration. Repeat the description once.

**35–55 seconds** — Switch to Read text. Show the physical label and let judges compare the quantity with the spoken result.

**55–80 seconds** — Open Demo SOS, confirm and demonstrate the location-included simulation. Switch to the denied profile and show that location stays private. Demonstrate the separate choice to proceed without it.

**80–90 seconds** — “The user controls the camera, speech and location. This prototype simulates alerts. It cannot guarantee object recognition or emergency delivery.”

Defer authentication, databases, continuous video, shake triggers, fall detection, live messaging, navigation and voice chat. Spend spare time improving the eyes-free demo.
