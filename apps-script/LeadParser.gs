/**
 * BOL Lead Parser — install this Apps Script project under leeparsonsbol@gmail.com ONLY.
 * Scans that inbox for room leads and POSTs them into the house dashboard pipeline
 * (Apps Script backend action "addLead"). Pipeline order is enforced downstream:
 * New Lead -> manager claims -> tour -> approve -> application/background check.
 *
 * Setup (one time, signed in as leeparsonsbol@gmail.com):
 *   1. script.google.com -> New project -> paste this file -> name it "BOL Lead Parser".
 *   2. Run installLeadParserTrigger() once and approve the Gmail permissions.
 *   3. Run processBolLeads() once to test; check Executions log.
 * To stop it: run removeLeadParserTriggers().
 */
var DASHBOARD_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwp7wKLlfP6Hnc-kEW5Whu2sMruJ8n5VJzWgUH3SJd2zLsDvID_JuYosO5pYizkvC8PoQ/exec';
var PROCESSED_LABEL = 'lead-parser/processed';
var SKIP_LABEL = 'lead-parser/skipped';
// Allowlisted lead sources only. Direct mail must also match lead keywords below.
var SEARCH_QUERY = '(in:inbox OR in:spam) newer_than:14d -label:' + PROCESSED_LABEL + ' -label:' + SKIP_LABEL +
  ' (from:(spareroom.com OR craigslist.org) OR subject:(room OR rent OR tour OR "move in" OR bunk OR housing))';

function installLeadParserTrigger() {
  removeLeadParserTriggers();
  ScriptApp.newTrigger('processBolLeadsV2').timeBased().everyMinutes(5).create();
  Logger.log('BOL lead parser trigger installed (every 5 minutes).');
}

function removeLeadParserTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'processBolLeads' || t.getHandlerFunction() === 'processBolLeadsV2') ScriptApp.deleteTrigger(t);
  });
}

function processBolLeads() {
  var processed = getOrCreateLabel_(PROCESSED_LABEL);
  var skipped = getOrCreateLabel_(SKIP_LABEL);
  var threads = GmailApp.search(SEARCH_QUERY, 0, 25);
  var added = 0, dupes = 0, skips = 0;
  threads.forEach(function (thread) {
    var msg = thread.getMessages()[thread.getMessages().length - 1];
    var lead = parseLeadMessage_(msg);
    if (!lead) { thread.addLabel(skipped); skips++; return; }
    var res = postLead_(lead);
    if (res && res.status === 'success') {
      thread.addLabel(processed);
      if (res.duplicate) dupes++; else { added++; alertManagersNewLead_(lead); }
    } else if (res && /internal management email/i.test(String(res.error || ''))) {
      thread.addLabel(skipped); skips++;
      Logger.log('Lead skipped by backend (internal email), labeled skipped.');
    } else {
      Logger.log('Lead POST failed, will retry next run: ' + JSON.stringify(res));
    }
  });
  Logger.log('BOL leads: added=' + added + ' duplicates=' + dupes + ' skipped=' + skips);
}

