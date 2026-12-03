# Validation

## Active Stable GitHub ESM Import Core

| Item | Value |
|---|---|
| Current Core | **v0.3.56** |
| Release branch | `main` |
| Immutable source | `core/v0.3.56/Freesia-Messenger.js` |
| Current alias | `core/current/Freesia-Messenger-ESM.js` |
| Tavern Helper entry | `install/Freesia-Messenger-GitHub-ESM-Import-v0.3.56.json` |
| Original script ID | `6ba49b66-ace8-4db4-acbd-292b6dde4ced` |
| Immutable source commit | `d22c6698fb906a415a03f9810bc08e14c55918d2` |
| Source SHA-256 | `50713543997604e91c3ede727cfab4df8839a1662908582009b026343465b7cf` |
| UTF-8 byte length | `446266` |

## Repository-side validation

- The current ESM alias must be byte-for-byte identical to the immutable v0.3.56 source.
- The release manifest pins the immutable source commit, raw URL, SHA-256 and UTF-8 byte length.
- Core API version, visible labels and startup log must all report v0.3.56.
- The importer preserves the original script ID and contains exactly one static ES Module import to the existing ESM alias.
- The Stable Core contains no Test-only Remote Loader / Permanent Bootstrap update UI or runtime dependency.
- The conversation page owns the full backdrop gradient; the scrollable message stream is transparent.
- Checkbox switches are scoped to the Messenger phone UI and its own extension-panel controls. Radio inputs retain native appearance; extension styles do not target unrelated Tavern inputs.
- The existing retry-notice close action, message behavior, mobile safe areas, and chat scroll restoration remain intact.
- Business storage keys are compared with the previous Stable Core v0.3.47.
- Test Core v0.3.57 remains ahead of Stable v0.3.56 and retains its Test-only manual update control. Stable and Test snapshots are independently pinned.
- Permanent Bootstrap 1.0.8 and Remote Loader 0.1.9 source files, install packages, and IDs are unchanged.
- CI checks JavaScript syntax, chat UI and contact regressions, update-manifest integrity, immutable source hashes, and the actual CDN response.

## CDN delivery

The main-branch release workflow purges jsDelivr when needed and checks the actual `testingcf.jsdelivr.net` response for the expected Core version, retry-dismiss control, conversation-page gradient and checkbox-switch styles. Repository merge alone is not proof of CDN delivery; the Stable release is considered delivered only after this workflow passes.

## Device validation status

Repository and CDN checks are not a substitute for testing in the actual Tavern environment. Confirm on ST / TT and iOS where available:

- The top bar, message list and composer share one continuous gradient without a scroll-area seam.
- Checkbox switches render and toggle correctly in the Messenger window and extension panel.
- Radio controls remain unchanged.
- Contact source selection, inclusive floor-range extraction, and group / simulator contact isolation still work.
- Existing private conversations and saved contact data remain available.

Do not describe device checks as passed until they have been performed.
