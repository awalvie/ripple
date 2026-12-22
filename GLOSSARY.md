# Glossary

- **Day**: a local calendar date with no time. In code, the number of days since 1 January 1970. Never a `Date`.
- **Period**: a run of days with a start and an end, logged by the user.
- **Guessed end**: the end Ripple fills in when the user gives only the start (`auto`). It can be after today. The app shows those days as expected. A period with a guessed end of today or later still runs, also after it is joined to another one.
- **Cycle**: the days from one period's start to the next one's start. It belongs to the period that starts it.
- **Summary**: the user's dates and averages as plain text, to share with a doctor or nurse.
- **Copy**: an exported file with all the user's data.
- **Usual lengths**: the period and cycle lengths the user gives. Ripple uses them until it knows two cycles, or when "Learn from my history" is off.
- **Estimate**: a prediction made from the usual lengths.
- **Next start**: the last start plus the cycle length.
- **Phase**: menstrual, follicular, ovulation or luteal.
- **Likely ovulation**: three days around the day 14 days before the next start. Never "fertile days" or "safe days".
- **Late**: 1 to 10 days past the next start with no period logged. Dates do not move.
- **Stale**: more than 10 days past the next start. Ripple stops counting and predicting.
- **Draft**: the range being dragged or edited, before Save.
