const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");
const dotenv = require("dotenv");

const envResult = dotenv.config();

if (envResult.error) {
  console.error("Failed to load .env file:", envResult.error.message);
}

const app = express();
const PORT = process.env.PORT || 5000;
const EMAIL = process.env.EMAIL;
const APP_PASSWORD = process.env.APP_PASSWORD;
const CONTACT_TO = process.env.CONTACT_TO || EMAIL;

app.use(cors());
app.use(express.json());

if (!EMAIL || !APP_PASSWORD) {
  console.error("Missing email configuration. Check EMAIL and APP_PASSWORD in .env");
} else {
  console.log("Email configuration loaded:", {
    emailConfigured: Boolean(EMAIL),
    appPasswordConfigured: Boolean(APP_PASSWORD),
    contactToConfigured: Boolean(CONTACT_TO),
  });
}

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  requireTLS: true,
  auth: {
    user: EMAIL,
    pass: APP_PASSWORD,
  },
});

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

async function verifyEmailTransporter() {
  try {
    await transporter.verify();
    console.log("Gmail transporter is ready to send email");
  } catch (error) {
    console.error("Gmail transporter verification failed");
    console.error("Message:", error.message);
    console.error("Code:", error.code);
    console.error("Response:", error.response);
  }
}

app.post("/send-email", async (req, res) => {
  const { name, email, message } = req.body;

  if (!EMAIL || !APP_PASSWORD) {
    return res.status(500).json({
      success: false,
      error: "Email server is missing EMAIL or APP_PASSWORD configuration.",
    });
  }

  if (!name || !email || !message) {
    return res.status(400).json({
      success: false,
      error: "Name, email, and message are required.",
    });
  }

  try {
    const info = await transporter.sendMail({
      from: `"Portfolio Contact Form" <${EMAIL}>`,
      to: CONTACT_TO,
      replyTo: email,
      subject: `Portfolio Contact - ${name}`,
      html: `
        <h2>New Portfolio Message</h2>
        <p><b>Name:</b> ${escapeHtml(name)}</p>
        <p><b>Email:</b> ${escapeHtml(email)}</p>
        <p><b>Message:</b></p>
        <p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>
      `,
    });

    console.log("Email sent successfully:", info.messageId);

    return res.json({
      success: true,
      message: "Email sent successfully.",
      messageId: info.messageId,
    });
  } catch (error) {
    console.error("Email sending failed");
    console.error("Message:", error.message);
    console.error("Code:", error.code);
    console.error("Response:", error.response);

    return res.status(500).json({
      success: false,
      error: error.message || "Failed to send email.",
      code: error.code,
      response: error.response,
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running ${PORT}`);
  verifyEmailTransporter();
});
