# Sanjaya development checks

Use the repository root and the Node 24 release line used by CI. Run `npm ci` on a fresh checkout. The postinstall script prepares local vision assets. Keep the lockfile under version control.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js locally. |
| `npm run typecheck` | Run the TypeScript compiler without emitting files. |
| `npm run lint` | Check types, Next.js, React, TypeScript and JSX accessibility rules. |
| `npm run test:unit` | Run the jsdom tests under unit/ with Testing Library and MSW. Unhandled network requests fail. |
| `npm run build` | Build the production app before running the browser checks below. |
| `npm test` | Run Playwright including axe against the local production server on port 3180. Chrome is the default. CI uses Chromium. |
| `npm run audit:web` | Run three Lighthouse checks on port 3181. Inspect .lighthouseci/reports locally. Accessibility below 100 fails. Performance below 85 warns. |
| `npm run secrets` | Scan Git history with Gitleaks on PATH. This excludes uncommitted changes. |
| `npm audit` | Check the installed dependency tree for known advisories. |
| `npm run supabase -- status` | Inspect the local Supabase stack. The generated configuration does not clone the hosted database. Local services need Docker. |

To reproduce CI on Windows run `npx playwright install chromium` and set `$env:TEST_BROWSER="chromium"` in PowerShell before running the browser suite. Start a new terminal after installing Gitleaks. Keep screenshots and test inputs free of personal information.

## Existing findings

The seven React Hooks findings in the original baseline have been resolved. Keep the suppression file empty. GitHub Actions runs lint, unit tests, build and Playwright. The Dependabot file requests weekly npm and Actions updates when merged to the default branch.

## Connected services

Use the existing Vercel and Supabase projects. Local CLI sessions are independent of Codex connections. Do not commit credentials or link a different hosted project during tests. The browser error reporter stays disabled unless NEXT_PUBLIC_SENTRY_DSN is supplied at build time. Review consent and privacy disclosures first. Only the configured HTTPS origin is added to connect-src. The filter keeps the event ID, severity and a generic error category. Verify with synthetic errors in a test project before enabling in production. PostHog event collection and session recording are off.

For manual verification use NVDA with Chrome and TalkBack on Android. Check the guest path, camera denial, photo questions, local reading, speech interruption, language switching and simulated SOS. Document actual devices and unresolved issues. Android builds use SDK 35, Java 17 and Gradle 8.10.2. The existing Android workflow also runs an emulator smoke test.
