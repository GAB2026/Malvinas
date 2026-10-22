---
name: Warm screen-off behavior
description: Product decision for handling unreliable WebView GPU texture recovery after screen-off or backgrounding.
---

## Product rule

Warm sessions are foreground-only: a screen-off or actual Activity stop ends
the session, and the next launch starts with a fresh native Activity and WebView
rather than trying to resume the prior surface.

**Why:** Hardware-accelerated WebViews on some Android/OEM combinations can
return from screen-off with colored GPU texture corruption. Static artwork,
software layers, dynamic layer switching, renderer reloads, and native overlays
did not provide a trustworthy recovery path. A clean restart is preferable to
showing a visibly broken therapy screen.

**How to apply:** Stop the session before the Activity is discarded. Do not
force-kill the process. Use the actual Activity stop rather than
`onUserLeaveHint()`—that callback was not reliable for app-switching on the
tested device. Preserve exceptions for transient system flows such as Google
Play Billing; they must not be mistaken for the user abandoning Warm. Normal GPU
animation is acceptable because Warm does not resume the old WebView after a
true exit.

## Accidental touch during normal use

Warmie is used with the screen side resting against the body during an active heating session. Skin contact can generate accidental touches or navigation gestures; disabling auto-rotation did not prevent the reported exits.

**Why:** The user reported this as a normal-use interruption, not an intentional app exit.

**How to apply:** Consider an explicit session touch-lock and system-navigation protection for this use case. Do not equate a touch-lock with permission to heat indefinitely in the background or bypass Android thermal protections.

## Session pinning decision

Request Android screen pinning automatically when a session is started, not through a separate opt-in button. Wait for the system prompt before starting the heating workload. Release only pinning initiated by Warmie when the session ends; preserve manually initiated pinning.

**Why:** The user requested automatic protection against navigation caused by skin contact, with automatic release after the selected session ends. Android confirmation cannot be bypassed on personal devices.

**How to apply:** If pinning is declined or unavailable, say clearly that navigation remains unprotected. The user chose to test pinning; this does not approve background or screen-off heating. Follow the updated main-screen interaction decision below rather than restoring the touch-lock overlay.

## Confirmed pinning on a physical phone

The user confirmed that automatic pinning prevented accidental entry into Android Recents during skin contact. On the tested three-button navigation setup, unpinning requires holding Recents and Back together.

**Why:** This was confirmed in a physical-device test; the same test reported that the app's three-second touch-unlock button did not work.

**How to apply:** Preserve the successful system-navigation protection. Treat the touch-lock as a separate, unresolved interaction; do not claim it was validated or that Android's own pinning dialog can be customized.

## Main-screen interaction decision

Keep automatic Android pinning, but remove the floating touch-lock for the user's next physical-device trial. Keep the main screen accessible with the existing two-tap flame stop, and show the supplied three-button unpin illustration under “Cerrar Warmie”.

**Why:** After confirming pinning works, the user explicitly chose to evaluate whether two-tap stopping provides enough protection without the additional floating card. This is a trial, not proof that accidental double taps are impossible.

**How to apply:** Preserve the heating implementation and automatic end-of-session unpinning. Do not reintroduce a three-second unlock or claim skin contact cannot stop a session; distinguish three-button instructions from gesture navigation.

## First-relaunch observation
On August 19, 2026, after a background-triggered close, the first relaunch once showed a blank screen; closing and launching again rendered normally.

**Why:** This indicates a remaining WebView startup/recovery race even though the fresh-Activity strategy avoids the earlier persistent corrupted surface.

**How to apply:** Treat a blank first relaunch as unresolved recovery work; future fixes should make the launch gate deterministic rather than relying on a single renderer liveness check.
