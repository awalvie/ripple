# Design

Source: the canvas export in `awalvie/workshop`, folder `ripple/design`, and its `BRIEF.md` and `CONTENT.md`. Tokens are in `web/src/tokens.css`, the only file with raw colours.

## Rules

- Nunito for everything. Pink does the work, plum is for titles. Lilac is follicular, teal is ovulation, mint is luteal, amber is late. Never red.
- Colour is never the only signal: period days are solid circles, expected days pale circles, and likely ovulation and luteal are one band, darker first. Tap a day to read its name.
- The calendar has one outline: the ring of today.
- Cards have 24 px corners, the hero and sheets 28 px. Touch targets are 44 px or more. Text is 13 px or more.
- One main button at the bottom.
- One standout motion: a ripple leaves the wheel when a period is saved. "Reduce motion" turns motion off.
- Copy is as short as it can be: one short sentence under a title, or none. Do not explain what the next tap shows. Words are warm and plain. Say "expected" and "estimate". Never "fertile", "safe", "failed" or "wrong".

## What differs from the canvas

The lead decided these on 2026-12-21 and 2026-12-22. The owner can overrule any of them.

| Screen | Change | Why |
| --- | --- | --- |
| Home | Days of the neighbouring months show and work | The sample period, 30 Nov – 4 Dec, could not be seen or dragged in one view |
| Home | First day and last day buttons on the edit card | Dragging was the only way to set a range. Keyboards could not, and fingers slip |
| Home | On small phones, up and down swipes scroll | The calendar took every touch, so the page could not move |
| Home | Later cycles, and the extra days of an irregular cycle, are half as strong | They are less sure |
| Home | A calendar circle is smaller than its cell | The circles stood too close. See Layout |
| Home | A selected day is solid plum | Its ring looked like the ring of today |
| Home | A drag that starts on a period moves one end of it | It replaced the period, and days were lost |
| Home | A start beside a period adds that one day, and the message names the new range. If a join would fill a free day, Ripple asks | It stored days that the user never gave |
| Home, History, summary | A passed end that Ripple guessed says so ("About 5 days"), and does not count in the average period | A guess looked like a fact |
| Home | While dates are edited, a tap moves the nearer end, a band joins the days, and below laptop width the top card hides | People could not see what they changed |
| Home | A History button beside Settings | Past cycles are the second job of the app |
| Reminders | "Add to calendar" replaces "Allow" | ADR 2 |
| Last period | One "Skip for now", not two links | Both did the same |
| Settings | Usual lengths can be changed | They were fixed after setup |
| Settings | "Restore from a file" | An export with no way back is not a copy |
| Home | "Is this the same period?" has Cancel and names the result | People need a way out |
| Settings | Privacy page | The welcome screen links to it, and the text did not exist |
| Settings, Welcome | No partner or account lines | The brief moves them to a later release |
| All | Dark theme. It follows the device, or the choice in Settings: Auto, Light or Dark | People check this at night, and some want light on a dark device |
| Home | Marks are soft fills. No dashed rings, and no ring with a dot for ovulation | The owner did not like the outlines, and too many rings hid today |
| Home | The follicular phase is lilac, not pink | It looked like the period |
| All | The dark theme is plum, not brown, with a clearer teal | It looked muddy |
| All | Two columns from 860 px | The month sits beside the answer |
| Home | The hero says "17 days until your period" and the date, no more. The phase is in the wheel, and an arrow shows that the card opens | "When?" is the question people open the app with |
| Home | "Period ended today" shows how long it lasted, and offers "Period still going" | The tap seemed to do nothing |
| Home | A tap on the hero opens a sheet with the dates of each phase, the next three periods and how Ripple worked them out | It replaces the ovulation and luteal cards in `CONTENT.md`, which crowded Home |
| Home, late | The title is "Expected Wed 9 Dec", then the user's own range | The canvas said "late" three times and never gave the date |
| Home, due | The wheel says "Due today" and lights no phase | It said "Day 28 of 28" for two days |
| Home | "Period still going", not "Still going" | Alone on a button, the short form is not clear |
| Home | In another month, the bottom button is "Back to today" | "Period started today" is not about that month |
| Home | The key lists only marks in this month | |
| Reminders | The question waits 1.1 s after the first save, and comes only if there is a date to add | The sheet hid the ripple, and the button could do nothing |
| Settings | A reminder that is on says "Not in your calendar" until the file is saved | The switch promised too much |
| History | A bar for each cycle. The cycle on a row starts with that period; on the canvas it was the one before | Bars show how regular the cycles are, and the row matches its bar |
| History | One bar for the usual cycle, not two large numbers | It is also the key to the bars below |
| History | "Share": a summary, the text a doctor asks for, shown before it is sent | |
| Welcome | Rings around the mark, not a pale circle. One sentence, not three ticks | The ripple is ours. The sentence says what the app does |
| Settings | "Delete all data", and the alert offers an export first | It had two names, and there is no way back |
| Settings | The date of the last exported copy | The export is the only copy |
| Settings, Welcome | "Add to Home Screen". iPhones get the steps, and a warning that the new app starts empty | Safari deletes the data of a site after 7 days without use |

