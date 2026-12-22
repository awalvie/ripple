# Research: stack, storage and cycle prediction

Date: 2026-12-11. Every claim has a source in the list at the end ([n]).
Text marked **Inference** is our own conclusion, not a fact from a source.

## 1. Boardsesh

- Repo: `github.com/boardsesh/boardsesh` (`marcodejongh/boardsesh` now goes to it). Licence: Apache 2.0 [1][2].
- Web: Next.js app in `packages/web` (with MUI) [3].
- Mobile: Expo / React Native app in `packages/mobile` (Expo SDK 58, `expo-router`, `expo-sqlite`, `expo-notifications`, `react-native-mmkv`) [4].
- History: the first mobile apps used Capacitor around the web app. PR #3175 (June 2026) removed the Capacitor app because "the React Native rewrite (`packages/mobile/`) is now the sole shipper on both app stores" [5].
- Builds: GitHub Actions with fastlane, not EAS cloud. The iOS TestFlight job runs on `runs-on: xcode-27` [6], which is a standard GitHub-hosted macOS runner label [11]. Updates go over the air through a self-hosted Expo update server (xprem) [2].
- Distribution: Apple App Store (with a public TestFlight) and Google Play (`com.boardsesh.app`) [2][7]. The repo has no F-Droid metadata [8].
- Not like Ripple: Boardsesh has a server, accounts, PostHog and Sentry [3][4], and it takes GitHub Sponsors money [2].

## 2. Ship iOS without a Mac

| Option | What you get | Limits |
|---|---|---|
| Expo EAS Build | iOS builds run "on macOS runners hosted in Expo's macOS cloud"; EAS can make and manage certificates and profiles [9] | Free plan: 15 iOS + 15 Android builds, low-priority queue, 45-minute timeout [10] |
| GitHub Actions macOS runners | Standard runners (`macos-15`, `macos-26`, `xcode-27`) [11] | "Free and unlimited on public repositories" [11]. Private repos: $0.062/min for macOS [12] |
| Codemagic | Mac mini M2 machines [13] | Free personal plan: 500 macOS minutes a month, 1 build at a time [13] |
| Local build | Expo local builds and Capacitor both need Xcode [14][15] | **Inference:** Xcode runs only on macOS, so this is not an option on Linux. |

- **Apple fee:** the Apple Developer Program costs 99 USD a year [16]. You need it for App Store and TestFlight. A free account can only install test builds on 3 of your own devices, and they expire after 7 days [17]. **Inference:** the fee is a cost, not income. It does not break the "no money until mid-2027" rule.
- **Seller name:** an individual account shows the developer's legal name as the seller on the App Store [16].
- **EU (DSA):** each developer must state if they are a "trader". A hobbyist who does not plan to make money from an app "may not be a trader". A non-trader gives no public contact details [18].
- **Google Play:** one-time fee of 25 USD [19]. New personal accounts must run a closed test with 12 testers for 14 days before they can publish [20]. All apps must fill in the Health apps form, and "period tracking" is one of its listed features [21].
- **Android sideloading / F-Droid:** from 30 September 2026, Android checks developer verification in some countries, and Google plans to add all countries in 2027 [22]. Open-source stores can register apps, and users can still install unverified apps through an "advanced flow" [23]. "Limited distribution" accounts are free and let hobbyists share an app with up to 50 devices [22].
- **App Store rules for health apps:**
  - Medical apps get "greater scrutiny". Apps must tell users to check with a doctor (1.4.1) [24].
  - Apps must not store personal health data in iCloud (5.1.3(ii)) [24].
  - Every app needs a privacy policy link (5.1.1(i)) [24].
  - For the privacy label, "data that is processed only on device is not 'collected'". So a local-only app can declare "Data Not Collected" [25].
  - HealthKit is not required. Rule 5.1.3 only limits how apps use HealthKit data [24].

## 3. PWA limits

