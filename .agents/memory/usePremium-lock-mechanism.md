---
name: usePremium lock mechanism
description: How the duration-button lock works — final confirmed model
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

