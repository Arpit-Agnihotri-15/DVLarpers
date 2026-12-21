# Sanjaya: market research and product strategy
Research date: 22 December 2026. Documentation only; implementation awaits approval.

## Evidence
- Indian assistive technology survey (8,486 participants): affordability was the most common reported barrier (36.9%); unmet needs among those with severe or total difficulties were 52.3%. These are cross-disability figures, not blindness-specific. https://www.sciencedirect.com/science/article/pii/S2772368223000732
- Indian ophthalmology study reports 4.8 million blind and 4.69 million severely visually impaired people; 90-person wearable trial found positive reading experience in 72.9%, surroundings in 44.7%, walking assistance in 22.4%. https://pmc.ncbi.nlm.nih.gov/articles/PMC12178407/
- Smartphone affordability and access limitations: https://pmc.ncbi.nlm.nih.gov/articles/PMC8636846/
- ITU evaluation identifies accessibility, accuracy, latency, reliability, privacy and energy efficiency as important evaluation dimensions: https://www.itu.int/pub/S-JNL-VOL4.ISSUE4-2023-A45
- CHI 2025 India diary/interview study (7 users) emphasizes culturally adapted and community-oriented design: https://www.microsoft.com/en-us/research/publication/exploring-the-experiences-of-individuals-who-are-blind-or-low-vision-using-object-recognition-technologies-in-india/

## Competition
Seeing AI: free, reading, audio capture guidance, currency, products, scene Q&A. https://play.google.com/store/apps/details?id=com.microsoft.seeingai
Lookout: free Android, text, documents, exploration and generative AI. https://play.google.com/store/apps/details?id=com.google.android.apps.accessibility.reveal
Be My Eyes: free AI and human volunteer support. https://www.bemyeyes.com/bme-app/
Envision: free app, OCR in 60+ languages, audio edge guidance, TalkBack, object finding. https://play.google.com/store/apps/details?id=com.letsenvision.envisionai
Dedicated wearables offer physical hands-free camera positioning but add hardware cost. No verified current hardware price comparison in this review. Free alone, OCR, multilingual support and scene Q&A are not unique. Competitor voice workflows have not been hands-on benchmarked.

## Current baseline (repository README)
Web: YOLOX Nano (3.7 MB weights), optional detailed model (35.9 MB), Tesseract English/Hindi, local multilingual intent classifier, guest access, voice sessions, camera guidance, optional offline backup. Browser speech may require internet; local speech needs compatible browser and installed packs. Permissions, file picker and account forms still require OS accessibility. Session stops on timeout/error or hidden page. Android APK is separate; parity not established. SOS is simulation only. Prior automated checks passed 49 tests; no independent real-device or blind-user validation established.

## Positioning hypothesis
A voice-first, local-first visual information assistant for Indian users on existing modest Android phones, with Hindi/Hinglish task continuity, no mandatory subscription, transparent uncertainty and optional cloud intelligence. Voice-only operation after setup is a goal, not a verified claim; physical camera positioning is still necessary. Not a mobility aid, hazard detector, medication verifier or emergency service.

## Priorities after approval
P0: co-design with blind and low-vision adults through rehabilitation partners; benchmark identical tasks against free competitors using TalkBack and VoiceOver; consent and anonymized results.
P1: voice onboarding, accessible permission recovery, session recovery, interrupt/repeat/cancel, camera alignment feedback, task state continuity and local Hindi/Hinglish intent expansion. Investigate native Android speech and accessible launch; do not promise always-on browser microphone.
P2: provider-neutral server adapter, optional Gemini/Groq subject to current eligibility, terms and free quotas; retain Claude for future funding. Local first, allowlisted validated actions, explicit cloud consent, no paid fallback, rate caps and quota failure recovery. No secrets in repository; no sensitive images or documents sent to free cloud services by default. Eligible mentor manages provider accounts where required.
P3: India-specific printed labels, mixed-script notices, classroom and everyday document workflows; verify OCR evidence and express uncertainty. Evaluate low bandwidth, storage, battery and older devices. Human help handoff only with consent; do not build emergency claims.

## Pilot acceptance targets (proposed, not measured)
Recruit 10–15 consenting adult users with diverse language, device and screen-reader experience; compensate where possible. Compare counterbalanced tasks: open app, read label, find a stationary household object, read notice, ask follow-up, recover from denied permission or network loss. Measure independent task completion, touches after setup, time, recognition errors, false actions, confidence calibration, latency, data use and battery. Targets: >=90% independent completion on supported low-risk tasks; zero required app-screen taps after setup for supported voice workflows; >=90% intent accuracy on held-out utterances per language; p95 local command acknowledgment <=2s after transcript; zero unauthorized cloud uploads or simulated SOS dispatches. Report sample sizes and failures; no claim of superiority until measured.

## Provisional score
Problem relevance 9/10 (20%); differentiation 5/10 (20%); technical implementation 7/10 (20%); accessibility validation 4/10 (20%); affordability/privacy 8/10 (10%); deployment sustainability 5/10 (10%). Weighted 6.3/10. Subjective desk review, not clinical or user evaluation. Strong prototype, unproven product. Next gate: user evidence and benchmark, then implementation on explicit approval.