- **Safari 7-day rule:** Safari deletes all data that scripts wrote (IndexedDB, localStorage, Cache) if the user does not interact with the site for 7 days of Safari use [26][27]. Apps added to the Home Screen "have their own counter". Apple calls deletion of their first-party data "a serious bug" [26].
- **Persistent storage:** Safari 17 / iOS 17 support `navigator.storage.persist()`. WebKit grants it based on rules such as "whether the website is opened as a Home Screen Web App" [28]. Chrome grants it with no prompt if the site is installed, bookmarked, can show notifications, or gets a lot of use [29]. Best-effort data can be deleted when storage is low. Persistent data is deleted only by the user [27].
- **Eviction:** when a browser deletes data, it deletes the whole origin at once [27][28].
- **Reminders:** iOS 16.4+ supports Web Push, but only for Home Screen apps and after a user gesture [30]. Web Push needs a push server. The web API for scheduled local notifications (Notification Triggers) was stopped: "development … has ended" [31]. **Inference:** a server-free PWA cannot schedule a reminder that fires when the app is closed, on iOS or Android. Native apps can, with Capacitor Local Notifications [32] or `expo-notifications` [33]. On Android 12+, exact times need the `SCHEDULE_EXACT_ALARM` permission [32].

## 4. On-device storage and backup

- **Web:** IndexedDB, with the limits in section 3. SQLite WASM can store data in OPFS. The `opfs-sahpool` VFS needs no COOP/COEP headers but must run in a Worker. OPFS works in Safari 16.4+, Firefox 111+ and Chromium [34]. **Inference:** OPFS is origin storage, so the same eviction rules apply [27].
- **Capacitor:** the Capacitor docs say localStorage "must be considered transient" and that iOS can evict IndexedDB. Use the Preferences API for small data and SQLite plugins for larger data [35].
- **Expo:** `expo-sqlite` works on Android, iOS and web. On web it uses wa-sqlite and needs wasm config and COOP/COEP headers [36].
- **What other local-only trackers do:**
  - **drip** (GPL-3.0, React Native, Realm): App Store, Play, F-Droid and APK [37]. Optional password, CSV export and import [38].
  - **Ebb** (F-Droid): data stays on the device and is kept out of Android cloud backup. Backup is "a plain, documented file wherever you choose", plus phone-to-phone transfer by QR code. It warns that a lost phone means lost history without a backup [39].
  - **Euki** (GPL-3.0; moving to React Native): "does not collect, and is not capable of collecting, any user information". It has an optional PIN that cannot be recovered and no user export [40][41].
  - **Mensinator** (MIT, Android): JSON export and import, plus import from Clue and Flo [42][43].
  - **Periodical** (GPL-3.0): backup to a file on device storage [44].

## 5. Cycle prediction

**Variability (key facts)**
- Natural Cycles data, 612,613 cycles: mean cycle 29.3 days. Only 13% of cycles were 28 days long. Follicular phase 16.9 days (95% CI 10–30), luteal phase 12.4 days (95% CI 7–17, SD 2.4). Mean variation per user 2.6 ± 2.5 days. The paper says the belief that ovulation happens on day 14 "is not correct" [45][46].
- Clearblue data, 75,981 cycles: 87% of cycles were 23–35 days long, and 52% of users had cycles that varied by 5 or more days. For 28-day cycles, ovulation fell across a spread of 10 days [47].
- Fehring 2006: 42.5% of regular cyclers varied by more than 7 days. Most of the variation is in the follicular phase [48].
- Clue data (Li 2020): 4.9 million cycles. Self-tracked data mixes real cycle changes with missed logging, so drop cycles where the user did not log [49].

**Simple methods in use**
- **drip:**
  - Needs 3 or more complete cycles. Ignores cycles over 99 days.
  - Uses the mean of all cycle lengths and predicts the next 3 periods.
  - Shows a window of ±1 day if the SD is below 1.5, or ±2 days if not. The code says this threshold "is chosen a little arbitrarily".
  - Shows no prediction if the windows would overlap [50][51].
- **Mensinator:** needs 2 or more periods. Uses the mean of the last 5 cycles (a user setting) and shows one date. As an option, it can predict from ovulations the user logs and the mean luteal length [52].
- **Ebb:** shows a range with "how sure it is". With too little history, it uses 28 days and says so [39].
- **Periodical:** uses the Knaus-Ogino calendar method for fertile days [44].
- **A 2016 review of apps** called a prediction accurate only if it used the mean of at least 3 previous cycles and put ovulation 13–15 days before the next period [53].
- **Li 2021 (Clue):** used mean and median as baselines. Their model was better because it handles skipped logging [54].

