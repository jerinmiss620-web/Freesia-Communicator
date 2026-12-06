# Freesia Messenger v0.3.74 · Test

## Fixed
- Model-catalog refresh now captures the API source, selected Connection Profile/custom-config ID, and a non-secret endpoint fingerprint before starting a request.
- If the user changes API source, profile, custom configuration, endpoint, or Secret Vault key while a model-list request is in flight, its late response is discarded. It cannot populate another configuration's catalog, overwrite the new selection's status, or persist stale results.
- Custom API save/delete and model-catalog refresh are mutually exclusive. A refresh cannot run while Secret Vault writes are rotating the active custom-key selection, and a custom configuration cannot be changed or deleted while its catalog is being fetched.
- Existing custom API endpoint/key identity checks continue to invalidate stale model catalogs after edits.

## Preserved
- The default remains the Tavern's current API and model.
- Connection Profiles and Messenger-owned custom APIs continue to use independent request paths; the Tavern's global API, model, and preset are not switched.
- Custom API keys remain in SillyTavern Secret Vault. Local storage contains only the secret ID and non-secret configuration metadata.
- Stable Core v0.3.70, Stable ESM pointer, Remote Loader 0.1.9, and Permanent Bootstrap 1.0.8 are unchanged.
- Existing User Moments, comments, and ignore behavior are unchanged.

## Validation
- Added a deferred-request regression test that switches from custom API A to B before A's model response resolves, and verifies that neither configuration receives the wrong model list.
- Added mutual-exclusion checks for model discovery versus Secret Vault writes.
- Added Secret Vault deletion checks proving that deleting a Messenger-owned secret does not remove or deactivate the Tavern's active custom API key.
- CI continues to verify model selectors, API status routing, rollback, JavaScript syntax, release SHA-256, UTF-8 byte length, Test rollback metadata, and Stable pointer invariance.
