---
name: usePremium lock mechanism
description: How the duration-button lock works — final confirmed model, including Google Play refund behavior
---

## Rule — one free use per duration
`isLocked(mins)` = `!_isPremium && _usedDurations.has(mins)`

All three buttons (5, 10, 15 min) follow the same model:
- Start unlocked (free to use once)
- After one session: `consumeDuration(mins)` → `_usedDurations.add(mins)` → button locks
- Locks permanently until purchase

**Why:** Module-level Set survives all React re-renders and re-mounts.
`isLocked()` reads it directly — zero stale-closure or batching risk.
v3.33 confirmed working on real device.

## Testing
`__resetForTests()` clears `_isPremium` and `_usedDurations`.
Call with `localStorage.clear()` in `beforeEach`.

## Regression recovery
When a real-device lock regression is reported, use the user-confirmed
functional AAB as the behavioral baseline and rebuild that app source with a
new Play version code.

**Why:** Source history can contain several plausible changes, while the tested
binary is the only reliable evidence of the behavior users actually received.

**How to apply:** Compare the app-source files embedded by that baseline with
the current source, restore all meaningful differences together, and keep only
the Android version metadata newer for Play upload eligibility.

## Clean-install diagnosis
When investigating a reported Premium-lock regression, do not attribute it
solely to stale WebView storage if it reproduces after app data and cache are
cleared and the app is reinstalled.

**Why:** A clean installation rules out the local cache and points instead to
the Google Play entitlement response or the in-memory duration-consumption
flow.

**How to apply:** Surface the last Billing response, the current Premium state,
and the recorded free durations together so the device test can identify which
branch failed.