**Ovulation by calendar is weak**
- Apps put ovulation on the right day in no more than 21% of cycles. The paper says cycle length alone cannot "accurately predict the day of ovulation" [55].
- Only about 30% of women have their whole fertile window inside days 10–17. On every day from 6 to 21, the chance of being fertile is at least 10% [56].

**Inference for Ripple:**
- Use the median or mean of the last 6 or so cycles and leave out obvious outliers.
- Show a range, not one date (for example, ± the SD, at least 1–2 days).
- Show no prediction until there are 2–3 cycles.
- Mark any ovulation estimate as "rough: next period minus about 12–14 days".

**Contraceptive claims: what to avoid**
- US law, 21 CFR 884.5370: a "software application for contraception" is a Class II device. It "provides user-specific fertility information for preventing a pregnancy", uses an algorithm "to distinguish between fertile and non-fertile days", and "provides patient-specific recommendations related to contraception" [57].
- Natural Cycles was the first such device (De Novo DEN170052, 10 Aug 2018). Its indication: "can be used for preventing a pregnancy (contraception)". Typical-use Pearl Index 6.5 [58][59].
- Clue Birth Control (Biowink) was cleared under the same rule (K193330, 18 Feb 2021) [60].
- Google Play needs regulatory details for medical device apps [21]. Apple asks for proof of clearance [24].
- **Inference:** do not use the words "safe days", "non-fertile days", "green/red days", "avoid pregnancy", "birth control" or "contraception" for predictions. Do not say when unprotected sex is OK. Show a clear notice like Periodical's: "It is not recommended to use this calendar to avoid pregnancy!" [44].

## Sources

