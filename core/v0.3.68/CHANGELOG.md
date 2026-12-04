# Freesia Messenger Test v0.3.68

## Contacts extraction usability

- Preview now displays only text extracted from the selected tags; untagged surrounding text and the full raw message are no longer shown in the preview.
- Reduce Contacts page section-heading size from 25px to 18px.
- Add an expandable details row to each extracted contact candidate, allowing the full identity, personality, relationship, communication habits, and special notes to be inspected before selecting and adding contacts.
- Keep candidate selection separate from the expand/collapse control; users can inspect results without adding them to the contact list.

## Compatibility

- Test channel only. Stable Core, Remote Loader, and Permanent Bootstrap are unchanged.
- Preserve zero-based floor numbers, tag extraction rules, and bounded long-message batching.
