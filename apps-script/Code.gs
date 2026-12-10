/**
 * Bohemian Oasis Lodge — Google Apps Script Web App backend
 * Deploy as Web App (Execute as: Me, Access: Anyone).
 *
 * LEAD EMAILS (important):
 * - Do NOT email management when a lead is first inserted.
 * - checkAndNotifyReadyLeads() emails only when BackgroundStatus === "Summary Ready"
 *   and notified !== "Yes", then stamps notified = "Yes".
 * - Skips empty names and leeparsonsbusiness@gmail.com / lodge ops as lead emails.
 * - Install a time-driven trigger on checkAndNotifyReadyLeads (every 5 min).
 * - DELETE any legacy trigger that sends subject "New Room Lead: …" on insert
 *   (that early spam is NOT in this file — it lives as an old sheet-bound trigger).
 *
 * Tenants sheet expected columns (header row 1):
 * ID | Property | Room | Resident Name | Phone | Email | Move-In Date |
 * Monthly Rent | Security Deposit | Status | Emergency Contact |
 * Confidential Notes | Lease Agreement | Doc Links | HiddenFields | Payment History
 *
 * HiddenFields: comma-separated keys —
 *   leaseUrl, securityDeposit, monthlyRent, paymentHistory, contactInfo, privateNotes
 */

var SPREADSHEET_ID = ''; // optional — leave blank to use the bound spreadsheet
var TENANTS_SHEET = 'Tenants';
var LEADS_SHEET = 'Leads';
/** Payments tracking disabled — do not read/write the Payments tab. */
var PAYMENTS_SHEET = 'Payments';
var PAYMENTS_ENABLED = false;
var MAINTENANCE_SHEET = 'Maintenance';
var REMINDERS_SHEET = 'Reminders';
var STAFF_SHEET = 'Staff';

/**
 * Staff tab columns (header row 1):
 * Name | PIN | Role | Color | Active | Email
 *
 * Role: Owner | Manager (case-insensitive)
 * Active: TRUE / YES / 1 / Active (case-insensitive) — inactive rows cannot log in
 * Color: hex (#3B82F6) or named color (Blue, Purple, …)
 * Email: optional — used for MGMT reminder multi-select
 */

var HIDDEN_FIELD_MAP = {
  leaseUrl: ['Lease Agreement', 'leaseUrl', 'Lease URL', 'Doc Links'],
  securityDeposit: ['Security Deposit', 'securityDeposit'],
  monthlyRent: ['Monthly Rent', 'monthlyRent'],
  paymentHistory: ['Payment History', 'paymentHistory'],
  contactInfo: ['Phone', 'Email', 'phone', 'email'],
  privateNotes: ['Confidential Notes', 'privateNotes', 'notes', 'Notes']
};

function getSpreadsheet_() {
  if (SPREADSHEET_ID) return SpreadsheetApp.openById(SPREADSHEET_ID);
  return SpreadsheetApp.getActiveSpreadsheet();
}

function sheetToObjects_(sheetName) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  var headers = values[0].map(function (h) {
    return String(h || '').trim();
  });
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var obj = { rowNumber: i + 1 };
    var empty = true;
    for (var c = 0; c < headers.length; c++) {
      var key = headers[c] || ('col' + c);
      var val = values[i][c];
      if (val !== '' && val !== null && val !== undefined) empty = false;
      obj[key] = val;
    }
    if (!empty) rows.push(obj);
  }
  return rows;
}

function parseHiddenFields_(raw) {
  if (!raw) return [];
  return String(raw)
    .split(',')
    .map(function (s) {
      return s.trim();
    })
    .filter(Boolean);
}

function stripTenantForManager_(tenant) {
  var hidden = parseHiddenFields_(tenant.HiddenFields || tenant.hiddenFields || '');
  var out = {};
  for (var k in tenant) {
    if (Object.prototype.hasOwnProperty.call(tenant, k)) out[k] = tenant[k];
  }
  hidden.forEach(function (key) {
    var cols = HIDDEN_FIELD_MAP[key] || [key];
    cols.forEach(function (col) {
      if (out[col] !== undefined) out[col] = '';
      // also blank case-insensitive matches
      Object.keys(out).forEach(function (ok) {
        if (ok.toLowerCase() === String(col).toLowerCase()) out[ok] = '';
      });
    });
  });
  out.HiddenFields = hidden.join(',');
  return out;
}

function ensureTenantHeaders_(sheet) {
  var needed = [
    'ID',
    'Property',
    'Room',
    'Resident Name',
    'Phone',
    'Email',
    'Move-In Date',
    'Monthly Rent',
    'Security Deposit',
    'Status',
    'Emergency Contact',
    'Confidential Notes',
    'Lease Agreement',
    'Doc Links',
    'HiddenFields',
    'Payment History'
  ];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(needed);
    return needed;
  }
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
  needed.forEach(function (h) {
    if (headers.indexOf(h) === -1) {
      sheet.getRange(1, headers.length + 1).setValue(h);
      headers.push(h);
    }
  });
  return headers;
}

function findHeaderIndex_(headers, name) {
  var lower = String(name).toLowerCase();
  for (var i = 0; i < headers.length; i++) {
    if (String(headers[i]).toLowerCase() === lower) return i;
  }
  return -1;
}

