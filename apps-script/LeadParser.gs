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
var SEARCH_QUERY = 'in:inbox newer_than:14d -label:' + PROCESSED_LABEL + ' -label:' + SKIP_LABEL +
  ' (from:(spareroom.com OR craigslist.org) OR subject:(room OR rent OR tour OR "move in" OR bunk OR housing))';

function installLeadParserTrigger() {
  removeLeadParserTriggers();
  ScriptApp.newTrigger('processBolLeads').timeBased().everyMinutes(5).create();
  Logger.log('BOL lead parser trigger installed (every 5 minutes).');
}

function removeLeadParserTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'processBolLeads') ScriptApp.deleteTrigger(t);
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
      if (res.duplicate) dupes++; else added++;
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
  if (/leeparsonsbusiness@gmail\.com|leeparsonsbol@gmail\.com|studentartisthousing@gmail\.com/.test(from.toLowerCase())) return null;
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
  if (email && /spareroom|craigslist|leeparsons|studentartisthousing/i.test(email)) email = '';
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
    timestamp: msg.getDate().toISOString()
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
