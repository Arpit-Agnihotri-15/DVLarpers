# Product comparison and v2 decisions

Reviewed December 19, 2026. This compares published capabilities, not comparative accuracy or independent hands-on testing.

| Reference | Gap in v1 | Sanjaya v2 decision |
| --- | --- | --- |
| [Microsoft Seeing AI](https://www.seeingai.com/Android) offers document alignment cues and product scanning | Small text could disappear. No code reading | Detect low contrast, allow local cropping and rotation, isolate text, read QR and barcode contents without visiting links. No product lookup |
| [Google Lookout](https://support.google.com/accessibility/android/answer/9031274?hl=en) uses different modes for different visual tasks | Two general tasks lacked fine controls | Add magnification, contrast and center color alongside separate text and object workflows |
| [Be My AI](https://support.bemyeyes.com/hc/en-us/articles/48284651305489-Using-Be-My-AI-on-desktop) lets users ask follow-up questions | Keyword matching sometimes returned unrelated answers | Ground count, position and number questions in the last result. Offer explicit uncertainty. No human escalation or open-ended chat |
| [Envision](https://www.letsenvision.com/app) combines reading, scene questions and saved text | Playback control and personal settings were limited | Add adjustable playback speed and account preference sync. Keep scan content out of account storage |

## The tradeoff

The private path runs on the device even for guests. Our photo map and numbered list let users compare positions or ask about a single item. A public image can be sent to a broader cloud model after sign-in and an explicit choice. Two-view agreement can reject real objects. It is not a guarantee of accuracy. No continuous tracking, navigation, identity recognition, live rescue or medical interpretation.

Before a wider rollout, collect consented field examples across multiple phones and scripts, measure false positive and miss rates by object category and OCR character error rates, and test with blind and low-vision users. The current regression suite is too small to infer general accuracy.
