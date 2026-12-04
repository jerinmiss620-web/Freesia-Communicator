# Freesia Messenger Test v0.3.69

## Contact extraction

- Tag selection is now optional. A blank tag field extracts the complete selected message body; configured tags continue to extract only their inner content.
- The default tag field is blank. Preview labels distinguish full-body mode from tag-only mode, and the preview remains aligned with the content sent to the AI.
- Simulator and multi-character profile extraction now recognizes named people in bios, character lists, profile cards, relationship sheets, and background descriptions. Characters do not need to speak in the selected floor or already interact with User to appear as candidates.
- The extractor no longer filters candidates based on whether the AI considers them suitable for independent messaging; users decide which candidates to adopt.
- If the first pass returns no candidates, the extractor performs a relaxed re-scan. Common Chinese/English candidate field aliases and response list names are also normalized.

## Compatibility and safety

- Original zero-based floor selection, hidden/system/deleted-message exclusions, long-message splitting, and bounded batching remain unchanged.
- Full-body mode sends the selected message body as-is. Tag-only mode continues to exclude text outside the configured tags.
- Test channel only. Stable Core, Remote Loader, and Permanent Bootstrap are unchanged.
