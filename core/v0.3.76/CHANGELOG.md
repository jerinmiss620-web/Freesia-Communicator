# Freesia Messenger v0.3.76 · Test

## Connection Profile discovery

- Read saved profiles directly from `extensionSettings.connectionManager.profiles`, with compatibility for the legacy `extension_settings.connection_manager.profiles` alias.
- Keep Chat Completion and Text Completion profile discovery independent from `ConnectionManagerRequestService.sendRequest`.
- Retain a compatibility fallback to `getSupportedProfiles()` when the saved collection is not exposed; this fallback does not require `sendRequest`.
- Keep unsupported API types and profiles without a host API-map entry visible as separate diagnostics instead of silently dropping the entire catalog.

## Model catalog and request compatibility

- Read model catalogs through the selected profile's own API type, endpoint and Secret Vault provider slot.
- Prefer `ConnectionManagerRequestService.sendRequest` when available and enabled.
- If that transport is unavailable, route Chat Completion profiles through `ChatCompletionService.processRequest` and Text Completion profiles through `TextCompletionService.processRequest`.
- Preserve the selected profile's endpoint, model, preset, proxy and resolved Secret Vault key. Text Completion never borrows the Tavern's current global server URL.
- Do not silently switch a missing or incompatible saved profile to the Tavern's current API.
- Keep model catalog refresh independent from the generation request transport; stale responses are discarded after the user changes the selected source.

## iPhone-style Settings UI

- Replace the crowded API block on the main Settings page with a concise **API 与模型** navigation row.
- Add separate pages for API source, saved Connection Profiles, model selection and custom API configuration.
- Move the model selector, manual model ID, Base URL, API Key and saved custom-configuration selector off the main Settings page.
- Use grouped rows, right chevrons and selected-state checks; direct enable/disable settings use right-side Toggle controls.
- Keep the API Key in Tavern Secret Vault; Messenger stores only the Secret ID.

## Preserved

- Default behavior continues to follow the Tavern's current API and model.
- Selecting a saved profile or custom API does not mutate Tavern-global API settings.
- Stable Core v0.3.70, the Stable pointer, Remote Loader v0.1.9 and Permanent Bootstrap 1.0.8 are unchanged.

## Validation

- Regression tests cover saved-profile discovery without `sendRequest`, the legacy `getSupportedProfiles()` fallback, Chat/Text native request fallbacks, profile-specific model catalog refresh and iPhone-style Settings navigation.
- Repository CI and syntax checks are required before promotion.
- Actual ST / TT runtime checks remain mandatory; this release is not declared device-verified until both hosts are tested.