function nextTenantId_(sheet, headers) {
  var idIdx = findHeaderIndex_(headers, 'ID');
  var last = sheet.getLastRow();
  if (last < 2 || idIdx < 0) return 'T-' + Date.now();
  var vals = sheet.getRange(2, idIdx + 1, last - 1, 1).getValues();
  var max = 0;
  vals.forEach(function (r) {
    var m = String(r[0] || '').match(/(\d+)/);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  });
  return 'T-' + (max + 1);
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function checkToken_(e, body) {
  // Optional shared secret — set Script Property API_SECRET
  var expected = PropertiesService.getScriptProperties().getProperty('API_SECRET');
  if (!expected) return true;
  var token =
    (e && e.parameter && e.parameter.token) || (body && body.token) || '';
  return String(token) === String(expected);
}

function ensureStaffSheet_() {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(STAFF_SHEET);
  var headers = ['Name', 'PIN', 'Role', 'Color', 'Active', 'Email'];
  if (!sheet) {
    sheet = ss.insertSheet(STAFF_SHEET);
    sheet.appendRow(headers);
    // Seed defaults so first deploy is usable
    sheet.appendRow(['Geo', '2026', 'Owner', '#D97706', 'TRUE', 'bohemianoasislodge@gmail.com']);
    sheet.appendRow(['Lee', '1234', 'Manager', '#3B82F6', 'TRUE', 'leeparsonsbusiness@gmail.com']);
    sheet.appendRow(['Manager 2', '5678', 'Manager', '#A855F7', 'TRUE', '']);
    return sheet;
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    return sheet;
  }
  var existing = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getValues()[0];
  var have = existing.map(function (h) {
    return String(h || '').trim();
  });
  headers.forEach(function (h) {
    if (findHeaderIndex_(have, h) < 0) {
      sheet.getRange(1, have.length + 1).setValue(h);
      have.push(h);
    }
  });
  return sheet;
}

function isStaffActive_(raw) {
  var v = String(raw == null ? '' : raw)
    .trim()
    .toLowerCase();
  if (!v) return false;
  return (
    v === 'true' ||
    v === 'yes' ||
    v === 'y' ||
    v === '1' ||
    v === 'active' ||
    v === 'on'
  );
}

function normalizeStaffRole_(raw) {
  var v = String(raw || '')
    .trim()
    .toLowerCase();
  if (v === 'owner' || v === 'geo' || v === "geo's view" || v === 'admin') return 'OWNER';
  if (v === 'manager' || v === 'mgr' || v === 'staff') return 'MANAGER';
  return '';
}

function resolveStaffColor_(raw) {
  var v = String(raw || '').trim();
  if (!v) return { color: '#3B82F6', colorLabel: 'Blue' };
  var named = {
    blue: '#3B82F6',
    purple: '#A855F7',
    violet: '#8B5CF6',
    amber: '#D97706',
    gold: '#D97706',
    orange: '#EA580C',
    green: '#22C55E',
    emerald: '#10B981',
    red: '#EF4444',
    rose: '#F43F5E',
    slate: '#64748B',
    teal: '#14B8A6'
  };
  var lower = v.toLowerCase();
  if (named[lower]) return { color: named[lower], colorLabel: v };
  if (/^#?[0-9a-fA-F]{6}$/.test(v)) {
    var hex = v.charAt(0) === '#' ? v : '#' + v;
    return { color: hex.toUpperCase(), colorLabel: hex.toUpperCase() };
  }
  return { color: v, colorLabel: v };
}

function pickStaffField_(row, names) {
  for (var i = 0; i < names.length; i++) {
    var want = String(names[i]).toLowerCase();
    for (var key in row) {
      if (!Object.prototype.hasOwnProperty.call(row, key)) continue;
      if (String(key).toLowerCase() === want) {
        var val = row[key];
        if (val !== '' && val !== null && val !== undefined) return val;
      }
    }
  }
  return '';
}

/** Full staff rows (includes PIN) — server-side only. */
function getStaffRows_() {
  ensureStaffSheet_();
  return sheetToObjects_(STAFF_SHEET);
}

/** Public staff directory — never includes PIN. */
function getPublicStaff_(activeOnly) {
  var rows = getStaffRows_();
  var out = [];
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i];
    var active = isStaffActive_(pickStaffField_(row, ['Active', 'active', 'Status']));
    if (activeOnly && !active) continue;
    var role = normalizeStaffRole_(pickStaffField_(row, ['Role', 'role']));
    if (!role) continue;
    var name = String(pickStaffField_(row, ['Name', 'name', 'Full Name']) || '').trim();
    if (!name) continue;
    var colorInfo = resolveStaffColor_(pickStaffField_(row, ['Color', 'color', 'Badge Color']));
    var email = String(pickStaffField_(row, ['Email', 'email', 'E-mail']) || '').trim();
    out.push({
      id: 'staff-' + (row.rowNumber || i + 1),
      name: name,
      role: role,
      color: colorInfo.color,
      colorLabel: colorInfo.colorLabel,
      email: email,
      active: active
    });
  }
  return out;
}

function matchStaffByPin_(pin) {
  var clean = String(pin || '').trim();
  if (!clean) return null;
  var rows = getStaffRows_();
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i];
    if (!isStaffActive_(pickStaffField_(row, ['Active', 'active', 'Status']))) continue;
    var rowPin = String(pickStaffField_(row, ['PIN', 'Pin', 'pin', 'Passcode']) || '').trim();
    if (!rowPin || rowPin !== clean) continue;
    var role = normalizeStaffRole_(pickStaffField_(row, ['Role', 'role']));
    if (!role) continue;
    var name = String(pickStaffField_(row, ['Name', 'name', 'Full Name']) || '').trim();
    if (!name) continue;
    var colorInfo = resolveStaffColor_(pickStaffField_(row, ['Color', 'color', 'Badge Color']));
    return {
      id: 'staff-' + (row.rowNumber || i + 1),
      name: name,
      role: role,
      color: colorInfo.color,
      colorLabel: colorInfo.colorLabel,
      active: true
    };
  }
  return null;
}

function handleVerifyPin_(body) {
  var matched = matchStaffByPin_(body.pin || body.PIN);
  if (!matched) {
    return jsonOut_({ status: 'error', error: 'Invalid or inactive PIN.' });
  }
  return jsonOut_({ status: 'success', staff: matched });
}

