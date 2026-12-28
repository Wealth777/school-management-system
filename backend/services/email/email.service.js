const nodemailer = require("nodemailer");
const env = require("../../config/env.js");

let transporter;

function getTransporter() {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASSWORD || !env.EMAIL_FROM) {
    throw new Error("Email delivery is not configured");
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASSWORD,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  }

  return transporter;
}

async function sendVerificationCode({ email, fullName, code }) {
  const safeName = String(fullName || "there").replace(/[<>]/g, "");
  const text =
    "Hello " + safeName + ",\n\n" +
    "Your school proprietor email verification code is " + code + ".\n" +
    "The code expires in 10 minutes. Do not share this code.\n\n" +
    "If you did not start this registration, ignore this email.";

  return getTransporter().sendMail({
    from: env.EMAIL_FROM,
    to: email,
    subject: "Verify your school proprietor email",
    text,
  });
}


async function sendProprietorInvitation({ email, schoolName, setupUrl, expiresAt }) {
  const text = "You have been invited to complete proprietor setup for " + schoolName + ".\\n\\n" +
    "Open this secure one-time link: " + setupUrl + "\\n" +
    "The invitation expires at " + new Date(expiresAt).toISOString() + ".\\n\\n" +
    "If you were not expecting this invitation, contact the platform administrator.";
  return getTransporter().sendMail({
    from: env.EMAIL_FROM, to: email,
    subject: "Complete proprietor setup for " + schoolName, text,
  });
}
module.exports = { sendVerificationCode, sendProprietorInvitation };
