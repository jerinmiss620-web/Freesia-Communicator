# Freesia Messenger v0.3.75 · Test

## Fixed

- Connection Profile discovery now reads the stored Connection Manager profile collection and includes both supported categories: Chat Completion and Text Completion. The settings selector groups them separately but treats both as API connection configurations.
- Model-list requests are routed by each selected profile's own API map. Text Completion profiles use their saved server URL and API type; they never borrow the Tavern's current Text Completion server URL.
- Profile Secret Vault IDs are checked against the provider-specific key slot before model discovery and generation. A mismatched or stale ID can only fall back to the active key in the expected provider slot; a key from another provider is never sent.
- The resolved secret ID is passed as a per-request override to ConnectionManagerRequestService. The saved Tavern profile and Tavern-wide API settings are not modified.
- When a profile's saved secret ID is mismatched, the settings status explains the fallback or reports that no safe provider key is available.

## Preserved

- Existing Tavern Connection Profiles are not rewritten and do not need to be re-created or re-saved.
- Messenger-owned custom API configurations and their Secret Vault isolation remain unchanged.
- Gemini AI Studio reverse-proxy handling is not folded into the generic profile path.
- Stable Core v0.3.70, Stable pointer, Remote Loader 0.1.9, and Permanent Bootstrap 1.0.8 remain unchanged.

## Validation

- Regression coverage for discovery of both Chat Completion and Text Completion profiles from the stored profile collection.
- Regression coverage for the Chat Completion and Text Completion model-status routes, including per-request secret overrides and no global-server fallback.
- Secret Vault tests for correct provider IDs, cross-provider IDs, stale IDs, missing active keys, empty IDs, and Secret Vault read failures.
- Generation checks ensure the resolved secret ID is passed through the request override without mutating the stored profile.
