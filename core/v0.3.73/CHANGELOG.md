# Freesia Messenger v0.3.73 · Test

## API source and model selection
- Added a separate model selector for the Tavern's active Chat Completion / Text Completion API.
- Reads the active provider's model options from Tavern's existing model selectors and can refresh the model catalog through the matching Tavern status endpoint.
- Selecting a model overrides only Messenger requests. It does not change the Tavern's active model, API source, preset, or global settings.
- Saved SillyTavern Connection Profiles can now refresh their own model catalog. Their stored model remains the default; a Messenger-only model override can be entered manually.
- The default remains "Follow Tavern's current API and model".

## Messenger-owned custom API profiles
- Added create, save, select, edit, and delete controls for custom API configurations.
- Custom configurations store a name, OpenAI-compatible Chat Completion Base URL, model ID, and Secret Vault secret ID.
- Custom model lists can be read from the provider's models endpoint; model IDs can also be entered manually.
- API keys are written to SillyTavern's Secret Vault. Messenger local storage contains only the secret ID and non-secret configuration metadata; API key text is never persisted there.
- The Secret Vault's previously active custom API key is restored after writing a Messenger-owned secret. An explicit empty secret ID is used for keyless custom endpoints to prevent accidental fallback to Tavern's active key.
- Manual custom API currently supports OpenAI-compatible Chat Completion endpoints. Existing Tavern Connection Profiles continue to support their supported Chat Completion and Text Completion types.

## Preserved
- The default Tavern API path continues to use the existing generateRaw flow.
- Stable Core v0.3.70, the Stable ESM import pointer, and Permanent Bootstrap 1.0.8 are unchanged.
- Existing User Moments and Char comment/ignore behavior from v0.3.72 are unchanged.

## Validation
- Added model catalog, source-isolation, Secret Vault, and custom API configuration regression checks.
- Added the new test to both repository CI workflows.
- JavaScript syntax and immutable release hash/byte-length metadata are checked in CI.