/**
 * GET ?role=owner|manager&token=...
 * Optional: ?view=staff — returns only the public Staff directory (no PINs).
 */
function doGet(e) {
  try {
    if (!checkToken_(e, null)) {
      return jsonOut_({ status: 'error', error: 'Unauthorized' });
    }
    var view = String((e && e.parameter && e.parameter.view) || '').toLowerCase();
    if (view === 'staff') {
      return jsonOut_({
        status: 'success',
        staff: getPublicStaff_(true)
      });
    }
    var role = String((e && e.parameter && e.parameter.role) || 'owner').toLowerCase();
    var tenants = sheetToObjects_(TENANTS_SHEET);
    if (role === 'manager') {
      tenants = tenants.map(stripTenantForManager_);
    }
    return jsonOut_({
      status: 'success',
      leads: sheetToObjects_(LEADS_SHEET),
      tenants: tenants,
      // Payment tracking disabled — always return empty
      payments: [],
      maintenance: sheetToObjects_(MAINTENANCE_SHEET),
      reminders: sheetToObjects_(REMINDERS_SHEET),
      staff: getPublicStaff_(true)
    });
  } catch (err) {
    return jsonOut_({ status: 'error', error: String(err) });
  }
}

/**
 * POST text/plain JSON body — avoids CORS preflight.
 */
function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) || '{}';
    var body = JSON.parse(raw);
    if (!checkToken_(e, body)) {
      return jsonOut_({ status: 'error', error: 'Unauthorized' });
    }

    var action = body.action;
    if (action === 'verifyPin' || action === 'loginWithPin') return handleVerifyPin_(body);
    if (action === 'addTenant') return handleAddTenant_(body);
    if (action === 'updateTenant' || action === 'updateTenantNotes')
      return handleUpdateTenant_(body);
    if (action === 'updateHiddenFields') return handleUpdateHiddenFields_(body);
    if (action === 'uploadTenantDoc') return handleUploadTenantDoc_(body);
    if (action === 'bulkImportTenants') return handleBulkImport_(body);
    if (action === 'updateLead') return handleUpdateLead_(body);
    if (action === 'deleteLead' || action === 'removeLead') return handleDeleteLead_(body);
    if (action === 'clearAllLeads' || action === 'clearTestLeads')
      return handleClearAllLeads_(body);
    if (action === 'addLead' || action === 'ingestLead' || action === 'upsertLead')
      return handleAddLead_(body);
    if (action === 'checkLeadNotifications' || action === 'notifyReadyLeads')
      return jsonOut_(notifyReadyLeads_());
    if (action === 'installLeadNotifyTriggers')
      return jsonOut_(installLeadNotifyTriggers());
    if (action === 'purgeInternalLeads') return jsonOut_(purgeInternalLeadRows());
    if (action === 'logPayment' || action === 'updatePaymentStatus') {
      return jsonOut_({
        status: 'error',
        error: 'Payment tracking is disabled. Ledger is Coming Soon.'
      });
    }
    if (action === 'logWorkOrder') return handleLogWorkOrder_(body);
    if (action === 'updateWorkOrder') return handleUpdateWorkOrder_(body);
    if (action === 'saveReminder') return handleSaveReminder_(body);
    if (action === 'toggleReminder') return handleToggleReminder_(body);
    if (action === 'deleteReminder') return handleDeleteReminder_(body);
    if (action === 'sendChecklistNow')
      return jsonOut_({ status: 'success', message: 'Checklist send requested.' });

    return jsonOut_({ status: 'error', error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonOut_({ status: 'error', error: String(err) });
  }
}

function handleAddTenant_(body) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(TENANTS_SHEET) || ss.insertSheet(TENANTS_SHEET);
  var headers = ensureTenantHeaders_(sheet);
  var id = body.id || nextTenantId_(sheet, headers);
  var hidden =
    body.hiddenFields !== undefined && body.hiddenFields !== null
      ? String(body.hiddenFields)
      : ''; // default: visible to Manager

  var rowMap = {
    ID: id,
    Property: body.property || body.Property || '',
    Room: body.room || body.Room || '',
    'Resident Name': body.name || body.residentName || '',
    Phone: body.phone || '',
    Email: body.email || '',
    'Move-In Date': body.moveInDate || '',
    'Monthly Rent': body.monthlyRent || 0,
    'Security Deposit': body.securityDeposit || 0,
    Status: body.status || 'Active',
    'Emergency Contact': body.emergencyContact || '',
    'Confidential Notes': body.privateNotes || body.notes || '',
    'Lease Agreement': body.leaseUrl || '',
    'Doc Links': body.docLinks || '[]',
    HiddenFields: hidden,
    'Payment History': body.paymentHistory || '[]'
  };

  var row = headers.map(function (h) {
    return rowMap[h] !== undefined ? rowMap[h] : '';
  });
  sheet.appendRow(row);
  return jsonOut_({ status: 'success', id: id });
}

function handleUpdateTenant_(body) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(TENANTS_SHEET);
  if (!sheet) return jsonOut_({ status: 'error', error: 'Tenants sheet missing' });
  var headers = ensureTenantHeaders_(sheet);
  var found = findTenantRow_(sheet, headers, body.id);
  if (!found) return jsonOut_({ status: 'error', error: 'Tenant not found' });

  if (body.notes !== undefined || body.privateNotes !== undefined) {
    var notesIdx = findHeaderIndex_(headers, 'Confidential Notes');
    if (notesIdx >= 0) {
      sheet
        .getRange(found.row, notesIdx + 1)
        .setValue(body.privateNotes !== undefined ? body.privateNotes : body.notes);
    }
  }
  if (body.hiddenFields !== undefined) {
    var hfIdx = findHeaderIndex_(headers, 'HiddenFields');
    if (hfIdx >= 0) sheet.getRange(found.row, hfIdx + 1).setValue(String(body.hiddenFields));
  }
  if (body.status !== undefined) {
    var stIdx = findHeaderIndex_(headers, 'Status');
    if (stIdx >= 0) sheet.getRange(found.row, stIdx + 1).setValue(body.status);
  }
  return jsonOut_({ status: 'success' });
}

