/**
 * Bohemian Oasis Lodge — Google Apps Script Web App backend
 * Deploy as Web App (Execute as: Me, Access: Anyone).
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
var PAYMENTS_SHEET = 'Payments';
var MAINTENANCE_SHEET = 'Maintenance';
var REMINDERS_SHEET = 'Reminders';
var STAFF_SHEET = 'Staff';

/**
 * Staff tab columns (header row 1):
 * Name | PIN | Role | Color | Active
 *
 * Role: Owner | Manager (case-insensitive)
 * Active: TRUE / YES / 1 / Active (case-insensitive) — inactive rows cannot log in
 * Color: hex (#3B82F6) or named color (Blue, Purple, …)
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
  var headers = ['Name', 'PIN', 'Role', 'Color', 'Active'];
  if (!sheet) {
    sheet = ss.insertSheet(STAFF_SHEET);
    sheet.appendRow(headers);
    // Seed defaults so first deploy is usable
    sheet.appendRow(['Geo', '2026', 'Owner', '#D97706', 'TRUE']);
    sheet.appendRow(['Lee', '1234', 'Manager', '#3B82F6', 'TRUE']);
    sheet.appendRow(['Manager 2', '5678', 'Manager', '#A855F7', 'TRUE']);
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
    out.push({
      id: 'staff-' + (row.rowNumber || i + 1),
      name: name,
      role: role,
      color: colorInfo.color,
      colorLabel: colorInfo.colorLabel,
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
      payments: sheetToObjects_(PAYMENTS_SHEET),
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
    if (action === 'logPayment') return handleLogPayment_(body);
    if (action === 'updatePaymentStatus') return handleUpdatePaymentStatus_(body);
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

function handleUpdateLead_(body) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(LEADS_SHEET);
  if (!sheet || !body.rowNumber) return jsonOut_({ status: 'error', error: 'Lead not found' });
  var headers = ensureLeadClaimHeaders_(sheet);
  var row = Number(body.rowNumber);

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
    assignedManager: body.assignedManager || null,
    managerColor: body.managerColor || null
  });
}

function handleLogPayment_(body) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(PAYMENTS_SHEET) || ss.insertSheet(PAYMENTS_SHEET);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'ID',
      'Date',
      'Resident Name',
      'Property',
      'Room',
      'Amount',
      'Method',
      'Transfer Details',
      'Status'
    ]);
  }
  sheet.appendRow([
    'P-' + Date.now(),
    body.date || new Date().toISOString().slice(0, 10),
    body.residentName || '',
    body.property || '',
    body.room || '',
    body.amount || 0,
    body.method || '',
    body.transferDetails || '',
    body.status || 'Paid'
  ]);
  return jsonOut_({ status: 'success' });
}

function handleUpdatePaymentStatus_(body) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(PAYMENTS_SHEET);
  if (!sheet) return jsonOut_({ status: 'error', error: 'Payments sheet missing' });
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var idIdx = findHeaderIndex_(headers, 'ID');
  var stIdx = findHeaderIndex_(headers, 'Status');
  var last = sheet.getLastRow();
  if (last < 2 || idIdx < 0 || stIdx < 0) return jsonOut_({ status: 'error', error: 'Not found' });
  var ids = sheet.getRange(2, idIdx + 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(body.id)) {
      sheet.getRange(i + 2, stIdx + 1).setValue(body.status);
      return jsonOut_({ status: 'success' });
    }
  }
  return jsonOut_({ status: 'error', error: 'Payment not found' });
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

function handleSaveReminder_(body) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(REMINDERS_SHEET) || ss.insertSheet(REMINDERS_SHEET);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'ID',
      'Title',
      'Frequency',
      'Schedule',
      'Assigned Email',
      'Active',
      'Last Sent'
    ]);
  }
  sheet.appendRow([
    'R-' + Date.now(),
    body.title || '',
    body.frequency || 'WEEKLY',
    body.schedule || 'MONDAY',
    body.assignedEmail || '',
    true,
    ''
  ]);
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
