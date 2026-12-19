# Findings at baseline
|Priority|Observed and impact|Expected change and affected area|Required test|
|---|---|---|---|
|Critical|No camera stream. Reusing photo upload might expose bystanders|Live component with local sampled frames and no uploads|Stream, deny, hide, stop, SOS, verify requests|
|Critical|Cloud feature uses an adult-only API|Disable external path in page and analyze route|Check direct requests and UI|
|High|Username only, no recovery or deletion. Users can lose access|Extend Account and account API with provider-backed flows and guard external dependencies|Sign-in, expired cookies, recovery and deletion|
|High|No setup and few settings. Fixed font and voices exclude users|Shared preferences, setup and adaptive CSS|Hindi, scale, theme, reload, voice options|
|High|Local state navigation hides features. Speech commands open only two screens|Drawer, tabs, Discover and bilingual destinations in Assistant and Voice|Keyboard, narrow view, tab focus and selection|
|High|Speech can overlap native announcements. Long documents have no pause|Compatibility mode and playback controls|Pause, resume, stop, duplicate checks|
|Medium|A result disappears on new analysis. No opt-in history|Explicit local text saves, rename and removal|Refresh, clear and sign-out|
|Medium|SOS interrupts still analysis only. Contact alias is session-only|Stop live stream and keep contact fictional|Cancel and late callback|
|Enhancement|No discovery groups or summaries|Life Companion shortcuts, extractive summaries and object guide|Read, summarize and repeat original|
|Enhancement|No native package or hardware results|Document Android gate only|Await approved web build and device validation|