function handleUpdateHiddenFields_(body) {
  body.hiddenFields = body.hiddenFields !== undefined ? body.hiddenFields : '';
  return handleUpdateTenant_(body);
}

function findTenantRow_(sheet, headers, id) {
  if (!id) return null;
  var idIdx = findHeaderIndex_(headers, 'ID');
  if (idIdx < 0) return null;
  var last = sheet.getLastRow();
  if (last < 2) return null;
  var vals = sheet.getRange(2, idIdx + 1, last - 1, 1).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0]) === String(id)) return { row: i + 2 };
  }
  return null;
}

function handleUploadTenantDoc_(body) {
  // Stores Drive file URL into Doc Links JSON + Lease Agreement if category is lease
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(TENANTS_SHEET);
  if (!sheet) return jsonOut_({ status: 'error', error: 'Tenants sheet missing' });
  var headers = ensureTenantHeaders_(sheet);
  var found = findTenantRow_(sheet, headers, body.tenantId || body.id);
  if (!found) return jsonOut_({ status: 'error', error: 'Tenant not found' });

  var folder = DriveApp.getRootFolder();
  var blob = Utilities.newBlob(
    Utilities.base64Decode(body.base64Data),
    body.mimeType || 'application/octet-stream',
    body.fileName || 'document'
  );
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  var url = file.getUrl();

  var docsIdx = findHeaderIndex_(headers, 'Doc Links');
  var docs = [];
  if (docsIdx >= 0) {
    try {
      docs = JSON.parse(sheet.getRange(found.row, docsIdx + 1).getValue() || '[]');
    } catch (e) {
      docs = [];
    }
    if (!Array.isArray(docs)) docs = [];
    docs.unshift({
      name: body.customLabel || body.fileName || 'Document',
      category: body.category || 'OTHER',
      url: url,
      size: '',
      uploadedAt: new Date().toISOString()
    });
    sheet.getRange(found.row, docsIdx + 1).setValue(JSON.stringify(docs));
  }

  if (/lease/i.test(String(body.category || ''))) {
    var leaseIdx = findHeaderIndex_(headers, 'Lease Agreement');
    if (leaseIdx >= 0) sheet.getRange(found.row, leaseIdx + 1).setValue(url);
  }

  return jsonOut_({ status: 'success', url: url, documents: docs });
}

function handleBulkImport_(body) {
  var list = body.tenants || [];
  list.forEach(function (t) {
    handleAddTenant_({
      name: t['Resident Name'] || t.name,
      property: t.Property || t.property,
      room: t.Room || t.room,
      phone: t.Phone || t.phone,
      email: t.Email || t.email,
      moveInDate: t['Move-In Date'] || t.moveInDate,
      monthlyRent: t['Monthly Rent'] || t.monthlyRent,
      securityDeposit: t['Security Deposit'] || t.securityDeposit || 0,
      privateNotes: t['Confidential Notes'] || t.notes,
      status: t.Status || 'Active',
      emergencyContact: t['Emergency Contact'] || '',
      hiddenFields: t.HiddenFields || ''
    });
  });
  return jsonOut_({ status: 'success', imported: list.length });
}

/**
 * Ensure Leads sheet has AssignedManager / ManagerColor columns for tour claims.
 * Optional OSINT columns are also created so Grok reports can land in-sheet.
 */
function ensureLeadClaimHeaders_(sheet) {
  var lastCol = Math.max(sheet.getLastColumn(), 1);
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });
  var needed = [
    'AssignedManager',
    'ManagerColor',
    'Grok OSINT Report',
    'Screening Results'
  ];
  var appended = false;
  for (var i = 0; i < needed.length; i++) {
    if (findHeaderIndex_(headers, needed[i]) < 0) {
      sheet.getRange(1, headers.length + 1).setValue(needed[i]);
      headers.push(needed[i]);
      appended = true;
    }
  }
  if (appended) {
    lastCol = sheet.getLastColumn();
    headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
      return String(h || '').trim();
    });
  }
  return headers;
}

function normalizePhoneDigits_(raw) {
  return String(raw || '').replace(/\D/g, '');
}

function leadIdentityKey_(phone, email, name) {
  var p = normalizePhoneDigits_(phone);
  var e = String(email || '')
    .trim()
    .toLowerCase();
  var n = String(name || '')
    .trim()
    .toLowerCase();
  if (p && p.length >= 7) return 'p:' + p;
  if (e) return 'e:' + e;
  if (n) return 'n:' + n;
  return '';
}

function ensureLeadBaseHeaders_(sheet) {
  var needed = [
    'Timestamp',
    'Full Name',
    'Email',
    'Phone',
    'Status',
    'BackgroundStatus',
    'Source',
    'Property Interest',
    'Move In Date',
    'Raw Notes',
    'Screening Results',
    'BackgroundReport',
    'SocialReport',
    'Grok OSINT Report',
    'AssignedManager',
    'ManagerColor',
    'notified'
  ];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(needed);
    return needed;
  }
  var headers = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });
  needed.forEach(function (h) {
    if (findHeaderIndex_(headers, h) < 0) {
      sheet.getRange(1, headers.length + 1).setValue(h);
      headers.push(h);
    }
  });
  return headers;
}

