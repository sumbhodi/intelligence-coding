# Apple accessibility report — DRAFT, ready to send
*Send to: **accessibility@apple.com** (Apple's accessibility team reads this address and replies — it is the channel that reaches humans). Optionally also file in Feedback Assistant (open the Feedback Assistant app → Accessibility) for the formal bug record. Attach or paste the body below.*

---

**Subject: Voice Control and Dictation fail silently with a working Bluetooth microphone — no error shown to an accessibility-dependent user**

I depend on voice input for accessibility. On July 23, 2026, on macOS 26.5.2 (build 25F84), Mac mini (no internal microphone), with a Bluetooth headset (BB 560M) as the only input device, every Apple speech feature failed silently while the microphone itself was demonstrably working.

What I observed:
- Voice Control: enabled, language installed, microphone explicitly selected. Saying "Wake up" produced no response of any kind.
- Dictation: enabled, shortcut set. Start Dictation showed the mic indicator, then typed nothing. No message, no level indication, no error.
- App-level capture (a third-party app with microphone permission) recorded silence.
- At the same time, on the same machine and headset, a raw CoreAudio recording (via the sox `rec` utility) captured my voice clearly — maximum amplitude 0.33, RMS 0.028. The microphone, Bluetooth link, and CoreAudio input path were all working. Only the speech/assistive layer received (or processed) nothing — and reported nothing.

Contributing conditions your engineers may want to reproduce:
- The headset's HFP input registers at 8 kHz, 1 channel.
- A background app (Zoom's capture helper, auto-launched at login, not in any call) held the Bluetooth microphone earlier in the night; the headset's input device also deregistered entirely at one point ("No audio input devices found") until a fresh Bluetooth connect.
- The speech daemons appear to bind their input at launch and not re-evaluate when devices appear later; killing corespeechd/assistantd did not recover it.

The accessibility point, which I ask you to take seriously: **every one of these failures was silent.** For a user who cannot type, an accessibility feature that fails without any error does not merely inconvenience — it effectively mutes them, and it generates no report, so you never learn it happened. A single on-screen message — "Voice Control is not receiving audio from [device]" — with a live input level meter would have turned an hour of distress into a ten-second fix. The people who need these features most are the least able to debug them blind.

Please: add an audible/visible "no audio received" state to Voice Control and Dictation, surfaced automatically when the selected input delivers silence.

A second, independent issue confirmed the same night (this one does not depend on my microphone hardware): **the Dictation trigger itself is a motor-skills gate.** The shortcut requires a double key press within a tight, non-adjustable timing window. I could not press fast enough — and the macOS Accessibility Keyboard's own on-screen keys do not reliably fire it either, meaning your accessibility keyboard cannot trigger your dictation. There is no simple mouse-click trigger on the surface (the Edit-menu item requires precise menu navigation). Requests: (a) adjustable timing for double-press shortcuts, (b) a plain clickable/dwellable Dictation button (menu bar or floating), and (c) guaranteed compatibility between the Accessibility Keyboard's synthetic presses and all accessibility shortcuts.

I can reproduce this and will provide any logs you need.

[Sum's name / Apple ID email here]
