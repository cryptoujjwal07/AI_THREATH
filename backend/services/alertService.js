/**
 * Alert Service - Sends email notifications for detected attacks
 */
const nodemailer = require("nodemailer");

// Create transporter (configure SMTP in .env)
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: parseInt(process.env.SMTP_PORT || "587"),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

/**
 * Send attack alert email.
 * @param {Object} log - The attack log entry
 * @param {String} toEmail - Recipient email address
 */
const sendAttackAlert = async (log, toEmail) => {
  if (!process.env.SMTP_USER || !toEmail) return;

  const riskColor = { low: "#22c55e", medium: "#f59e0b", high: "#ef4444", critical: "#7c3aed" };
  const color = riskColor[log.riskLevel] || "#ef4444";
  const time = new Date(log.createdAt).toUTCString();

  const html = `
    <div style="font-family: monospace; background: #0f172a; color: #e2e8f0; padding: 24px; border-radius: 8px;">
      <h2 style="color: ${color}; margin: 0 0 16px;">⚠️ Attack Detected – ${log.attackType?.toUpperCase().replace("_", " ")}</h2>
      <table style="width:100%; border-collapse: collapse;">
        <tr><td style="padding:4px 0; color:#94a3b8;">IP Address</td><td style="padding:4px 0;">${log.ip}</td></tr>
        <tr><td style="padding:4px 0; color:#94a3b8;">URL</td><td style="padding:4px 0;">${log.url}</td></tr>
        <tr><td style="padding:4px 0; color:#94a3b8;">Method</td><td style="padding:4px 0;">${log.method}</td></tr>
        <tr><td style="padding:4px 0; color:#94a3b8;">Risk Level</td><td style="padding:4px 0; color:${color}; font-weight:bold;">${log.riskLevel?.toUpperCase()}</td></tr>
        <tr><td style="padding:4px 0; color:#94a3b8;">Risk Score</td><td style="padding:4px 0;">${log.riskScore}/100</td></tr>
        <tr><td style="padding:4px 0; color:#94a3b8;">Confidence</td><td style="padding:4px 0;">${(log.confidence * 100).toFixed(1)}%</td></tr>
        <tr><td style="padding:4px 0; color:#94a3b8;">Time</td><td style="padding:4px 0;">${time}</td></tr>
      </table>
      <p style="margin-top:16px; color:#64748b; font-size:12px;">AI Security Dashboard – Automated Alert</p>
    </div>
  `;

  await transporter.sendMail({
    from: `"AI Security" <${process.env.SMTP_USER}>`,
    to: toEmail,
    subject: `🚨 [${log.riskLevel?.toUpperCase()}] Attack Detected – ${log.attackType}`,
    html,
  });
};

module.exports = { sendAttackAlert };
