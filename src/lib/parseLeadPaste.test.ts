import assert from "node:assert/strict";
import {
  READY_FOR_EMPLOYMENT,
  UNASSIGNED_PROPERTY,
  buildAddLeadPayload,
  canSubmitLead,
  inferLeadName,
  parseLeadPaste,
} from "./parseLeadPaste";

const craigslist = `
From: Craigslist <robot@craigslist.org>
Subject: New reply to your ad

Name: Maria Santos
Email: maria.santos@gmail.com
Phone: (323) 555-0148
I'm interested in the room at Victory Valley Lodge. I can move in April 1, 2026. I work in the valley.
Also reach the office at leeparsonsbusiness@gmail.com if needed.
`;

const spareRoom = `
SpareRoom inquiry

Hi, I'm Jordan Hale. You can reach me at jordan.hale@yahoo.com or 818-555-0199.
Looking at WEST's Bohemian USC Mansion. Move-in date: June 15.
`;

const sms = `Hey this is Alex Chen. Saw the Fig House post. Can move in ASAP. Text me at 213.555.0177`;

const facebook = `
Facebook Messenger
Priya Nair
priya.nair88@icloud.com
interested in figueroa house, available March
`;

const emailOnly = `Please contact me at dana.brooks@gmail.com about a room`;
const phoneOnly = `Call me 310-555-0123 about the room`;
const messageOnly = `looking for a room near campus next month, thanks`;

const labeled = `
Full Name: Elena Vasquez
Email: elena.v@usc.edu
Phone: +1 (424) 555-0160
Property Interest: Fig House
Move-In Date: 02/01/2027
Graduate student, quiet, nonsmoker.
`;

const maria = parseLeadPaste(craigslist);
assert.equal(maria.fullName, "Maria Santos");
assert.equal(maria.email, "maria.santos@gmail.com");
assert.equal(maria.phone, "(323) 555-0148");
assert.equal(maria.propertyInterest, "VICTORY Valley Lodge");
assert.equal(maria.moveInDate, "April 1, 2026");
assert.equal(maria.source, "CRAIGSLIST");
assert.ok(maria.rawNotes.includes("leeparsonsbusiness@gmail.com"));
assert.ok(maria.rawNotes.includes("Victory Valley Lodge"));

const jordan = parseLeadPaste(spareRoom);
assert.equal(jordan.fullName, "Jordan Hale");
assert.equal(jordan.email, "jordan.hale@yahoo.com");
assert.equal(jordan.phone, "(818) 555-0199");
assert.equal(jordan.propertyInterest, "WEST's Bohemian USC Mansion");
assert.equal(jordan.moveInDate, "June 15");
assert.equal(jordan.source, "SPAREROOM");

const alex = parseLeadPaste(sms);
assert.equal(alex.fullName, "Alex Chen");
assert.equal(alex.email, "");
assert.equal(alex.phone, "(213) 555-0177");
assert.equal(alex.propertyInterest, "Fig House");
assert.equal(alex.moveInDate, "ASAP");
assert.equal(alex.source, "SMS");

const priya = parseLeadPaste(facebook);
assert.equal(priya.fullName, "Priya Nair");
assert.equal(priya.email, "priya.nair88@icloud.com");
assert.equal(priya.propertyInterest, "Fig House");
assert.equal(priya.moveInDate, "March");
assert.equal(priya.source, "FACEBOOK");

const dana = parseLeadPaste(emailOnly);
assert.equal(dana.fullName, "");
assert.equal(dana.email, "dana.brooks@gmail.com");
assert.equal(dana.propertyInterest, UNASSIGNED_PROPERTY);
assert.equal(dana.source, "EMAIL");

const caller = parseLeadPaste(phoneOnly);
assert.equal(caller.fullName, "");
assert.equal(caller.phone, "(310) 555-0123");
assert.equal(caller.propertyInterest, UNASSIGNED_PROPERTY);

const note = parseLeadPaste(messageOnly);
assert.equal(note.fullName, "");
assert.equal(note.email, "");
assert.equal(note.phone, "");
assert.equal(note.propertyInterest, UNASSIGNED_PROPERTY);
assert.ok(note.rawNotes.includes("looking for a room"));

const elena = parseLeadPaste(labeled);
assert.equal(elena.fullName, "Elena Vasquez");
assert.equal(elena.email, "elena.v@usc.edu");
assert.equal(elena.phone, "(424) 555-0160");
assert.equal(elena.propertyInterest, "Fig House");
assert.equal(elena.moveInDate, "02/01/2027");

assert.equal(canSubmitLead({ name: "", email: "", phone: "", rawNotes: "" }), false);
assert.equal(canSubmitLead({ name: "", email: "", phone: "", rawNotes: messageOnly }), true);
assert.equal(canSubmitLead({ name: "", email: "a@b.co", phone: "", rawNotes: "" }), true);
assert.equal(canSubmitLead({ name: "Sam", email: "", phone: "", rawNotes: "" }), true);

assert.equal(
  inferLeadName({ name: "", email: "dana.brooks@gmail.com", phone: "", rawNotes: emailOnly }),
  "Dana Brooks"
);
assert.equal(
  inferLeadName({ name: "  Maria Santos ", email: "", phone: "", rawNotes: "" }),
  "Maria Santos"
);
assert.match(
  inferLeadName({
    name: "",
    email: "",
    phone: "",
    rawNotes: messageOnly,
    now: new Date("2026-04-01T22:45:00Z"),
  }),
  /^Pasted lead · /
);

const payload = buildAddLeadPayload({
  name: "Maria Santos",
  email: "maria.santos@gmail.com",
  phone: "(323) 555-0148",
  propertyInterest: maria.propertyInterest,
  moveInDate: maria.moveInDate,
  source: maria.source,
  rawNotes: craigslist,
});
assert.equal(payload.action, "addLead");
assert.equal(payload.name, "Maria Santos");
assert.equal(payload.message, craigslist);
assert.equal(payload.notes, craigslist);
assert.equal(payload.initialMessage, craigslist);
assert.equal(payload.status, "New Lead");
assert.equal(payload.backgroundStatus, READY_FOR_EMPLOYMENT);
assert.equal(payload.BackgroundStatus, READY_FOR_EMPLOYMENT);
assert.equal(payload.notified, "No");
assert.equal(payload.propertyInterest, "VICTORY Valley Lodge");
assert.equal(payload.moveInDate, "April 1, 2026");

const blankProperty = buildAddLeadPayload({
  name: "Sam",
  email: "",
  phone: "",
  propertyInterest: "",
  moveInDate: "",
  source: "",
  rawNotes: "hello",
});
assert.equal(blankProperty.propertyInterest, UNASSIGNED_PROPERTY);
assert.equal(blankProperty.source, "PASTE");
assert.equal(blankProperty.message, "hello");

console.log("parseLeadPaste tests passed");
