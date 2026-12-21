# Accessibility review

The existing axe, keyboard, focus and reflow checks passed on both builds. These checks cover selected screens only. The drawer uses a native modal, tabs indicate the active section and live output is text as well as speech. Screen reader mode suppresses automatic synthesized speech. Live recognition uses polite announcements when speech is off. People-only filtering, repeat, explicit stop and independent speech controls reduce competing audio.

Review on a phone with TalkBack and VoiceOver before any field evaluation. Check a Hindi voice, large type, dark theme, high contrast, visible focus and the order of the camera and emergency controls. Verify that changing results do not overwhelm other speech. Test short landscape displays with the software keyboard. No full WCAG conformance claim.

## Voice-first walkthrough (manual device testing still required)

1. Open the web app as a guest with TalkBack or VoiceOver enabled. Navigate into the main workspace and activate **Start voice control**, the first button in the workspace. Handle the browser's microphone permission with the screen reader.
2. After each listening tone, say **Help**, **Home**, **Read text**, and then **Repeat**. Grant camera access when prompted. Verify that OCR is read aloud and the mic reopens after feedback instead of listening to itself.
3. Say **Open Ask Sanjaya**, then ask about the last scan. Say **Go back**. Test the same sequence in Hindi.
4. Say **SOS demo**; wait for the confirmation tone, then say **Cancel**. Repeat and say **Yes**. Verify the preview explicitly says no message was sent and location is not requested.
5. Say **Stop listening** and verify the mic stays off. Restart, switch tabs, and confirm the mic stops. Deny microphone access and check that text and screen-reader controls remain usable.

Automated browser tests inject recognizer transcripts, exercise actual local image/OCR inference, and audit selected screens. They do not measure real-world speech recognition, acoustic echo, screen-reader output, or reliability on a blind user's device. Use the app only as an indoor visual-assistance prototype, not as a mobility or emergency-response system.
