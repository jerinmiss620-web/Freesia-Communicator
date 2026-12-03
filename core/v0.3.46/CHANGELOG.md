# Test v0.3.46 · iOS message stream side inset

- Added an iOS-specific CSS compensation for the mobile message stream: `padding: 10px 15px 14px`.
- The compensation is scoped to WebKit touch-callout support and compact touch viewports (`max-width: 821px` with `any-pointer: coarse`), so desktop and non-iOS mobile layouts retain the existing 4px side padding.
- The conversation container remains at 0px horizontal padding; composer remains at 10px horizontal padding.
- No message bubble sizing, scroll behavior, sending controls, or conversation data behavior changed.

## Release boundary
Test Core v0.3.46 only. Stable Core, Stable Loader, and Permanent Bootstrap remain unchanged.