/** Resolve a Leads sheet row by rowNumber, else Phone / Email / Name. */
function findLeadRowNumber_(sheet, headers, body) {
  var last = sheet.getLastRow();
  var row = Number(body.rowNumber);
  if (!isNaN(row) && isFinite(row) && row >= 2 && row <= last) return Math.floor(row);

  var phoneIdx = findHeaderIndex_(headers, 'Phone');
  if (phoneIdx < 0) phoneIdx = findHeaderIndex_(headers, 'phone');
  var emailIdx = findHeaderIndex_(headers, 'Email');
  if (emailIdx < 0) emailIdx = findHeaderIndex_(headers, 'email');
  var nameIdx = findHeaderIndex_(headers, 'Full Name');
  if (nameIdx < 0) nameIdx = findHeaderIndex_(headers, 'Name');

  var wantPhone = normalizePhoneDigits_(body.phone || body.Phone);
  var wantEmail = String(body.email || body.Email || '')
    .trim()
    .toLowerCase();
  var wantName = String(body.name || body.fullName || body['Full Name'] || '')
    .trim()
    .toLowerCase();

  if (last < 2) return 0;
  var width = Math.max(headers.length, 1);
  var values = sheet.getRange(2, 1, last - 1, width).getValues();
  for (var i = 0; i < values.length; i++) {
    var rPhone = phoneIdx >= 0 ? normalizePhoneDigits_(values[i][phoneIdx]) : '';
    var rEmail =
      emailIdx >= 0
        ? String(values[i][emailIdx] || '')
            .trim()
            .toLowerCase()
        : '';
    var rName =
      nameIdx >= 0
        ? String(values[i][nameIdx] || '')
            .trim()
            .toLowerCase()
        : '';
    if (wantPhone && wantPhone.length >= 7 && rPhone && rPhone === wantPhone) return i + 2;
    if (wantEmail && rEmail && rEmail === wantEmail) return i + 2;
    if (wantName && rName && rName === wantName && (!wantPhone || !rPhone)) return i + 2;
  }
  return 0;
}

function handleUpdateLead_(body) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(LEADS_SHEET);
  if (!sheet) return jsonOut_({ status: 'error', error: 'Leads sheet missing' });
  var headers = ensureLeadClaimHeaders_(sheet);
  ensureLeadBaseHeaders_(sheet);
  headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });

  var row = findLeadRowNumber_(sheet, headers, body);
  if (!row) {
    return jsonOut_({
      status: 'error',
      error: 'Lead not found — missing sheet row. Try Sync Leads, then retry.'
    });
  }

  if (body.status !== undefined && body.status !== null) {
    var statusIdx = findHeaderIndex_(headers, 'Status');
    if (statusIdx >= 0) {
      sheet.getRange(row, statusIdx + 1).setValue(body.status);
    }
  }

  if (body.assignedManager !== undefined && body.assignedManager !== null) {
    var mgrIdx = findHeaderIndex_(headers, 'AssignedManager');
    if (mgrIdx < 0) mgrIdx = findHeaderIndex_(headers, 'Assigned Manager');
    if (mgrIdx >= 0) {
      sheet.getRange(row, mgrIdx + 1).setValue(String(body.assignedManager));
    }
  }

  if (body.managerColor !== undefined && body.managerColor !== null) {
    var colorIdx = findHeaderIndex_(headers, 'ManagerColor');
    if (colorIdx < 0) colorIdx = findHeaderIndex_(headers, 'Manager Color');
    if (colorIdx >= 0) {
      sheet.getRange(row, colorIdx + 1).setValue(String(body.managerColor));
    }
  }

  return jsonOut_({
    status: 'success',
    rowNumber: row,
    assignedManager: body.assignedManager || null,
    managerColor: body.managerColor || null
  });
}

function handleDeleteLead_(body) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(LEADS_SHEET);
  if (!sheet) return jsonOut_({ status: 'error', error: 'Leads sheet missing' });
  var headers = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });
  var row = findLeadRowNumber_(sheet, headers, body);
  if (!row) return jsonOut_({ status: 'error', error: 'Lead not found' });
  sheet.deleteRow(row);
  return jsonOut_({ status: 'success', deletedRow: row });
}

/** Wipe all lead data rows (keeps header). Used to clear test pipeline. */
function handleClearAllLeads_(body) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(LEADS_SHEET);
  if (!sheet) return jsonOut_({ status: 'success', cleared: 0 });
  var last = sheet.getLastRow();
  if (last < 2) return jsonOut_({ status: 'success', cleared: 0 });
  var cleared = last - 1;
  sheet.deleteRows(2, cleared);
  return jsonOut_({ status: 'success', cleared: cleared });
}

/**
 * Upsert lead — skips insert when Phone or Email already exists (bot-safe hourly scans).
 * Bots / Grok OSINT should call action: "addLead" instead of appending rows blindly.
 */
function isInternalLeadEmail_(email) {
  var e = String(email || '')
    .trim()
    .toLowerCase();
  // Empty email is not "internal" — only the management inboxes below.
  return (
    e === 'leeparsonsbusiness@gmail.com' ||
    e === 'bohemianoasislodge@gmail.com'
  );
}

function isNotifiedYes_(raw) {
  var v = String(raw == null ? '' : raw)
    .trim()
    .toLowerCase();
  return v === 'yes' || v === 'true' || v === 'y' || v === '1' || v === 'sent';
}

/** True when BackgroundStatus means screening finished (case/spacing tolerant). */
function isSummaryReady_(raw) {
  return (
    String(raw == null ? '' : raw)
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ') === 'summary ready'
  );
}

function pickLeadCol_(rowObj, names) {
  for (var i = 0; i < names.length; i++) {
    var want = String(names[i]).toLowerCase();
    for (var key in rowObj) {
      if (!Object.prototype.hasOwnProperty.call(rowObj, key)) continue;
      if (String(key).toLowerCase() === want) {
        var val = rowObj[key];
        if (val !== '' && val !== null && val !== undefined) return val;
      }
    }
  }
  return '';
}

/**
 * Prefer Screening Results. If empty / "Pending", combine BackgroundReport + SocialReport.
 */