1. GitHub API, boardsesh/boardsesh repo metadata (licence apache-2.0): https://github.com/boardsesh/boardsesh
2. Boardsesh README: https://github.com/boardsesh/boardsesh/blob/main/README.md
3. `packages/web/package.json`: https://github.com/boardsesh/boardsesh/blob/main/packages/web/package.json
4. `packages/mobile/package.json`: https://github.com/boardsesh/boardsesh/blob/main/packages/mobile/package.json
5. PR #3175 "retire legacy Capacitor app": https://github.com/boardsesh/boardsesh/pull/3175
6. iOS TestFlight workflow: https://github.com/boardsesh/boardsesh/blob/main/.github/workflows/ios-testflight-rn.yml
7. Store links: https://github.com/boardsesh/boardsesh/blob/main/packages/shared/store-links/src/index.ts
8. App store assets README: https://github.com/boardsesh/boardsesh/blob/main/app-stores/README.md
9. EAS Build introduction: https://docs.expo.dev/build/introduction/
10. Expo pricing: https://expo.dev/pricing
11. GitHub-hosted runners: https://docs.github.com/en/actions/reference/runners/github-hosted-runners
12. GitHub Actions billing: https://docs.github.com/en/billing/concepts/product-billing/github-actions
13. Codemagic pricing: https://codemagic.io/pricing/
14. Expo local builds: https://docs.expo.dev/build-reference/local-builds/
15. Capacitor iOS docs: https://capacitorjs.com/docs/ios
16. Apple Developer Program enrollment: https://developer.apple.com/programs/enroll/
17. Apple membership comparison: https://developer.apple.com/support/compare-memberships/
18. Apple DSA trader requirements: https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/
19. Google Play registration fee: https://support.google.com/googleplay/android-developer/answer/6112435
20. Play testing requirements for new personal accounts: https://support.google.com/googleplay/android-developer/answer/14151465
21. Play Health apps declaration: https://support.google.com/googleplay/android-developer/answer/14738291
22. Android developer verification: https://developer.android.com/developer-verification
23. Open-source app registration: https://developer.android.com/developer-verification/guides/open-source-app-registration
24. App Store Review Guidelines (1.4.1, 5.1.1, 5.1.3): https://developer.apple.com/app-store/review/guidelines/
25. Apple App privacy details: https://developer.apple.com/app-store/app-privacy-details/
26. WebKit, Full Third-Party Cookie Blocking and More (7-day cap): https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/
27. MDN, Storage quotas and eviction criteria: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
28. WebKit, Updates to Storage Policy: https://webkit.org/blog/14403/updates-to-storage-policy/
29. web.dev, Persistent storage: https://web.dev/articles/persistent-storage
30. WebKit, Web Push for Web Apps on iOS and iPadOS: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
31. Chrome, Notification Triggers: https://developer.chrome.com/docs/web-platform/notification-triggers
32. Capacitor Local Notifications: https://capacitorjs.com/docs/apis/local-notifications
33. Expo Notifications: https://docs.expo.dev/versions/latest/sdk/notifications/
34. SQLite WASM persistence: https://sqlite.org/wasm/doc/trunk/persistence.md
35. Capacitor storage guide: https://capacitorjs.com/docs/guides/storage
36. Expo SQLite: https://docs.expo.dev/versions/latest/sdk/sqlite/
37. drip README: https://gitlab.com/bloodyhealth/drip/-/blob/main/README.md and `package.json`: https://gitlab.com/bloodyhealth/drip/-/blob/main/package.json
38. drip import/export and password code: https://gitlab.com/bloodyhealth/drip/-/tree/main/src/lib/import-export and https://gitlab.com/bloodyhealth/drip/-/tree/main/src/components/settings/password
39. Ebb on F-Droid: https://f-droid.org/en/packages/com.superdavelab.ebb/
40. Euki Android repo: https://github.com/Euki-Inc/Euki-Android
41. Euki privacy policy: https://eukiapp.org/privacy-policy
42. Mensinator README: https://github.com/EmmaTellblom/Mensinator
43. Mensinator export code: https://github.com/EmmaTellblom/Mensinator/blob/main/app/src/main/java/com/mensinator/app/business/MensinatorExportImport.kt
44. Periodical on F-Droid: https://f-droid.org/en/packages/de.arnowelzel.android.periodical/
45. Bull JR et al. 2019, npj Digital Medicine 2:83, doi:10.1038/s41746-019-0152-7: https://www.nature.com/articles/s41746-019-0152-7
46. Same, full text: https://pmc.ncbi.nlm.nih.gov/articles/PMC6710244/
47. Soumpasis I et al. 2020, Human Reproduction Open, doi:10.1093/hropen/hoaa011: https://pmc.ncbi.nlm.nih.gov/articles/PMC7164578/
48. Fehring RJ et al. 2006, JOGNN, doi:10.1111/j.1552-6909.2006.00051.x: https://pubmed.ncbi.nlm.nih.gov/16700687/
49. Li K et al. 2020, npj Digital Medicine, doi:10.1038/s41746-020-0269-8: https://pmc.ncbi.nlm.nih.gov/articles/PMC7250828/
50. drip `src/lib/cycle.js`: https://gitlab.com/bloodyhealth/drip/-/blob/main/src/lib/cycle.js
51. drip `src/lib/cycle-length.js`: https://gitlab.com/bloodyhealth/drip/-/blob/main/src/lib/cycle-length.js
52. Mensinator `CalculationsHelper.kt` and `PeriodPrediction.kt`: https://github.com/EmmaTellblom/Mensinator/tree/main/app/src/main/java/com/mensinator/app/business
53. Moglia ML et al. 2016, Obstetrics & Gynecology, PMID 27159760: https://pubmed.ncbi.nlm.nih.gov/27159760/
54. Li K et al. 2021, JAMIA, doi:10.1093/jamia/ocab182: https://pmc.ncbi.nlm.nih.gov/articles/PMC8714275/
55. Johnson S et al. 2018, Curr Med Res Opin, PMID 29749274: https://pubmed.ncbi.nlm.nih.gov/29749274/
56. Wilcox AJ et al. 2000, BMJ 321:1259: https://pmc.ncbi.nlm.nih.gov/articles/PMC27529/
57. Federal Register, classification of software application for contraception (21 CFR 884.5370): https://www.govinfo.gov/content/pkg/FR-2019-03-06/html/2019-04028.htm
58. FDA De Novo database, DEN170052: https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/denovo.cfm?ID=DEN170052
59. FDA De Novo decision summary DEN170052: https://www.accessdata.fda.gov/cdrh_docs/reviews/DEN170052.pdf
60. FDA 510(k) K193330, Clue Birth Control: https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K193330
