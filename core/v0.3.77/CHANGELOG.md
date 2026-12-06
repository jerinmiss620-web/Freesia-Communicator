# Freesia Messenger v0.3.77 · Test

## TauriTavern 2.4.0 Connection Manager compatibility

- Read both `extensionSettings.connectionManager.profiles` and `extensionSettings.connectionManager.modelTargets`.
- Recognize TauriTavern `LlmModelTarget` records (`kind: tauritavern.modelTarget`) as a separate item kind; persist the selected kind independently from the item ID so saved model targets remain selected after a reload.
- Do not pass a saved model target to `ConnectionManagerRequestService.sendRequest`: that service resolves IDs only from the Connection Profiles collection.
- Check the selected profile against the host's actual request-service capabilities before using `sendRequest`. TauriTavern 2.4.0 exposes Chat Completion only; Text Completion profiles must not be sent through that service.
- Route unsupported profile kinds through the corresponding `ChatCompletionService.processRequest` or `TextCompletionService.processRequest` adapter when the host exposes it. Never silently borrow the Tavern's current API, endpoint, or Secret Vault key.
- Preserve model-target `secretRef` and `adapterHints` in status and generation requests, including provider-specific Secret Vault IDs and supported custom endpoint options.

## Settings and state safety

- Keep API settings in the iPhone-style hierarchy: concise overview, independent source/profile/model/custom-API detail pages, and right-aligned Toggle rows for direct switches.
- If the host temporarily cannot expose the saved connection list, preserve the selected item ID and item kind. Do not silently reset the source to the Tavern's current API or clear the model override.
- Keep model catalogs isolated by source, item kind, item ID, endpoint, secret reference, and adapter hints; discard late responses after a selection change.

## Validation scope

- Add regression coverage for TauriTavern's OpenAI-only request-service capability contract, Chat/Text fallback routing, separate model-target discovery/selection, and model-target adapter/secret fields.
- Stable Core v0.3.70, Stable ESM entry, Remote Loader, and Permanent Bootstrap are unchanged.
- Source-level compatibility checks do not replace ST / TT iOS device validation.
