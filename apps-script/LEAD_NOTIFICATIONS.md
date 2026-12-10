# Lead notification rules

## What was sending early emails

The subject **`New Room Lead: <name> (<property>)`** with body
*"A new lead just hit your Bohemian Oasis dashboard"* is **not** implemented in
this `Code.gs` file. It comes from a **legacy Google Sheet / Apps Script trigger**
(or a separate bot script) that fires when a row is added to the Leads tab.

The Next.js route `/api/webhooks/leads` used to email Lee a dossier immediately
on ingest; that early management email is now removed.

## Correct behavior (this repo)

1. **No email** when a lead is first added (`addLead` / sheet insert).
2. **One email** when `BackgroundStatus` becomes **`Summary Ready`**, via
   `checkAndNotifyReadyLeads()` / `onLeadSheetEdit`.
3. Stamp **`notified = Yes`** after send so it never repeats.
4. **Skip** empty `Full Name` and leads whose Email is
   `leeparsonsbusiness@gmail.com` (or lodge ops). Those rows are purged.
5. Reminder checklist emails and the manual **Email Dossier** button are unchanged.

## After deploy

1. Deploy this Apps Script as the web app.
2. **Triggers → Add Trigger** → function `checkAndNotifyReadyLeads` → time-driven → every 5 minutes.
3. Optional: installable `onEdit` → `onLeadSheetEdit`.
4. **Delete** any old trigger whose code sends `New Room Lead: …`.
5. Run `purgeInternalLeadRows()` once from the editor to clear self-email spam rows.
