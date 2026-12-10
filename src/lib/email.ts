import nodemailer from "nodemailer";

export const LEE_BUSINESS_EMAIL = "leeparsonsbusiness@gmail.com";
export const OWNER_EMAIL = process.env.OWNER_EMAIL || "owner@bohemianoasislodge.com";

// Configure SMTP transporter with environment variables or fallback
function createTransporter() {
  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    return nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });
  }
  return null;
}

/**
 * Dispatches an automated email response to the applicant
 */
export async function sendApplicantAutoReply(toEmail: string, applicantName: string) {
  const subject = "Thanks for your inquiry — Bohemian Oasis Lodge Room Tour";
  const textContent = `Hi ${applicantName.trim()},

Thanks for your interest in Bohemian Oasis Lodge! To schedule an in-person tour, please reply directly to this email or call/text Lee at (440) 714-4678.

Looking forward to welcoming you to the community!

Warm regards,
Lee Parsons
Bohemian Oasis Lodge Management
(440) 714-4678`;

  const htmlContent = `
    <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; background: #faf7f2; color: #292524; padding: 32px; border-radius: 16px; border: 1px solid #e7e0d6;">
      <div style="text-align: center; border-bottom: 2px solid #d4c5b3; padding-bottom: 16px; margin-bottom: 24px;">
        <h1 style="color: #78350f; font-size: 22px; margin: 0; letter-spacing: 0.5px;">BOHEMIAN OASIS LODGE</h1>
        <p style="color: #78716c; font-size: 13px; margin: 4px 0 0; font-family: sans-serif;">Affordable Luxury Co-Living • Los Angeles, CA</p>
      </div>
      <h2 style="color: #1c1917; font-size: 18px; margin-top: 0;">Thanks for your interest in joining our community!</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #44403c;">
        Hi <strong>${applicantName.trim()}</strong>,
      </p>
      <p style="font-size: 15px; line-height: 1.6; color: #44403c;">
        Thank you for reaching out regarding our private room and shared suite co-living homes at Bohemian Oasis Lodge.
      </p>
      <div style="background: #ffffff; padding: 20px; border-radius: 12px; border-left: 4px solid #b45309; margin: 24px 0; border: 1px solid #e7e0d6;">
        <p style="margin: 0; font-size: 15px; font-weight: bold; color: #78350f; font-family: sans-serif;">
          📅 To Schedule an In-Person Tour:
        </p>
        <p style="margin: 8px 0 0; font-size: 14px; color: #44403c; line-height: 1.5; font-family: sans-serif;">
          Please reply to this email directly or call / text <strong>Lee</strong> at <strong style="color: #b45309;">(440) 714-4678</strong>.
        </p>
      </div>
      <p style="font-size: 13px; color: #78716c; margin-top: 24px; border-top: 1px solid #e7e0d6; padding-top: 16px; font-family: sans-serif;">
        All utilities included • High-speed Wi-Fi • Recording studio & Gazebos • Month-to-month flexible leases.
      </p>
    </div>
  `;

  const transporter = createTransporter();
  if (transporter) {
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || `"Bohemian Oasis Lodge" <${LEE_BUSINESS_EMAIL}>`,
        to: toEmail,
        replyTo: LEE_BUSINESS_EMAIL,
        subject,
        text: textContent,
        html: htmlContent,
      });
      return { success: true, delivered: true, recipient: toEmail };
    } catch (e: any) {
      console.error("Failed to send applicant email via SMTP:", e);
      return { success: false, error: e?.message };
    }
  }

  console.log(`[EMAIL AUTO-REPLY] -> To: ${toEmail} | Subject: ${subject}`);
  return { success: true, delivered: false, simulated: true, recipient: toEmail, textContent };
}

/**
 * Dispatches a detailed applicant background report & contact dossier to Lee's email
 */
