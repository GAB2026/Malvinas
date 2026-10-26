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

Keep automatic Android pinning without a floating touch-lock. During a session the flame must not stop heating; manually unpinning is the user's chosen exit mechanism. Show the supplied three-button unpin illustration under “Cerrar Warmie”, below the duration buttons.

**Why:** After trying the main-screen version, the user chose to remove two-tap stopping because unpinning already closes Warmie. The user also requested removing the successful-pinning status and the paragraph explaining Recents/Back, while retaining the illustration.

**How to apply:** Manual unpinning during heating stops the session and closes Warmie. Timed completion must first end the session, then release its pinning without closing the app; starting another session requests pinning again. Default the duration to 5 minutes and retain an explicit warning when pinning failed. Do not reintroduce flame stopping or a three-second unlock.

## First-relaunch observation
On August 19, 2026, after a background-triggered close, the first relaunch once showed a blank screen; closing and launching again rendered normally.

**Why:** This indicates a remaining WebView startup/recovery race even though the fresh-Activity strategy avoids the earlier persistent corrupted surface.

**How to apply:** Treat a blank first relaunch as unresolved recovery work; future fixes should make the launch gate deterministic rather than relying on a single renderer liveness check.

## Motorola Android 12 compatibility report

Do not assume every reported flashing or corrupted screen follows a screen-off/background transition. The user supplied a video of repeated pale rectangular flashes on a Moto G71 5G running Android 12, and stated that developer options were not enabled. The video also showed the explicit unsuccessful-pinning warning.

**Why:** This is a separate physical-device compatibility report; neither a graphics-driver cause nor a pinning root cause was established.

**How to apply:** Investigate foreground rendering and pinning separately. Preserve the successful behavior on the user's other phone, and do not present developer settings, the heating workload, or background recovery as a confirmed cause without evidence.

The user reported installation failures on a Galaxy S24 FE and a Galaxy A22 5G, while Distancia a Las Malvinas could be installed on those phones. The screenshot identified as the A22 shows Google Play failing to download the regular com.funapp.warm app, NOT the separate diagnostic APK. The user also confirmed that the S24 FE failure was from Google Play. Neither report confirms direct diagnostic-APK installation rejection. The user described both as Android 13; actual OS versions were not verified.

**Why:** These are installation reports, not reproductions of the Motorola rendering problem.

**How to apply:** Keep Play download failure, direct-APK installation rejection, launch failure and post-launch flashing separate. Do not assume the diagnostic APK was tried merely because it was the most recently delivered file, or claim a device-security cause without the actual installer message.

Warmie must not require users to manually install Android System WebView to make the app usable.

**Why:** The user said that requiring this would create a negative experience and users would not do it.

**How to apply:** A WebView update can be a diagnostic check, not the delivered compatibility solution. Investigate app-side fixes rather than treating manual component installation as an acceptable onboarding requirement.

Distribute graphics experiments as a separately installed diagnostic app, not a replacement for the working Google Play app.

**Why:** The user asked to pass an individual APK to the affected tester; changing the production installation or its data would make the comparison riskier.

**How to apply:** Keep experimental render-mode selection outside normal release builds. Compare modes with the same heating algorithms and pinning behavior; drawing-layer changes may still affect performance and do not establish a root cause on their own.
