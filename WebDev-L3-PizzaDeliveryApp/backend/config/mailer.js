const nodemailer = require('nodemailer');

let transporter;
const isConfigured = () => Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS.replace(/\s/g, ''),
      },
    });
  }
  return transporter;
};

// When EMAIL_USER / EMAIL_PASS are empty, the mail is printed to the console
// so the whole flow can still be tested locally.
async function sendMail({ to, subject, html, text }) {
  if (!isConfigured()) {
    if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
      throw new Error('Email is not configured. Set EMAIL_USER and EMAIL_PASS.');
    }
    console.log(`\n[mail not configured] To: ${to}\nSubject: ${subject}\n${text || html}\n`);
    return;
  }
  await getTransporter().sendMail({
    from: `"Ovenly Pizza" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
    text,
  });
}

module.exports = { sendMail, isConfigured };
