# 2. Reminders go in the phone's calendar

2026-12-21. Decided by the lead. Replaces the local notifications in the design.

A web page cannot schedule a notification for a time when it is closed, and Web Push needs a server that knows the dates. An "Allow" button would promise something that never happens.

So Ripple makes a calendar file with the two reminders. Each has an alert at 9:00. The text has no health detail unless the user turns on "Show details". Each reminder keeps the same id, so a calendar that supports this moves the old event and does not add a new one.

**Cost:** the calendar does not follow the app. When the dates change, Home shows "Reminders changed" with an "Update" button.

A native app can use real notifications. `web/src/lib/reminders.ts` already gives it the days and the text.
