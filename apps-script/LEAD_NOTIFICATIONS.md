# Lead notification rules

## What was supposed to send the completion email

`checkAndNotifyReadyLeads()` in `Code.gs` (via a **5-minute time-driven trigger**,
installable `onLeadSheetEdit`, dashboard sync POSTing `checkLeadNotifications`,
or bots setting `BackgroundStatus` through `addLead` / upsert).

## Why Lee / Jacob stayed at notified = No (Dec 10, 2026)

1. **The new notifier was in the repo but not running in the live sheet** — the
   time-driven trigger on `checkAndNotifyReadyLeads` was never installed (or the
   updated `Code.gs` was never redeployed to the bound Apps Script project).
2. **MailApp daily quota was exhausted overnight** by the legacy
   `"New Room Lead: …"` spam. Even a correct run would fail until quota reset;
   failed sends correctly leave `notified` as `No` / blank so they can retry.

## What was sending early junk emails

Subject **`New Room Lead: <name> (<property>)`** is **not** in this `Code.gs`.
It comes from a **legacy sheet-bound / separate bot trigger** on Leads insert.
Delete that trigger. `/api/webhooks/leads` no longer emails management on ingest.

## Correct behavior

1. **No email** when a lead is first added.
2. **One email** when `BackgroundStatus` is **`Summary Ready`** (already-ready
   rows are backfilled on the next poll).
3. Summary from **Screening Results**; if empty/Pending, use **BackgroundReport**
   + **SocialReport**.
4. Stamp **`notified = Yes`** after a successful send only.
5. Skip empty names and `leeparsonsbusiness@gmail.com` / lodge ops; never add those rows.
6. Reminder checklist + manual **Email Dossier** unchanged.

## After deploy (required)

1. Paste this `Code.gs` into the Apps Script project for
   **test - co living database** → Deploy → New deployment (web app).
2. In the editor, run **`installLeadNotifyTriggers`** once (authorizes + creates
   the 5-min poller and onEdit).
3. Run **`checkAndNotifyReadyLeads`** once to email Lee + Jacob and set
   `notified` → Yes (needs remaining MailApp quota).
4. **Delete** any old trigger that sends `New Room Lead: …`.
5. Optional: run `purgeInternalLeadRows()`.