function buildLeadSummary_(row) {
  var screening = String(
    pickLeadCol_(row, ['Screening Results', 'screeningResults']) || ''
  ).trim();
  if (screening && !/^pending$/i.test(screening)) return screening;

  var bg = String(
    pickLeadCol_(row, ['BackgroundReport', 'Background Report', 'backgroundReport']) || ''
  ).trim();
  var social = String(
    pickLeadCol_(row, [
      'SocialReport',
      'Social Report',
      'social report',
      'socialReport'
    ]) || ''
  ).trim();

  var parts = [];
  if (bg) parts.push('Background Report:\n' + bg);
  if (social) parts.push('Social Report:\n' + social);
  if (parts.length) return parts.join('\n\n');
  return screening || '';
}

/**
 * Management lead alert — ONLY when BackgroundStatus is "Summary Ready".
 * Never send on first insert. At most one email per lead (notified column).
 * Already-ready rows with notified ≠ Yes are emailed on the next run (backfill).
 *
 * Run once after paste: installLeadNotifyTriggers()
 * Also: Triggers → delete any legacy "New Room Lead: …" on-insert trigger.
 */
function checkAndNotifyReadyLeads() {
  var result = notifyReadyLeads_();
  Logger.log(JSON.stringify(result));
  return result;
}

/**
 * One-click setup: 5-minute poller for Summary Ready emails.
 * Run from the Apps Script editor after deploying this Code.gs.
 */
function installLeadNotifyTriggers() {
  var handlers = ['checkAndNotifyReadyLeads', 'onLeadSheetEdit'];
  var existing = ScriptApp.getProjectTriggers();
  for (var i = 0; i < existing.length; i++) {
    var fn = existing[i].getHandlerFunction();
    if (handlers.indexOf(fn) >= 0) {
      ScriptApp.deleteTrigger(existing[i]);
    }
  }
  ScriptApp.newTrigger('checkAndNotifyReadyLeads')
    .timeBased()
    .everyMinutes(5)
    .create();
  // Installable onEdit for immediate notify when BackgroundStatus is edited
  var ss = getSpreadsheet_();
  ScriptApp.newTrigger('onLeadSheetEdit')
    .forSpreadsheet(ss)
    .onEdit()
    .create();
  var result = { status: 'success', installed: ['checkAndNotifyReadyLeads', 'onLeadSheetEdit'] };
  Logger.log(JSON.stringify(result));
  return result;
}

/** Installable onEdit: only reacts when BackgroundStatus is edited to Summary Ready. */
function onLeadSheetEdit(e) {
  try {
    if (!e || !e.range) return;
    var sheet = e.range.getSheet();
    if (sheet.getName() !== LEADS_SHEET) return;
    if (e.range.getRow() < 2) return;
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) {
      return String(h || '').trim();
    });
    var bgIdx = findHeaderIndex_(headers, 'BackgroundStatus');
    if (bgIdx < 0) bgIdx = findHeaderIndex_(headers, 'Background Status');
    if (bgIdx < 0) return;
    var startCol = e.range.getColumn();
    var endCol = startCol + e.range.getNumColumns() - 1;
    var bgCol = bgIdx + 1;
    if (bgCol < startCol || bgCol > endCol) return;
    notifyReadyLeads_();
  } catch (err) {
    Logger.log('onLeadSheetEdit error: ' + err);
  }
}

function notifyReadyLeads_() {
  var lock = LockService.getScriptLock();
  var gotLock = false;
  try {
    gotLock = lock.tryLock(15000);
  } catch (lockErr) {
    Logger.log('notifyReadyLeads_ lock error: ' + lockErr);
  }
  if (!gotLock) {
    return { status: 'busy', sent: 0, skipped: 0, message: 'Another notify run in progress' };
  }

  try {
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName(LEADS_SHEET);
    if (!sheet || sheet.getLastRow() < 2) {
      return { status: 'success', sent: 0, skipped: 0, purged: 0 };
    }
    ensureLeadBaseHeaders_(sheet);
    var rows = sheetToObjects_(LEADS_SHEET);
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) {
      return String(h || '').trim();
    });
    var notifiedIdx = findHeaderIndex_(headers, 'notified');
    if (notifiedIdx < 0) notifiedIdx = findHeaderIndex_(headers, 'Notified');
    var sent = 0;
    var skipped = 0;
    var purged = 0;
    var failed = 0;
    var quota = -1;
    try {
      quota = MailApp.getRemainingDailyQuota();
    } catch (qErr) {
      Logger.log('MailApp quota check failed: ' + qErr);
    }

    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var rowNum = Number(row.rowNumber) || 0;
      var name = String(pickLeadCol_(row, ['Full Name', 'Name', 'name']) || '').trim();
      var email = String(pickLeadCol_(row, ['Email', 'email']) || '').trim();
      var bg = pickLeadCol_(row, ['BackgroundStatus', 'Background Status', 'backgroundStatus']);
      var notified = pickLeadCol_(row, ['notified', 'Notified']);

      // Never notify nameless rows; purge management-inbox spam rows
      if (!name) {
        skipped++;
        continue;
      }
      if (isInternalLeadEmail_(email)) {
        if (rowNum >= 2) {
          sheet.deleteRow(rowNum);
          purged++;
          // Row numbers shift — restart under the same lock
          rows = sheetToObjects_(LEADS_SHEET);
          i = -1;
          continue;
        }
        skipped++;
        continue;
      }

      if (!isSummaryReady_(bg)) {
        skipped++;
        continue;
      }
      if (isNotifiedYes_(notified)) {
        skipped++;
        continue;
      }

      if (quota === 0) {
        failed++;
        Logger.log(
          'notifyReadyLeads_: MailApp daily quota exhausted — cannot email row ' + rowNum
        );
        continue;
      }

      var ok = sendLeadReadyEmail_(row);
      if (ok && notifiedIdx >= 0 && rowNum >= 2) {
        sheet.getRange(rowNum, notifiedIdx + 1).setValue('Yes');
        sent++;
        if (quota > 0) quota--;
      } else if (!ok) {
        failed++;
      } else {
        // Email sent but notified column missing — still count as sent
        sent++;
      }
    }

    return {
      status: 'success',
      sent: sent,
      skipped: skipped,
      purged: purged,
      failed: failed,
      remainingQuota: quota
    };
  } finally {
    try {
      lock.releaseLock();
    } catch (relErr) {}
  }
}

