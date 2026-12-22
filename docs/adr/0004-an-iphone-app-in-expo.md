# 4. An iPhone app in Expo

2026-12-22. The owner chose Expo. The lead decided the rest. Follows ADR 3.

Ripple gets an iPhone app, written in React Native with Expo, in `mobile/`.

- **iPhone first.** One platform to design and test. Nothing in the code should block Android later.
- **Not Capacitor.** It would keep the present screens, but the owner wants the feel of an iPhone app. Boardsesh, a similar project, went from Capacitor to Expo.
- **The rules are shared.** Both apps use `web/src/lib/`. The screens are written again.
- **The web app stays** until the iPhone app does everything it does. Then the owner decides.
- **Data stays on the phone** (ADR 1). It moves from the web app with "Export my data" and "Restore from a file".
- **Real notifications** will replace the calendar file (ADR 2) in this app only.

**Cost:** two sets of screens to keep. An app that stays on the phone needs a Mac to build it, and TestFlight and the App Store need Apple's yearly fee. Until the owner pays it, the app runs in Expo Go, and only while this project serves it.
