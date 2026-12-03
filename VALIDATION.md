# Validation

## Active Stable GitHub ESM Import Core

| Item | Value |
|---|---|
| Current Stable Core | **v0.3.60** |
| Current Test Core | **v0.3.61** |
| Remote Loader | **v0.1.9** |
| Permanent Bootstrap | **1.0.8** |
| Immutable Stable source | `core/v0.3.60/Freesia-Messenger.js` |
| Immutable Test source | `core/v0.3.61/Freesia-Messenger.js` |
| Current ESM alias | `core/current/Freesia-Messenger-ESM.js` |
| Stable importer | `install/Freesia-Messenger-GitHub-ESM-Import-v0.3.60.json` |
| Original ESM script ID | `6ba49b66-ace8-4db4-acbd-292b6dde4ced` |
| Immutable source commit | `f533df3e7bb3524b917a2ad4fb0e5b97d2090961` |
| Stable SHA-256 | `c0987060ddd4e7fed2bf55fa2f4d0815165a8acdec3d7826a14ae63d60fab35b` |
| Test SHA-256 | `6f5bc01e454675b8c763f7e005a2a18a132c78ae220fc0c2a4ae14b58b60121a` |
| UTF-8 byte length (each source) | `454125` |

## Update-channel behavior

- The folded 「软件更新」 section exposes a Stable / Test selector on both Stable v0.3.60 and Test v0.3.61.
- The selector reads the active channel from Remote Loader `getInfo()` and switches through `setChannel()`; the preference is stored separately in each Tavern host's localStorage.
- Switching channel triggers a remote manifest check. The 「立即检查更新」 action can manually check and install the selected channel through the existing Remote Loader.
- Switching from a newer Test version to an older Stable version requires the Loader's explicit channel-switch confirmation; source SHA-256 validation and Last Known Good / Previous rollback remain in force.
- Manual update remains available on older Loaders that implement `checkRemote()`, `getInfo()`, and `loadRemote()`, even if they do not yet implement `setChannel()`. In that case only the selector is disabled and the panel asks for Remote Loader 0.1.9.
- A static ESM-only installation without Permanent Bootstrap / Remote Loader displays the selector as unavailable; it does not bypass the verified update chain.
- Test v0.3.61 keeps the ten-entry adoptable-release cap and retains TT v0.3.52, Stable v0.3.60, previous Test v0.3.59, and pinned legacy v0.3.41 / v0.3.42 records.

## Repository-side validation

- The current ESM alias must be byte-for-byte identical to the immutable Stable v0.3.60 source.
- Both release manifests pin immutable source URLs, Commit IDs, SHA-256 values and UTF-8 byte lengths.
- Core API versions, visible labels and startup logs must match their respective release manifests.
- The Stable importer preserves the original script ID and contains exactly one static ES Module import to the existing ESM alias.
- Both channel snapshots expose the same channel selector, manual update control and Loader-state status; the Stable / Test difference is the immutable Core version marker.
- Loader state listeners are removed when the Core instance is destroyed.
- Existing business storage keys, chat metadata, contacts and private-chat data remain compatible with the previous Stable baseline.
- Permanent Bootstrap 1.0.8, Remote Loader 0.1.9 source files, install package contents and IDs are unchanged.
- CI checks JavaScript syntax, contacts and chat regressions, Stable ESM alias integrity, channel selection, old-Loader manual-update fallback, both manifest hashes, adoptable-release limits and the actual Stable CDN response.

## CDN delivery

The main-branch release workflow purges jsDelivr when needed and checks the actual `testingcf.jsdelivr.net` response for the expected Core version and the established chat UI controls. Repository merge alone is not proof of CDN delivery; the Stable release is considered delivered only after the post-merge workflow passes.

## Device validation status

Repository and CDN checks are not a substitute for testing in the actual Tavern environment. Confirm on ST / TT and iOS where available:

- Stable / Test selector shows the saved channel on each host.
- Switching to Test checks Test v0.3.61; switching to Stable checks Stable v0.3.60.
- Manual update still works if the Loader is present but channel-switch support is absent.
- The selected channel persists after refreshing or restarting the Tavern host.
- Existing private conversations and saved contact data remain available.

Do not describe device checks as passed until they have been performed.
