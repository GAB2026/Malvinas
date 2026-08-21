---
name: usePremium lock mechanism
description: How the duration-button lock works — final confirmed model
---

## Android entitlement rule

On native Android, Premium must always begin as **not granted** after a fresh
WebView launch. Only a current `PURCHASES_QUERIED` or `PURCHASE_SUCCESS` result
from Google Play may unlock the paid tier; a `localStorage` value must never do
so.

**Why:** A purchase can be refunded while Warm is closed. Reusing an old cached
Premium value would keep all duration buttons unlocked if the next Play result
is delayed or missed.

**How to apply:** Keep the browser/dev fallback separate from Android. It may
persist its local shortcut for development, but native Android must query Play
on every launch and resume and treat the query result as the sole authority.

## Duration-lock rule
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

