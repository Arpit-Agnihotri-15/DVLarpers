# Sanjaya 3.0 frontend implementation prompt

Work directly in this repository as a product designer, accessibility engineer and senior Next.js developer. Build and verify the working frontend first. Deliver code and browser evidence in this turn. Keep backend contracts, Android packaging, stored preferences and existing user data intact. Do not deploy, purchase services, or publish designs.

## Who this serves

Solve CV-P03-035, AI Visual Assistance & Emergency Support, for blind and low-vision people who may be operating a phone one-handed, using a screen reader, switching between English and Hindi, or working with unreliable connectivity. A first-time guest should be able to hear what is around them, read a label and ask about a photo without signing in or asking a sighted helper. The main success measure is completing those tasks independently.

## Read before editing

Read AGENTS.md and the relevant installed Next.js guides under node_modules/next/dist/docs. Inspect README.md, docs/RELEASE_STATUS.md, docs/ACCESSIBILITY.md, docs/KNOWN_LIMITATIONS.md, docs/USER_JOURNEY_AUDIT.md, docs/ARCHITECTURE.md, src/app, src/components/pages.ts, Assistant, Hub, services, tests and the current app running locally. Check historical reports against working code. Use GitHub for relevant issues, Context7 for library questions, Superpowers for planning and debugging, and the frontend engineering and motion design skills for implementation. Inspect existing Figma or MagicPath work if shared. Proceed locally if a connector is unavailable. Preserve unrelated edits.

## Build in this order

1. Start with the actual guest home experience. Put a compact Sanjaya wordmark, language switch and accessibility settings above a short spoken-friendly question, “What would you like to do?” Give “Describe surroundings”, “Read text” and “Ask about a photo” prominent, labelled actions. Make Live detection and Talk easy to find. Give each primary task a direct route to the appropriate existing tool. Keep account setup optional. Preserve browser history, hash links and access to every existing page.
2. Design the full capture loop. Explain permissions at the action that needs them. Offer camera and upload alternatives. Show framing, lighting, steady capture, model loading, fast/detailed modes, cancel, retry, and recoverable permission failures. Show a concise result first with repeat, pause, stop, follow-up and retake. Keep live updates from interrupting screen readers. Stop camera and speech when the user leaves the tool.
3. Surface the working differentiators in context. Include bilingual OCR, image and PDF reading, page lookup, line extraction, saved reading markers, spatial questions and two-photo count comparison. Use real service results. Offer clear uncertainty and no-result states. Keep the offline download and explicit server choice understandable. Never silently upload a photo. Explain when browser speech recognition may use a network.
4. Retain Discover, Assist, Activity, Profile, private notes, pocket tools, setup and help. Use plain English and natural Hindi for every new label, spoken cue, validation message and accessible name. Keep SOS easy to find and label it “SOS demo” and “एसओएस डेमो” before activation and on the result. Say that no alert was sent. Never imply safe navigation, guaranteed detection or emergency dispatch.

## Visual and interaction direction

Make it feel like a calm everyday assistive tool. Use a quiet high-contrast canvas, deep ink text, a vivid accessible blue for primary actions, consistent Lucide icons paired with text, and generous spacing. Use the existing visual identity where it works. Reserve red for urgent states. Avoid promotional hero art, decorative gradients, tiny floating controls and repeated dashboard tiles. Use a clear vertical task order on mobile, then a wider workspace with navigation and a readable results area on desktop. Keep primary controls within thumb reach without covering content or keyboard focus.

Target WCAG 2.2 AA. Use semantic landmarks, a skip link, visible focus, predictable focus restoration, meaningful headings, real buttons, and 48 CSS pixel minimum touch targets. Support 200% text sizing, 320 CSS pixel reflow, high contrast, reduced motion, keyboard-only use, and adequate Devanagari line height. Never rely on colour or sound alone. Respect speech compatibility settings. Use live regions for meaningful changes only. Avoid announcing every detection frame.

## Integrate and verify

- Keep Next.js, TypeScript and current CSS patterns. Load expensive models only when needed. Use Supabase only through existing authenticated flows. Use MSW for deterministic API failures in unit tests. Never use production accounts or real personal documents as fixtures.
- Add Vitest and Testing Library coverage for bilingual controls and error recovery. Extend Playwright and axe tests for guest tasks, back navigation, permission denial, offline states, SOS simulation and focus order. Use the browser to inspect 320, 390, 768 and 1440 pixel layouts in both languages. Inspect actual screenshots and fix clipping, contrast and spacing.
- Run npm run lint, npm run test:unit, npm run build, npm test with TEST_BROWSER=chromium, npm run audit:web and npm run secrets. Review npm audit. Resolve existing ESLint findings in changed components and prune resolved suppressions. Do not add suppressions to pass checks.
- Use NVDA for Windows checks when available. For Android use Studio Profiler, TalkBack and a physical phone or an authorized Firebase Test Lab or BrowserStack project. Identify untested workflows explicitly, including VoiceOver and user testing. Automated checks do not establish recognition accuracy or accessibility conformance.
- Keep Sentry and PostHog disabled without consent and project configuration. If authorized, use only aggregate timing and failure categories. Never collect images, voice, OCR, prompts, private notes, location, or session replay. Use Vercel for read-only deployment context and GitHub Actions for existing checks. Keep publishing separate.

Finish with changed files, before and after screenshots, test outcomes, Lighthouse measurements, remaining accessibility risks and manual verification steps. Distinguish demonstrated behavior from proposed features.
