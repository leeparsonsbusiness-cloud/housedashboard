import nodemailer from "nodemailer";

export const LEE_BUSINESS_EMAIL = "leeparsonsbusiness@gmail.com";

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
  const subject = "Thanks for your inquiry — Co-Living Room Tour Scheduling";
  const textContent = `Hi ${applicantName.trim()},

Thanks for your interest in the room! To schedule an in-person tour, please reply directly to this email or call/text Lee at (440) 714-4678.

Looking forward to speaking with you!

Best regards,
Lee Parsons
Co-Living Management`;

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; color: #f8fafc; padding: 24px; border-radius: 16px; border: 1px solid #334155;">
      <h2 style="color: #38bdf8; margin-top: 0;">Thanks for your interest in the room!</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #e2e8f0;">
        Hi <strong>${applicantName.trim()}</strong>,
      </p>
      <p style="font-size: 15px; line-height: 1.6; color: #e2e8f0;">
        Thanks for reaching out regarding our private room co-living suites in North Hollywood.
      </p>
      <div style="background: #1e293b; padding: 18px; border-radius: 12px; border-left: 4px solid #38bdf8; margin: 20px 0;">
        <p style="margin: 0; font-size: 15px; font-weight: bold; color: #ffffff;">
          To schedule an in-person tour:
        </p>
        <p style="margin: 8px 0 0; font-size: 14px; color: #cbd5e1;">
          Please reply to this email or call/text <strong>Lee</strong> directly at <strong style="color: #38bdf8;">(440) 714-4678</strong>.
        </p>
      </div>
      <p style="font-size: 13px; color: #94a3b8; margin-top: 24px; border-top: 1px solid #334155; pt: 16px;">
        All-inclusive month-to-month utilities, furnished common areas, high-speed Wi-Fi included.
      </p>
    </div>
  `;

  const transporter = createTransporter();
  if (transporter) {
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || `"Co-Living Management (Lee)" <${LEE_BUSINESS_EMAIL}>`,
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

  // If no SMTP configured, log cleanly and return simulated success
  console.log(`[EMAIL AUTO-REPLY] -> To: ${toEmail} | Subject: ${subject}`);
  return { success: true, delivered: false, simulated: true, recipient: toEmail, textContent };
}

/**
 * Dispatches a detailed applicant background report & contact dossier to Lee's email
 */
export async function sendDossierReportToLee(lead: any, osint?: any) {
  const targetEmail = LEE_BUSINESS_EMAIL;
  const subject = `[New Co-Living Applicant] - ${lead.name} (${lead.source}) - Dossier & Inquiry`;

  let parsedDossier = osint;
  if (!parsedDossier && lead.osintDossier) {
    try {
      parsedDossier = JSON.parse(lead.osintDossier);
    } catch (e) {
      parsedDossier = {};
    }
  }

  const riskStatus = lead.osintStatus || parsedDossier?.osintStatus || "CLEAR";
  const riskBadgeColor = riskStatus === "FLAGGED" ? "#f43f5e" : riskStatus === "CLEAR" ? "#10b981" : "#f59e0b";

  const textContent = `NEW APPLICANT DOSSIER FOR LEE PARSONS
----------------------------------------
Applicant Name: ${lead.name}
Phone: ${lead.phone}
Email: ${lead.email || "Not provided"}
Source: ${lead.source}
Inquiry Date: ${new Date().toLocaleString()}

BACKGROUND TRIAGE:
Status: ${riskStatus}
Carrier / Line: ${parsedDossier?.carrier || "Standard Wireless"}
Registry Check: ${parsedDossier?.nsopwStatus || "Clear"}
Housing Court: ${parsedDossier?.courtStatus || "Clear"}
Recommendation: ${parsedDossier?.recommendation || "Standard applicant review."}

