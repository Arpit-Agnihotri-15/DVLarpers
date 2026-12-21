# Sanjaya interface review

View [Home](home-1440.png), [Home in dark mode](dark-start.png), [mobile Home](home-390.png), [the menu](review-dark-drawer.png), [the Hindi menu at 320 pixels](review-menu320.png) and [the examples and questions](examples.png).

## Content choices

The first sentence explains the result a user can expect. Each tool gives one concrete starting point. The examples use the existing sample photo and label, so users can learn without sharing a private image. The chair and cup annotations illustrate the bundled sample. Live detection only starts after the user opens the tool and activates the camera.

[W3C guidance on writing instructions](https://www.w3.org/WAI/tips/writing/) informed the short bilingual task descriptions. The drawer groups related destinations, marks the current page and keeps the close button available while scrolling, following [W3C guidance on navigation and focus](https://www.w3.org/WAI/tips/designing/). [Google Lookout’s documentation](https://support.google.com/accessibility/android/answer/9031274?hl=en) was a reference for explaining camera framing and the difference between reading text and exploring a scene.

## Checks for future changes

- Keep Start voice control first in the main keyboard order. Talk accepts one command. A hands-free session can resume after spoken feedback.
- Open Menu in both languages. Confirm that the current item is marked, all labels appear beside their icons, and the last item can be reached without sideways scrolling. Escape should return focus to Menu.
- The top navigation and drawer share the same component. Scope horizontal navigation styles to the direct child of the header bar. Run the drawer regression test in tests/workspace.spec.ts after layout changes.
- Repeat with a screen reader and a physical phone before release. Browser emulation cannot establish recognition quality or usability in a real room.
