# Freesia Messenger v0.3.73 · Test

## API source and model selection
- Added a separate model selector for the Tavern's active Chat Completion / Text Completion API.
- Reads SillyTavern's existing provider model controls, including HTML select options, custom model inputs, and linked datalists.
- Covers the provider model controls used by current Chat Completion and Text Completion settings, including Azure OpenAI and Hugging Face's fixed `tgi` model.
- Model lists can be refreshed through SillyTavern's backend status endpoints where supported. If a provider does not expose a model-list endpoint, Messenger retains loaded UI options and cached models; users can still enter a model ID manually.
- Model caches are keyed by API source and a non-secret fingerprint of the selected endpoint/profile, preventing lists from leaking across profiles or endpoint changes.
- Selecting a model overrides only Messenger requests. It does not change the Tavern's active API, model, preset, or global settings.
- The default remains "Follow Tavern's current API and model".

## Messenger-owned custom API profiles
- Added create, save, select, edit, and delete controls for custom API configurations.
- Custom configurations store a name, OpenAI-compatible Chat Completion Base URL, model ID, and Secret Vault secret ID.
- Custom model lists can be read from the provider's models endpoint; model IDs can also be entered manually.
- API keys are written to SillyTavern's Secret Vault. Messenger local storage contains only the Secret Vault ID and non-secret configuration metadata; API key text is never persisted there.
- Secret Vault writes restore the previously active Tavern custom API key. A dedicated empty secret ID is used for keyless custom endpoints so they cannot inherit the Tavern's active custom API key.
- Failed Secret Vault writes attempt rollback; deleting a custom config preserves a secret that is still the Tavern's active key.
- Manual custom API currently supports OpenAI-compatible Chat Completion endpoints. Existing Tavern Connection Profiles continue to support their supported Chat Completion and Text Completion types.

## Fixed
- Profile Text Completion model discovery now fails clearly when the profile has no API URL instead of borrowing the Tavern's current server URL.
- Changing a custom API Base URL or Secret Vault key invalidates its previous model catalog.
- Independent Messenger requests now listen to the host's generation-stop event and preserve the selected OpenAI preset for custom API calls.

## Preserved
- Default API behavior continues to use the existing `generateRaw` path.
- Stable Core v0.3.70, the Stable ESM import pointer, Remote Loader, and Permanent Bootstrap files are unchanged.
- Existing User Moments and Char comment/ignore behavior from v0.3.72 are unchanged.

## Validation
- Added targeted model-control, model-cache identity, API status routing, Secret Vault isolation, and rollback regression checks to the repository validation workflows.
- The regression harness exercises Chat Completion selects, custom model datalists, Text Completion datalists, Connection Profile routing, custom API routing, keyless API isolation, and failed key-rotation rollback.
- JavaScript syntax, release manifest SHA-256, UTF-8 byte length, Test channel metadata, and Stable pointer invariance are checked by the repository validation scripts.