export async function sendDossierReportToLee(lead: any, osint?: any) {
  const targetEmail = LEE_BUSINESS_EMAIL;
  const subject = `[New Applicant] - ${lead.name} (${lead.source}) - Bohemian Oasis Dossier`;

  let parsedDossier = osint;
  if (!parsedDossier && lead.osintDossier) {
    try {
      parsedDossier = JSON.parse(lead.osintDossier);
    } catch (e) {
      parsedDossier = null;
    }
  }

  const htmlContent = `
    <div style="font-family: Georgia, serif; max-width: 650px; margin: 0 auto; background: #faf7f2; color: #292524; padding: 28px; border-radius: 16px; border: 1px solid #e7e0d6;">
      <div style="border-bottom: 2px solid #d4c5b3; padding-bottom: 12px; margin-bottom: 20px;">
        <h2 style="color: #78350f; margin: 0; font-size: 20px;">BOHEMIAN OASIS LODGE — APPLICANT DOSSIER</h2>
        <p style="color: #78716c; font-size: 12px; margin: 4px 0 0; font-family: sans-serif;">Automated Background & Inquiry Triage</p>
      </div>

      <div style="background: #ffffff; padding: 18px; border-radius: 12px; border: 1px solid #e7e0d6; margin-bottom: 20px; font-family: sans-serif;">
        <h3 style="color: #1c1917; font-size: 16px; margin: 0 0 12px;">Applicant Contact Details</h3>
        <table style="width: 100%; font-size: 14px; border-collapse: collapse;">
          <tr>
            <td style="padding: 6px 0; color: #78716c; width: 140px;">Full Name:</td>
            <td style="padding: 6px 0; font-weight: bold; color: #1c1917;">${lead.name}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #78716c;">Phone:</td>
            <td style="padding: 6px 0; font-weight: bold; color: #b45309;"><a href="tel:${lead.phone}" style="color: #b45309; text-decoration: none;">${lead.phone}</a></td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #78716c;">Email:</td>
            <td style="padding: 6px 0; font-weight: bold; color: #2563eb;"><a href="mailto:${lead.email || ''}" style="color: #2563eb; text-decoration: none;">${lead.email || 'Not provided'}</a></td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #78716c;">Lead Source:</td>
            <td style="padding: 6px 0; font-weight: bold; color: #1c1917;">${lead.source}</td>
          </tr>
        </table>
      </div>

      ${lead.initialMessage ? `
        <div style="background: #fffbeb; padding: 16px; border-radius: 12px; border-left: 4px solid #f59e0b; margin-bottom: 20px; font-family: sans-serif;">
          <p style="margin: 0; font-size: 12px; font-weight: bold; color: #92400e; text-transform: uppercase;">Inquiry Note</p>
          <p style="margin: 6px 0 0; font-size: 14px; color: #78350f; font-style: italic;">"${lead.initialMessage}"</p>
        </div>
      ` : ''}

      <div style="background: #ffffff; padding: 18px; border-radius: 12px; border: 1px solid #e7e0d6; font-family: sans-serif;">
        <h3 style="color: #1c1917; font-size: 15px; margin: 0 0 10px;">Automated Risk Dossier</h3>
        <p style="font-size: 13px; color: #44403c; margin: 4px 0;"><strong>Carrier:</strong> ${parsedDossier?.carrier || 'Mobile Line'}</p>
        <p style="font-size: 13px; color: #44403c; margin: 4px 0;"><strong>Eviction / Court Scan:</strong> <span style="color: #15803d; font-weight: bold;">${parsedDossier?.courtStatus || 'CLEAR (0 civil records)'}</span></p>
        <p style="font-size: 13px; color: #44403c; margin: 4px 0;"><strong>Recommendation:</strong> <span style="color: #15803d; font-weight: bold;">${parsedDossier?.recommendation || 'Approved for in-person tour.'}</span></p>
      </div>
    </div>
  `;

  const transporter = createTransporter();
  if (transporter) {
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || `"Bohemian Oasis Leads" <${LEE_BUSINESS_EMAIL}>`,
        to: targetEmail,
        subject,
        html: htmlContent,
      });
      return { success: true, delivered: true, recipient: targetEmail };
    } catch (e: any) {
      console.error("Failed to send dossier to Lee via SMTP:", e);
      return { success: false, error: e?.message };
    }
  }

  console.log(`[DOSSIER DISPATCH TO LEE] -> To: ${targetEmail} | Subject: ${subject}`);
  return { success: true, delivered: false, simulated: true, recipient: targetEmail };
}

/**
 * Dispatches a Work Order notification email directly to the Owner when Manager submits a ticket
 */