function parseLeadMessage_(msg) {
  var from = msg.getFrom() || '';
  var subject = msg.getSubject() || '';
  var body = (msg.getPlainBody() || '').slice(0, 6000);
  var hay = (subject + '\n' + body).toLowerCase();
  // Hard exclusions: platform digests/marketing, internal mail, our own notifications.
  if (/team@spareroom\.com|noreply|no-reply|newsletter|saved search|new listings|digest/.test(from.toLowerCase() + ' ' + hay.slice(0, 400))) return null;
  if (/leeparsonsbusiness@gmail\.com|leeparsonsbol@gmail\.com|studentartisthousing@gmail\.com/.test(from.toLowerCase()) && !/\[BOL TEST\]/i.test(subject)) return null;
  var source = /spareroom/.test(from.toLowerCase()) ? 'SpareRoom'
    : /craigslist/.test(from.toLowerCase()) ? 'Craigslist' : 'Email';
  // Name: "Name: X" in body, else sender display name, else subject lead-in.
  var name = firstMatch_(body, /(?:^|\n)\s*(?:full\s*)?name\s*[:\-]\s*([A-Za-z][A-Za-z .'-]{1,60})/i)
    || firstMatch_(from, /^"?([^"<]{2,60})"?\s*</)
    || firstMatch_(subject, /^([A-Za-z][A-Za-z .'-]{1,40}?)\s+(?:is interested|wants|inquired)/i);
  if (!name || /spareroom|craigslist|team|support/i.test(name)) {
    // Platform alert without a usable name: still record it so a manager can claim it.
    name = source + ' lead (name in message)';
  }
  var email = firstMatch_(body, /(?:^|\n)\s*e-?mail\s*[:\-]\s*([^\s<>]+@[^\s<>]+)/i)
    || firstMatch_(from, /<([^>]+@[^>]+)>/)
    || firstMatch_(body, /([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/);
  if (email && /spareroom|craigslist|leeparsons|studentartisthousing/i.test(email) && !/\[BOL TEST\]/i.test(subject)) email = '';
  var phone = firstMatch_(body, /(?:phone|tel|call|text)\s*[:\-]?\s*(\+?1?[\s.\-]?\(?\d{3}\)?[\s.\-]\d{3}[\s.\-]\d{4})/i)
    || firstMatch_(body, /(\+?1[\s.\-]?\(?\d{3}\)?[\s.\-]\d{3}[\s.\-]\d{4})/);
  var property = /victory/i.test(hay) ? 'VICTORY Valley Lodge'
    : /figueroa|fig house/i.test(hay) ? 'Fig House'
    : /west adams|bohemian|usc/i.test(hay) ? "WEST's Bohemian USC Mansion" : '';
  return {
    action: 'addLead',
    name: name.trim(),
    email: (email || '').trim(),
    phone: (phone || '').trim(),
    status: 'New Lead',
    source: source,
    propertyInterest: property,
    message: ('Subject: ' + subject + '\nFrom: ' + from + '\n\n' + body).slice(0, 3000),
    timestamp: msg.getDate().toISOString(),
    test: /\[BOL TEST\]/i.test(subject)
  };
}

function postLead_(lead) {
  var resp = UrlFetchApp.fetch(DASHBOARD_ENDPOINT, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(lead),
    muteHttpExceptions: true,
    followRedirects: true
  });
  try { return JSON.parse(resp.getContentText()); } catch (e) { return { status: 'error', error: resp.getContentText().slice(0, 200) }; }
}

function firstMatch_(text, re) {
  var m = String(text || '').match(re);
  return m ? m[1] : '';
}

function getOrCreateLabel_(name) {
  return GmailApp.getUserLabelByName(name) || GmailApp.createLabel(name);
}

// ---- v2: manager alerts, application-on-approval, reminder dispatch ----
var APPLICATION_LINK = 'https://www.bohemianoasislodge.com/application/';
var MANAGER_EMAILS = ["leeparsonsbusiness@gmail.com", "thebrianhustle@gmail.com", "iam.nonso@icloud.com", "latrellwhite003@gmail.com", "sablesixx@gmail.com", "chinejunwoko@gmail.com", "alannabryant@gmail.com"];
var MOTIVATIONS = [
  'Claim the tour, fill the house. Every empty bunk is money sleeping.',
  'Fast replies win good tenants. First manager to claim sets the tone.',
  'A full house is a happy house. Check the pipeline, move one lead today.',
  'Tours today, tenants tomorrow. Keep the momentum.',
  'Small follow-ups, big occupancy. You got this.'
];

function processBolLeadsV2() {
  processBolLeads();
  sendApplicationEmails_();
  dispatchReminders_();
  alertNewMaintenance_();
}

function alertManagersNewLead_(lead) {
  if (!MANAGER_EMAILS.length) return;
  var recipients = lead.test ? ['leeparsonsbusiness@gmail.com'] : MANAGER_EMAILS;
  GmailApp.sendEmail(recipients.join(','), 'New BOL lead: ' + lead.name,
    'New lead just hit the pipeline.\n\nName: ' + lead.name +
    '\nHouse: ' + (lead.propertyInterest || 'Unassigned') +
    '\nPhone: ' + (lead.phone || 'not given') +
    '\nEmail: ' + (lead.email || 'not given') +
    '\nSource: ' + lead.source +
    '\n\nOpen the dashboard and claim the tour.\n' +
    MOTIVATIONS[new Date().getDate() % MOTIVATIONS.length]);
}

function fetchDashboard_() {
  var resp = UrlFetchApp.fetch(DASHBOARD_ENDPOINT + '?role=owner', { muteHttpExceptions: true });
  return JSON.parse(resp.getContentText());
}

function sendApplicationEmails_() {
  if (!APPLICATION_LINK) { Logger.log('APPLICATION_LINK not set; skipping application emails.'); return; }
  var props = PropertiesService.getScriptProperties();
  var sent = JSON.parse(props.getProperty('applicationsSent') || '{}');
  var leads = fetchDashboard_().leads || [];
  leads.forEach(function (l) {
    var status = String(l.Status || l.status || '');
    var email = String(l.Email || l.email || '').trim();
    var name = String(l['Full Name'] || l.name || 'there');
    if (!/approved/i.test(status) || !email) return;
    var key = email.toLowerCase();
    if (sent[key]) return;
    GmailApp.sendEmail(email, 'Your application — Bohemian Oasis Lodge',
      'Hi ' + name + ',\n\nGreat news — you are approved to move forward. ' +
      'Please complete your application here:\n' + APPLICATION_LINK +
      '\n\nOnce we receive it, we will run our background check and confirm your move-in details (deposit, contract, bunk).\n\n— Bohemian Oasis Lodge');
    sent[key] = new Date().toISOString();
    Logger.log('Application sent to ' + email);
  });
  props.setProperty('applicationsSent', JSON.stringify(sent));
}

function dispatchReminders_() {
  var props = PropertiesService.getScriptProperties();
  var lastSent = JSON.parse(props.getProperty('remindersSent') || '{}');
  var reminders = fetchDashboard_().reminders || [];
  var now = new Date();
  var days = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];
  reminders.forEach(function (r) {
    var active = String(r.Active || 'true').toLowerCase();
    if (active === 'false' || active === 'no') return;
    var freq = String(r.Frequency || 'WEEKLY').toUpperCase();
    var schedule = String(r.Schedule || '').toUpperCase();
    var time = String(r.Time || '09:00');
    var dueToday = freq === 'DAILY' || schedule === days[now.getDay()];
    if (!dueToday) return;
    var parts = time.split(':');
    var dueAt = new Date(now); dueAt.setHours(Number(parts[0]) || 9, Number(parts[1]) || 0, 0, 0);
    if (now < dueAt) return;
    var key = String(r.ID || r.Title) + '|' + now.toDateString();
    if (lastSent[key]) return;
    var to = String(r['Assigned Email'] || '').trim() || MANAGER_EMAILS.join(',');
    GmailApp.sendEmail(to, 'Reminder: ' + (r.Title || 'Management reminder'),
      (r.Description || r.Title || '') + '\n\n' +
      MOTIVATIONS[now.getDate() % MOTIVATIONS.length] + '\n\n— Bohemian Oasis Lodge');
    lastSent[key] = now.toISOString();
    Logger.log('Reminder sent: ' + r.Title + ' to ' + to);
  });
  props.setProperty('remindersSent', JSON.stringify(lastSent));
}


var OWNER_EMAIL = 'bohemianoasislodge@gmail.com';
function alertNewMaintenance_() {
  var props = PropertiesService.getScriptProperties();
  var seenRaw = props.getProperty('maintenanceSeen');
  var tickets = fetchDashboard_().maintenance || [];
  var seen = seenRaw ? JSON.parse(seenRaw) : null;
  tickets.forEach(function (t) {
    var id = String(t.ID || t.id || '');
    if (!id) return;
    if (seen === null) return; // first run seeds existing tickets, no emails
    if (seen[id]) return;
    var isTest = /\[TEST\]/i.test(String(t.Title || ''));
    var to = isTest ? 'leeparsonsbusiness@gmail.com' : OWNER_EMAIL;
    GmailApp.sendEmail(to, 'Maintenance request: ' + (t.Title || 'Work order') + ' — ' + (t.Property || ''),
      'New maintenance request from the dashboard.\n\n' +
      'Property: ' + (t.Property || '') + '\nRoom: ' + (t.Room || '') +
      '\nPriority: ' + (t.Priority || '') + '\nStatus: ' + (t.Status || 'OPEN') +
      (t['Requested By'] ? '\nRequested by: ' + t['Requested By'] : '') +
      '\n\n' + (t.Description || '') +
      '\n\nDashboard: https://housedashboard-ebon.vercel.app\n— Bohemian Oasis Lodge');
    Logger.log('Maintenance alert sent: ' + t.Title + ' to ' + to);
  });
  var next = {};
  tickets.forEach(function (t) { var id = String(t.ID || t.id || ''); if (id) next[id] = true; });
  props.setProperty('maintenanceSeen', JSON.stringify(next));
}