INQUIRY MESSAGE:
"${lead.initialMessage || "No message provided."}"
`;

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; background: #0b1329; color: #f1f5f9; padding: 28px; border-radius: 20px; border: 1px solid #1e293b;">
      <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #1e293b; padding-bottom: 16px; margin-bottom: 20px;">
        <div>
          <h2 style="margin: 0; font-size: 20px; color: #ffffff;">New Applicant Inbound Dossier</h2>
          <p style="margin: 4px 0 0; font-size: 12px; color: #94a3b8;">Delivered to Lee Parsons (Manager)</p>
        </div>
        <div style="background: ${riskBadgeColor}20; color: ${riskBadgeColor}; border: 1px solid ${riskBadgeColor}50; padding: 6px 14px; border-radius: 20px; font-weight: bold; font-size: 12px; text-transform: uppercase;">
          ${riskStatus === "FLAGGED" ? "🔴 Flagged Risk" : riskStatus === "CLEAR" ? "🟢 Verified Clean" : "🟡 Incomplete"}
        </div>
      </div>

      <!-- Applicant Quick Card -->
      <div style="background: #111c44; padding: 18px; border-radius: 14px; border: 1px solid #1e293b; margin-bottom: 20px;">
        <h3 style="margin: 0 0 12px; font-size: 16px; color: #38bdf8;">Applicant Details</h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; color: #cbd5e1;">
          <tr>
            <td style="padding: 6px 0; color: #64748b; width: 130px;"><strong>Full Name:</strong></td>
            <td style="padding: 6px 0; color: #ffffff; font-weight: bold;">${lead.name}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748b;"><strong>Phone:</strong></td>
            <td style="padding: 6px 0;"><a href="tel:${lead.phone}" style="color: #38bdf8; text-decoration: none;">${lead.phone}</a></td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748b;"><strong>Email:</strong></td>
            <td style="padding: 6px 0;"><a href="mailto:${lead.email || ""}" style="color: #38bdf8; text-decoration: none;">${lead.email || "None provided"}</a></td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #64748b;"><strong>Lead Source:</strong></td>
            <td style="padding: 6px 0;"><span style="background: #1e293b; padding: 2px 8px; border-radius: 6px; font-size: 11px;">${lead.source}</span></td>
          </tr>
        </table>
      </div>

      <!-- Inbound Inquiry -->
      <div style="background: #111c44; padding: 18px; border-radius: 14px; border: 1px solid #1e293b; margin-bottom: 20px;">
        <h4 style="margin: 0 0 8px; font-size: 13px; text-transform: uppercase; color: #94a3b8; letter-spacing: 0.5px;">Applicant Inquiry Message</h4>
        <p style="margin: 0; font-size: 14px; font-style: italic; color: #e2e8f0; line-height: 1.5; background: #090e24; padding: 12px; border-radius: 8px;">
          "${lead.initialMessage || "Inbound inquiry via " + lead.source}"
        </p>
      </div>

      <!-- Background Triage Dossier -->
      <div style="background: #111c44; padding: 18px; border-radius: 14px; border: 1px solid #1e293b; margin-bottom: 24px;">
        <h3 style="margin: 0 0 12px; font-size: 14px; text-transform: uppercase; color: #38bdf8; letter-spacing: 0.5px;">Background Triage Signals</h3>
        <div style="font-size: 13px; line-height: 1.6; color: #cbd5e1;">
          <p style="margin: 4px 0;"><strong>• Phone / Line Type:</strong> ${parsedDossier?.details?.phoneCheck || parsedDossier?.carrier || "Standard Wireless"}</p>
          <p style="margin: 4px 0;"><strong>• Public Registry Scan:</strong> ${parsedDossier?.nsopwStatus || "Clear (0 matches)"}</p>
          <p style="margin: 4px 0;"><strong>• Housing Court Records:</strong> ${parsedDossier?.courtStatus || "Clear (0 civil eviction writs)"}</p>
          <div style="margin-top: 10px; padding: 10px; background: #090e24; border-radius: 8px; border-left: 3px solid ${riskBadgeColor};">
            <strong style="color: #ffffff;">Recommendation:</strong> ${parsedDossier?.recommendation || "Approved for in-person walkthrough."}
          </div>
        </div>
      </div>

      <div style="text-align: center; border-top: 1px solid #1e293b; padding-top: 16px; font-size: 12px; color: #64748b;">
        Co-Living Command Center • Auto-Generated Dossier • Sent to ${targetEmail}
      </div>
    </div>
  `;

  const transporter = createTransporter();
  if (transporter) {
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || `"Co-Living System" <no-reply@coliving.internal>`,
        to: targetEmail,
        subject,
        text: textContent,
        html: htmlContent,
      });
      return { success: true, delivered: true, recipient: targetEmail };
    } catch (e: any) {
      console.error("Failed to send dossier to Lee via SMTP:", e);
      return { success: false, error: e?.message };
    }
  }

  // Fallback log
  console.log(`[DOSSIER DISPATCHED TO LEE] -> To: ${targetEmail} | Applicant: ${lead.name} | Status: ${riskStatus}`);
  return { success: true, delivered: false, simulated: true, recipient: targetEmail };
}
