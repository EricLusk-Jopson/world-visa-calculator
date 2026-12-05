---
id: 19
title: "Türkiye: Montenegrin ordinary passports need a visa from 7 December 2026"
recorded: 2026-12-04
effective: 2026-12-07
trigger:
  type: report
  ref: 2026-12-04
evidence:
  - region: Turkiye
    link: mfaVisaInfo
changes:
  - region: turkiye
    path: passportRules.ME
    before: "entitled: 90/180 rolling · 1 note"
    after: "entitled: 90/180 rolling, until 2026-12-06 · 2 notes"
---

## What changed and why

Türkiye ends visa-free entry for Montenegrin ordinary passports: from 7
December 2026 they need a visa. Official passports stay visa-free for 90
days in any 180. Montenegro's visa-free entitlement now ends on 6 December
2026 (a temporal window), so a trip entering on or before that date is
still visa-free and a later one falls through to visa required. A note says
so.

## Evidence

Source-check report 2026-12-04, `mfaVisaInfo` diff. Before: "Montenegro:
Official and Ordinary passport holders are exempt from visa for their
travels up to 90 days within 6 months starting from the first entry date."
Now:

> Montenegro: Holders of official passports are exempt from visa for their
> travels up to 90 days within any 180 days period. Ordinary passport
> holders are required to obtain visa to enter into Türkiye as of 7
> December 2026.

## Checked

Read on the live MFA page and pasted by the maintainer on 2026-12-04.
`lastChanged` and `lastVerified` in `turkiye.ts`, and `mfaVisaInfo`'s
`dateChecked`, set to 2026-12-04.