function sendLeadReadyEmail_(row) {
  var name = String(pickLeadCol_(row, ['Full Name', 'Name']) || '').trim();
  var email = String(pickLeadCol_(row, ['Email', 'email']) || '').trim();
  var phone = String(pickLeadCol_(row, ['Phone', 'phone']) || '').trim();
  var property = String(
    pickLeadCol_(row, ['Property Interest', 'Property', 'propertyInterest']) || 'General'
  ).trim();
  var summary = buildLeadSummary_(row);
  var to = 'leeparsonsbusiness@gmail.com';
  var subject = 'Background Check Complete: ' + name + ' (' + property + ')';
  var body =
    'A lead finished background screening and is ready for review on your Bohemian Oasis dashboard.\n\n' +
    'Name: ' +
    name +
    '\n' +
    'Phone: ' +
    phone +
    '\n' +
    'Email: ' +
    email +
    '\n' +
    'Property: ' +
    property +
    '\n' +
    'BackgroundStatus: Summary Ready\n\n' +
    'Lead summary:\n' +
    (summary || '(No Screening Results / BackgroundReport / SocialReport yet)') +
    '\n\n' +
    '— Bohemian Oasis Lodge (auto-notify on Summary Ready only)';

  try {
    MailApp.sendEmail({
      to: to,
      subject: subject,
      body: body
    });
    return true;
  } catch (err) {
    Logger.log('sendLeadReadyEmail_ failed: ' + err);
    return false;
  }
}

/**
 * One-shot helper: delete Leads rows whose Email is leeparsonsbusiness@gmail.com
 * (or blank name). Run from the Apps Script editor after deploy.
 */
function purgeInternalLeadRows() {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(LEADS_SHEET);
  if (!sheet || sheet.getLastRow() < 2) return { purged: 0 };
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });
  var emailIdx = findHeaderIndex_(headers, 'Email');
  var nameIdx = findHeaderIndex_(headers, 'Full Name');
  if (nameIdx < 0) nameIdx = findHeaderIndex_(headers, 'Name');
  var purged = 0;
  for (var r = sheet.getLastRow(); r >= 2; r--) {
    var email = emailIdx >= 0 ? String(sheet.getRange(r, emailIdx + 1).getValue() || '').trim() : '';
    var name = nameIdx >= 0 ? String(sheet.getRange(r, nameIdx + 1).getValue() || '').trim() : '';
    if (!name || isInternalLeadEmail_(email)) {
      sheet.deleteRow(r);
      purged++;
    }
  }
  return { purged: purged };
}

function handleAddLead_(body) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(LEADS_SHEET) || ss.insertSheet(LEADS_SHEET);
  var headers = ensureLeadBaseHeaders_(sheet);
  headers = ensureLeadClaimHeaders_(sheet);

  var name = body.name || body.fullName || body['Full Name'] || '';
  var email = body.email || body.Email || '';
  var phone = body.phone || body.Phone || '';

  // Never create notification spam / internal self-rows
  if (!String(name).trim()) {
    return jsonOut_({ status: 'error', error: 'Skipped lead with empty name.' });
  }
  if (isInternalLeadEmail_(email) && String(email).trim()) {
    return jsonOut_({
      status: 'error',
      error: 'Skipped internal management email as a lead (leeparsonsbusiness / lodge ops).'
    });
  }

  var existing = findLeadRowNumber_(sheet, headers, {
    rowNumber: body.rowNumber,
    phone: phone,
    email: email,
    name: name
  });

  if (existing) {
    // Optional field updates, but never duplicate the row and NEVER email on upsert
    if (body.status) {
      var stIdx = findHeaderIndex_(headers, 'Status');
      if (stIdx >= 0) sheet.getRange(existing, stIdx + 1).setValue(body.status);
    }
    if (body.backgroundStatus || body.BackgroundStatus) {
      var bgIdx = findHeaderIndex_(headers, 'BackgroundStatus');
      if (bgIdx < 0) bgIdx = findHeaderIndex_(headers, 'Background Status');
      if (bgIdx >= 0) {
        sheet
          .getRange(existing, bgIdx + 1)
          .setValue(body.backgroundStatus || body.BackgroundStatus);
      }
    }
    // If bot finished screening on an existing row, send the one completion email now
    var upsertNotify = null;
    var upsertBg = body.backgroundStatus || body.BackgroundStatus || '';
    if (isSummaryReady_(upsertBg)) {
      upsertNotify = notifyReadyLeads_();
    }
    return jsonOut_({
      status: 'success',
      duplicate: true,
      rowNumber: existing,
      notify: upsertNotify,
      message: 'Lead already exists — skipped duplicate insert. No email on plain upsert.'
    });
  }

  var rowMap = {};
  rowMap['Timestamp'] = body.timestamp || new Date().toISOString();
  rowMap['Full Name'] = name;
  rowMap['Email'] = email;
  rowMap['Phone'] = phone;
  rowMap['Status'] = body.status || 'New Lead';
  rowMap['BackgroundStatus'] = body.backgroundStatus || body.BackgroundStatus || '';
  rowMap['Source'] = body.source || 'INBOUND';
  rowMap['Property Interest'] = body.propertyInterest || body.property || '';
  rowMap['Move In Date'] = body.moveInDate || '';
  rowMap['Raw Notes'] = body.message || body.notes || body.initialMessage || '';
  rowMap['Screening Results'] = body.screeningResults || 'Pending';
  rowMap['BackgroundReport'] = body.backgroundReport || body.BackgroundReport || '';
  rowMap['SocialReport'] = body.socialReport || body.SocialReport || '';
  rowMap['Grok OSINT Report'] = body.grokOsintReport || body.osintReport || '';
  rowMap['notified'] = 'No'; // email only after Summary Ready via checkAndNotifyReadyLeads

  var row = headers.map(function (h) {
    return rowMap[h] !== undefined ? rowMap[h] : '';
  });
  sheet.appendRow(row);
  // Intentionally NO email on insert. If bot already set Summary Ready, notify now.
  var notifyResult = null;
  if (isSummaryReady_(rowMap['BackgroundStatus'])) {
    notifyResult = notifyReadyLeads_();
  }
  return jsonOut_({
    status: 'success',
    duplicate: false,
    rowNumber: sheet.getLastRow(),
    notified: false,
    notify: notifyResult,
    message: 'Lead saved. Management email waits until BackgroundStatus is Summary Ready.'
  });
}