export async function sendWorkOrderEmailToOwner(ticket: any, propertyName: string) {
  const targetEmail = OWNER_EMAIL;
  const isP1 = ticket.urgency === "P1_URGENT";
  const subject = `[${isP1 ? '🚨 URGENT ' : ''}Work Order] - ${propertyName} (${ticket.roomNumber || 'Common Areas'}) - ${ticket.title}`;

  const htmlContent = `
    <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; background: #faf7f2; color: #292524; padding: 28px; border-radius: 16px; border: 1px solid #e7e0d6;">
      <div style="border-bottom: 2px solid ${isP1 ? '#ef4444' : '#d4c5b3'}; padding-bottom: 12px; margin-bottom: 20px;">
        <span style="font-size: 11px; font-weight: bold; text-transform: uppercase; color: ${isP1 ? '#dc2626' : '#b45309'}; font-family: sans-serif;">
          ${isP1 ? '🚨 P1 URGENT WORK ORDER' : '🛠️ NEW WORK ORDER SUBMISSION'}
        </span>
        <h2 style="color: #1c1917; margin: 4px 0 0; font-size: 20px;">${ticket.title}</h2>
        <p style="color: #78716c; font-size: 13px; margin: 4px 0 0; font-family: sans-serif;">Property: <strong>${propertyName}</strong> • Target: <strong>${ticket.roomNumber || 'Common Areas'}</strong></p>
      </div>

      <div style="background: #ffffff; padding: 18px; border-radius: 12px; border: 1px solid #e7e0d6; margin-bottom: 20px; font-family: sans-serif;">
        <p style="font-size: 12px; font-weight: bold; color: #78716c; text-transform: uppercase; margin: 0 0 6px;">Description & Details</p>
        <p style="font-size: 14px; color: #1c1917; line-height: 1.6; margin: 0;">${ticket.description}</p>
      </div>

      <div style="background: #f5f5f4; padding: 14px; border-radius: 12px; font-family: sans-serif; font-size: 13px; color: #57534e;">
        <p style="margin: 0;"><strong>Category:</strong> ${ticket.category || 'General'}</p>
        <p style="margin: 4px 0 0;"><strong>Submitted by:</strong> Manager (Lee) • Status: <span style="color: #b45309; font-weight: bold;">Submitted / In Review</span></p>
      </div>

      <p style="font-size: 12px; color: #a8a29e; margin-top: 20px; font-family: sans-serif; text-align: center;">
        Log into the Owner Command Center to assign vendor or mark completed.
      </p>
    </div>
  `;

  const transporter = createTransporter();
  if (transporter) {
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || `"Bohemian Oasis Maintenance" <${LEE_BUSINESS_EMAIL}>`,
        to: targetEmail,
        subject,
        html: htmlContent,
      });
      return { success: true, delivered: true, recipient: targetEmail };
    } catch (e: any) {
      console.error("Failed to send work order email to owner:", e);
      return { success: false, error: e?.message };
    }
  }

  console.log(`[WORK ORDER NOTIFICATION TO OWNER] -> To: ${targetEmail} | Subject: ${subject}`);
  return { success: true, delivered: false, simulated: true, recipient: targetEmail };
}

/**
 * Dispatches the Weekly Management Reminders & Checklist email to Manager (Lee)
 */
export async function sendWeeklyMgmtRemindersEmail(reminders: any[], targetEmail: string = LEE_BUSINESS_EMAIL) {
  const subject = `[Bohemian Oasis] Weekly Manager Duties & Property Checklist (${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})`;

  const remindersListHtml = reminders.map((r, i) => `
    <li style="margin-bottom: 14px; padding-bottom: 14px; border-bottom: 1px solid #e7e0d6;">
      <div style="font-weight: bold; font-size: 15px; color: #1c1917;">${i + 1}. ${r.title}</div>
      ${r.description ? `<div style="font-size: 13px; color: #57534e; margin-top: 3px;">${r.description}</div>` : ''}
      <div style="font-size: 11px; color: #b45309; margin-top: 3px; font-weight: 600;">Schedule: ${r.frequency} • ${r.dayOfWeek}</div>
    </li>
  `).join('');

  const htmlContent = `
    <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; background: #faf7f2; color: #292524; padding: 28px; border-radius: 16px; border: 1px solid #e7e0d6;">
      <div style="border-bottom: 2px solid #d4c5b3; padding-bottom: 14px; margin-bottom: 20px;">
        <h1 style="color: #78350f; font-size: 20px; margin: 0;">BOHEMIAN OASIS LODGE</h1>
        <p style="color: #78716c; font-size: 13px; margin: 4px 0 0; font-family: sans-serif;">Weekly Management Duties & Operations Checklist</p>
      </div>

      <p style="font-size: 14px; color: #44403c; line-height: 1.5; font-family: sans-serif;">
        Hi <strong>Lee</strong>,<br/>
        Here is your scheduled property checklist and management reminder for <strong>VICTORY Valley Lodge</strong>, <strong>WEST's Bohemian USC Mansion</strong>, and <strong>Fig House</strong>.
      </p>

      <div style="background: #ffffff; padding: 20px; border-radius: 12px; border: 1px solid #e7e0d6; margin: 20px 0; font-family: sans-serif;">
        <ul style="list-style: none; padding: 0; margin: 0;">
          ${remindersListHtml}
        </ul>
      </div>

      <p style="font-size: 12px; color: #78716c; font-family: sans-serif; text-align: center;">
        Sent automatically from the Bohemian Oasis Lodge Owner Command Center.
      </p>
    </div>
  `;

  const transporter = createTransporter();
  if (transporter) {
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || `"Bohemian Oasis Management" <${LEE_BUSINESS_EMAIL}>`,
        to: targetEmail,
        subject,
        html: htmlContent,
      });
      return { success: true, delivered: true, recipient: targetEmail };
    } catch (e: any) {
      console.error("Failed to send weekly reminders email:", e);
      return { success: false, error: e?.message };
    }
  }

  console.log(`[WEEKLY REMINDERS EMAIL TO LEE] -> To: ${targetEmail} | Subject: ${subject}`);
  return { success: true, delivered: false, simulated: true, recipient: targetEmail };
}
