# Test v0.3.43 · Contacts home and compact message bubbles

- Added a first-class **联系人 / Contacts** home app alongside 消息、动态、订阅、社区.
- Added manual contact creation, AI-assisted candidate extraction (explicit invocation), candidate selection, and editable compact profiles.
- Compact profile fields: name, identity, personality, relationship, communication style, special restrictions. Source documents remain authoritative; unknown data stays blank.
- Added independent per-contact private messages stored in a **new chat-metadata key**, preserving the legacy main-character conversation.
- Each contact reply uses the selected contact as the **single speaking identity**, while continuing to consult original character card, triggered world info, and recent story context. Contact records do not silently merge across chats.
- Prevented cross-contact reply writes after navigation; proactive generation never contacts new identities without an opt-in.
- Chat changes invalidate ongoing AI extraction and reset contact navigation.
- Refined mobile private-chat lateral space: app content 8px each side, stream 4px each side, message bubble width limits 95% (character) / 94% (User). Main send, stop, and scroll-bottom button surfaces remain unchanged.
- Added contacts source module and regression checks.

## Release boundaries
- **Test Core only**: v0.3.43.
- Stable Core v0.3.38, Stable Loader 0.1.9, Permanent Bootstrap 1.0.8 and their installed bytes and URLs are unchanged.
- AI generation incurs API usage only when the user selects "AI 提取人物".
- Production/mobile interaction must still be verified in ST and TT 2.4 before Stable promotion.