/**
 * DISABLED — payment email parsing / Payments tab sync.
 * Kept as a no-op stub so old time-driven triggers cannot write payments.
 */
function processPaymentEmails() {
  // Payment tracking disabled — do not read Gmail or write the Payments sheet.
  return;
}

function handleLogPayment_(body) {
  return jsonOut_({
    status: 'error',
    error: 'Payment tracking is disabled. Ledger is Coming Soon.'
  });
}

function handleUpdatePaymentStatus_(body) {
  return jsonOut_({
    status: 'error',
    error: 'Payment tracking is disabled. Ledger is Coming Soon.'
  });
}

function handleLogWorkOrder_(body) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(MAINTENANCE_SHEET) || ss.insertSheet(MAINTENANCE_SHEET);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'ID',
      'Date',
      'Property',
      'Room',
      'Title',
      'Description',
      'Priority',
      'Status'
    ]);
  }
  sheet.appendRow([
    'M-' + Date.now(),
    new Date().toISOString(),
    body.property || '',
    body.room || '',
    body.title || '',
    body.description || '',
    body.priority || 'P3 Routine',
    'OPEN'
  ]);
  return jsonOut_({ status: 'success' });
}

function handleUpdateWorkOrder_(body) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(MAINTENANCE_SHEET);
  if (!sheet) return jsonOut_({ status: 'error', error: 'Maintenance sheet missing' });
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var idIdx = findHeaderIndex_(headers, 'ID');
  var stIdx = findHeaderIndex_(headers, 'Status');
  var last = sheet.getLastRow();
  var ids = sheet.getRange(2, idIdx + 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(body.id)) {
      sheet.getRange(i + 2, stIdx + 1).setValue(body.status);
      return jsonOut_({ status: 'success' });
    }
  }
  return jsonOut_({ status: 'error', error: 'Work order not found' });
}

function ensureReminderHeaders_(sheet) {
  var needed = [
    'ID',
    'Title',
    'Frequency',
    'Schedule',
    'Time',
    'Assigned Email',
    'Active',
    'Last Sent',
    'Description'
  ];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(needed);
    return needed;
  }
  var headers = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });
  needed.forEach(function (h) {
    if (findHeaderIndex_(headers, h) < 0) {
      sheet.getRange(1, headers.length + 1).setValue(h);
      headers.push(h);
    }
  });
  return headers;
}

function handleSaveReminder_(body) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(REMINDERS_SHEET) || ss.insertSheet(REMINDERS_SHEET);
  var headers = ensureReminderHeaders_(sheet);
  var emails = body.assignedEmail || body.assignedEmails || body.targetEmail || '';
  if (Array.isArray(emails)) emails = emails.join(', ');

  var schedule = body.schedule || body.dayOfWeek || 'MONDAY';
  if (String(body.frequency || '').toUpperCase() === 'DAILY') {
    schedule = body.timeOfDay || body.time || schedule || '09:00';
  }

  var rowMap = {
    ID: 'R-' + Date.now(),
    Title: body.title || '',
    Frequency: body.frequency || 'WEEKLY',
    Schedule: schedule,
    Time: body.timeOfDay || body.time || '',
    'Assigned Email': String(emails || ''),
    Active: true,
    'Last Sent': '',
    Description: body.description || ''
  };
  var row = headers.map(function (h) {
    return rowMap[h] !== undefined ? rowMap[h] : '';
  });
  sheet.appendRow(row);
  return jsonOut_({ status: 'success' });
}

function handleToggleReminder_(body) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(REMINDERS_SHEET);
  if (!sheet) return jsonOut_({ status: 'error', error: 'Reminders sheet missing' });
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var idIdx = findHeaderIndex_(headers, 'ID');
  var actIdx = findHeaderIndex_(headers, 'Active');
  var last = sheet.getLastRow();
  var ids = sheet.getRange(2, idIdx + 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(body.id)) {
      sheet.getRange(i + 2, actIdx + 1).setValue(!!body.active);
      return jsonOut_({ status: 'success' });
    }
  }
  return jsonOut_({ status: 'error', error: 'Reminder not found' });
}

function handleDeleteReminder_(body) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(REMINDERS_SHEET);
  if (!sheet) return jsonOut_({ status: 'error', error: 'Reminders sheet missing' });
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var idIdx = findHeaderIndex_(headers, 'ID');
  var last = sheet.getLastRow();
  var ids = sheet.getRange(2, idIdx + 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(body.id)) {
      sheet.deleteRow(i + 2);
      return jsonOut_({ status: 'success' });
    }
  }
  return jsonOut_({ status: 'error', error: 'Reminder not found' });
}
