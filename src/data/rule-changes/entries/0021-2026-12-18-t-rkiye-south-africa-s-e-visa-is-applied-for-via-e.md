---
id: 21
title: "Türkiye: South Africa's e-Visa is applied for via evisa.gov.tr again"
recorded: 2026-12-18
trigger:
  type: report
  ref: 2026-12-18
evidence:
  - region: Turkiye
    link: mfaVisaInfo
  - region: Turkiye
    link: eVisa
changes:
  - region: turkiye
    path: passportRules.ZA
    before: "entitled: 30 days per visit, 1 condition, e_visa · 1 note"
    after: "entitled: 30 days per visit, 1 condition, e_visa · 1 note (details changed)"
---

## What changed and why

Six weeks after rule change 15 sent South Africa's e-Visa through
dtvgroup.com.tr, the MFA page points back to www.evisa.gov.tr. The e-Visa
portal's own terms for a South African ordinary passport are a
multiple-entry e-Visa, valid 180 days, for stays of up to 30 days, so the
30-day limit and multiple entry stay as they were. The rule's application
link is evisa.gov.tr again, and its note gives the portal's terms and the
reworded official-passport exemption. The dtvgroup.com.tr source
(`eVisaSouthAfrica`) is removed.

## Evidence

Source-check report 2026-12-18, `mfaVisaInfo` diff (the dtvgroup link is
gone from the page). The MFA page now reads:

> South Africa: Official passport holders are exempt from visa up to 30
> days for each entry provided that they do not exceed 90 days in any
> 180-day period. Ordinary passport holders are required to have visa to
> enter Türkiye. Ordinary passport holders may obtain e-visa via the
> website www.evisa.gov.tr.

The e-Visa portal (`eVisa`), South Africa with an ordinary passport: "You
can apply for an Electronic Visa for the Republic of Türkiye", and the
form's response gives regime A2, `visaEntryType` "Multiple Entry",
`residencePeriod` 30, `periodValidity` 180.

## Checked

Both read live by the maintainer on 2026-12-18 (the portal's response
pasted from the browser). `lastChanged` and `lastVerified` in `turkiye.ts`,
and the `mfaVisaInfo` and `eVisaApplication` sources' `dateChecked`, set to
2026-12-18.