## Apple's guidelines

Ripple is a web app, but on an iPhone it should feel like the other apps. Source: Apple's Human Interface Guidelines.

- Text sizes are in `rem`. On iPhone and iPad they follow the Text Size setting. Rows must wrap, not cut words. Try 17, 23 and 28 px on `html`.
- Home has a large title. The screens after it have a small title in the middle, with Back on the left.
- Back goes back in the browser history (`web/src/lib/nav.ts`), so the edge swipe and the button agree. Do not link to the screen before.
- A sheet has a grabber and a close button. A swipe down closes it. An alert does not close without an answer.
- In an alert, Cancel is never the main button. Two answers sit side by side, Cancel first. In a stack, Cancel is last. The button that deletes is never the main button.
- Switches and the theme choice look like the iOS ones. Lines between rows start where the text starts.
- The status bar takes the colour of the screen. Content stays clear of the notch.
- "Increase Contrast" and "Reduce Motion" on the device work.
- Not followed: Nunito instead of San Francisco, no red for delete, and no slide between screens, because Safari already draws one for the edge swipe.

## Layout

- Space goes in steps of 4 px. Small gaps inside a group, larger ones between groups.
- Calendar circles and rows grow with the screen, so the gap across and the gap down stay close: about 8 to 16 px. A row is never under 44 px. Sizes are `--mark` and `--row` in `Calendar.svelte`.
- A band lines up with the circles above and below it. Where it goes on in the next week, its end is square.
- Titles and buttons have weight 700, labels 600, the rest 500. If all text is heavy, nothing stands out.
- In a sheet, text is one group and the buttons are another.
- Under 380 px wide, the bottom buttons stack. The wheel gets smaller on narrow phones. Under 300 px (strong zoom), the words go under it.
- Phones on their side use the two columns.
- On wide screens, every screen starts at the same height. Do not centre: the page then jumps when a card changes size.
- Hover styles go in `@media (hover: hover)`. Without it, a button keeps its pressed look after a tap.
- A sheet that closes lets taps through while it fades. A tap outside closes a sheet, but not an alert.
- When a control goes away, the focus goes to what opened it, or to the main button. Use `settle()` in `web/src/lib/focus.ts`.

## The iPhone app

The same design, with these differences. The lead decided them on 2026-12-22, except where it says the owner.

- Home has no title. People know which app they opened, and the calendar gets the room. The owner suggested it.
- A drag across starts a period at once. An up or down swipe scrolls the page. After a short rest, a finger can drag in any direction.
- The phone gives a small tick for each day the drag crosses.
- Questions are the iPhone's own alerts.
