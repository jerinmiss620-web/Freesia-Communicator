# Freesia Messenger v0.3.72 · Test

## Added
- Added an optional API Connection Profile selector in Messenger settings.
- Reads locally saved, independently callable SillyTavern Connection Profiles (Chat Completion and Text Completion).
- Defaults to the Tavern's active API. A selected profile only affects Messenger requests and does not switch the Tavern's global API, model, or preset.
- Stores only the selected profile ID locally; credentials remain in SillyTavern. Removed or unsupported profiles fall back to the active Tavern API.
- Added User-authored posts to Moments. The current Char independently chooses whether to comment or ignore.
- User comments on any Moments post now receive an independent Char reply-or-ignore decision.
- Added retry controls for failed Char decisions and preserved existing per-chat Moments records.

## Preserved
- Community feed and its storage remain independent from Moments.
- Existing Char/NPC generated Moments, comments, likes, and chat-scoped persistence remain intact.
- Stable Core, the Stable ESM import pointer, and all Bootstrap files are unchanged.

## Validation
- JavaScript syntax validation and targeted static regression tests.
- Full release manifest/hash verification and existing phone-memory, chat UI, contacts, and manual-update tests run in CI.
