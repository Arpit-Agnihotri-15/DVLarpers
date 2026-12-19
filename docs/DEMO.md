# Presentation walkthrough

[Open the app](https://sanjaya-dvlarpers.vercel.app) or scan [the phone QR](phone.png). Use a controlled indoor setting. No login is needed for the main demo.

1. Start with Describe surroundings. Choose Try sample and Analyze photo. Point out the private device option. Let the description finish.
2. Use the numbered spatial map and Ask Sanjaya. Ask where the bottle is and what is above the table. Clarify that this is a photograph.
3. Read the sample label and compare the amount and units. Switch to Hindi and show that recognized text remains unchanged.
4. Use Pocket tools to inspect the QR image. It decodes to a string without opening a website.
5. Open the fictional Demo SOS. Demonstrate location granted and denied, then explicitly opt for a simulation without location. For a live demo use test permissions or two browser profiles. Avoid sharing personal coordinates.
6. Open Live detection and choose Start camera. Hold the device still indoors, demonstrate People only with a consenting volunteer, then select Stop camera. Live frames stay on the device.

The [video](Sanjaya-demo.mp4) shows an earlier local build and predates live detection. Playwright supplied test coordinates and denial. The narration and actual speech strings were rendered with Windows speech synthesis. It is not a microphone or speaker recording.
The edit shortens two processing waits. It should not be used as a latency benchmark.
