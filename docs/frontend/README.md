# Sanjaya Phase 1 review

Start with the [previous home](before.png), [new desktop home](en-1440.png), [phone layout](en-390.png), [Hindi phone layout](hi-390.png) and [recorded walkthrough](motion.webm).

The home screen opens directly for guests. Personalization is optional. Describe surroundings, Read text and Ask about a photo use the existing capture, OCR and conversation flows. If a scan already exists, the assistant can answer questions about it. Otherwise the photo action opens the capture flow. The default path stays on the device. No emergency message is sent.

## Implementation

- The shared shell, speech controls, content focus and navigation live in [Assistant](../../src/components/Assistant.tsx).
- [Workspace](../../src/components/Workspace.tsx) contains the actions, bilingual labels and original SVG. [useMotion](../../src/components/useMotion.ts) handles GSAP entrance and scroll effects. Reduced motion is respected in both CSS and GSAP.
- [Workspace styles](../../src/app/workspace.css) cover themes, touch controls, feedback states, responsive layout and focus. [Layout](../../src/app/layout.tsx) loads them after the existing application styles.
- [Browser tests](../../tests/workspace.spec.ts) exercise guest navigation, offline history, keyboard focus, Hindi SOS simulation and camera denial. [Account tests](../../unit/account.test.ts) simulate an unavailable service and retry with MSW.

## Manual checks before launch

1. Use NVDA with Chrome and a Hindi voice. Tab from the main region through speech and the three tasks. Confirm labels, spoken results, interruption and return focus without duplicate announcements.
2. With TalkBack on an Android phone, grant camera permission, stop live mode, deny access, and recover using a gallery image. Verify the camera indicator turns off after leaving the screen. Repeat with VoiceOver on iPhone.
3. Use an indoor test label, a two-page document and two photos. Check unclear results, reading markers, comparisons and offline model availability. Verify that clearing notes works on a shared device.
4. With a fictional contact, open SOS demo and cancel it. Repeat without location and verify the result says no message was sent.
5. Test with blind and low-vision participants. Record task completion and points where outside assistance was needed. The prototype is unsuitable for navigation or real emergency dispatch.
