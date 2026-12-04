const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;
const requestsByIp = new Map();

const cleanText = (value, maxLength) =>
  typeof value === "string"
    ? [...value].filter((character) => {
      const code = character.charCodeAt(0);
      return !(code <= 8 || code === 11 || code === 12 || (code >= 14 && code <= 31) || code === 127);
    }).join("").trim().slice(0, maxLength)
    : "";

const escapeHtml = (value) => value.replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[character]));

const rateLimited = (ip) => {
  const now = Date.now();
  const current = requestsByIp.get(ip);
  if (!current || now - current.startedAt >= WINDOW_MS) {
    requestsByIp.set(ip, { startedAt: now, count: 1 });
    return false;
  }
  current.count += 1;
  return current.count > MAX_REQUESTS;
};

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ success: false, message: "Method not allowed." });
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  if (cleanText(body.website, 200)) {
    return res.status(200).json({ success: true });
  }

  const forwardedFor = req.headers["x-forwarded-for"];
  const ip = (typeof forwardedFor === "string" ? forwardedFor.split(",")[0] : "unknown").trim();
  if (rateLimited(ip)) {
    return res.status(429).json({ success: false, message: "Too many messages. Please try again later." });
  }

  const name = cleanText(body.name, 120);
  const email = cleanText(body.email, 254);
  const phone = cleanText(body.phone, 40);
  const subject = cleanText(body.subject, 160);
  const message = cleanText(body.message, 5000);
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  if (!name || !validEmail || !subject || !message) {
    return res.status(400).json({ success: false, message: "Check the required fields and email address, then try again." });
  }

  const { RESEND_API_KEY, CONTACT_EMAIL, SENDER_EMAIL } = globalThis.process?.env || {};
  if (!RESEND_API_KEY || !CONTACT_EMAIL || !SENDER_EMAIL) {
    return res.status(503).json({ success: false, message: "Our message service is not configured right now. Please try again later." });
  }

  const details = [
    ["Visitor Name", name], ["Visitor Email", email], ["Phone Number", phone || "Not provided"],
    ["Subject", subject], ["Message", message], ["Submission Date", new Date().toISOString()],
  ];
  const html = `<div style="margin:0;background:#f3f5f8;padding:32px;font-family:Arial,sans-serif;color:#172335"><div style="max-width:640px;margin:auto;background:#fff;border-radius:12px;overflow:hidden"><div style="background:#071a31;padding:24px 32px"><strong style="color:#fff;font-size:20px">Bright Marketing</strong></div><div style="padding:28px 32px"><h1 style="font-size:22px;margin:0 0 24px">New Contact Request – Bright Marketing</h1>${details.map(([label, value]) => `<div style="margin:0 0 18px"><strong style="display:block;color:#718096;font-size:12px;text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px">${escapeHtml(label)}</strong><div style="white-space:pre-wrap;overflow-wrap:anywhere">${escapeHtml(value)}</div></div>`).join("")}</div></div></div>`;

  try {
    const delivery = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: SENDER_EMAIL,
        to: [CONTACT_EMAIL],
        reply_to: email,
        subject: `New Contact Request – ${subject}`,
        html,
      }),
    });
    if (!delivery.ok) {
      return res.status(502).json({ success: false, message: "We couldn’t deliver your message right now. Please try again later." });
    }
    return res.status(200).json({ success: true });
  } catch {
    return res.status(502).json({ success: false, message: "We couldn’t connect to our message service. Please try again later." });
  }
}
