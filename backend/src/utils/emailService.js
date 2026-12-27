import nodemailer from 'nodemailer';

export const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const getTransporter = () => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }

  const host = process.env.SMTP_HOST || '';
  if (host.includes('gmail') || (!host && process.env.SMTP_USER.endsWith('@gmail.com'))) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  return nodemailer.createTransport({
    host: host || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 465,
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const wrapBrandEmail = (title, bodyHtml) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:#FFFCF7;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#25233A;">
  <div style="max-width:600px;margin:24px auto;background:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #EDE9FE;box-shadow:0 8px 24px rgba(139,92,246,0.08);">
    <div style="background:linear-gradient(135deg,#8B5CF6,#A78BFA);padding:28px 24px;text-align:center;">
      <h1 style="margin:0;color:#FFFFFF;font-size:26px;letter-spacing:-0.5px;">ColourNest.in</h1>
      <p style="margin:6px 0 0;color:#FDE68A;font-size:13px;font-weight:600;">Little Hands, Big Creativity!</p>
    </div>
    <div style="padding:28px 24px;line-height:1.6;">
      ${bodyHtml}
    </div>
    <div style="background:#F5F3FF;padding:18px 24px;text-align:center;font-size:12px;color:#6B7280;">
      <p style="margin:0 0 4px;">Digital Printable E-Books for Kids (Ages 2–6)</p>
      <p style="margin:0;">Need help? Reply to <a href="mailto:hello@colournest.in" style="color:#8B5CF6;">hello@colournest.in</a> &bull; <a href="https://colournest.in" style="color:#8B5CF6;">colournest.in</a></p>
    </div>
  </div>
</body>
</html>
`;

export const sendEmail = async ({ to, subject, html }) => {
  const transporter = getTransporter();
  if (!transporter) {
    console.log(`[Email Preview - SMTP not configured] To: ${to} | Subject: ${subject}`);
    return { simulated: true };
  }
  const defaultFrom = process.env.SMTP_USER
    ? `ColourNest <${process.env.SMTP_USER}>`
    : 'ColourNest <orders@colournest.in>';

  return transporter.sendMail({
    from: process.env.EMAIL_FROM || defaultFrom,
    to,
    subject,
    html,
  });
};

export const sendOrderConfirmationEmail = async ({ order, downloadLinks, generatedPassword = null }) => {
  const itemsHtml = downloadLinks
    .map(
      (item) => `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:14px;margin-bottom:10px;background:#FFFCF7;border:1px solid #F3E8FF;border-radius:12px;">
        <div>
          <strong style="color:#25233A;font-size:15px;">${escapeHtml(item.title)}</strong>
          <div style="font-size:12px;color:#6B7280;margin-top:2px;">Printable PDF E-Book</div>
        </div>
        <a href="${item.downloadUrl}" style="background:#8B5CF6;color:#FFFFFF;text-decoration:none;padding:9px 16px;border-radius:999px;font-size:13px;font-weight:600;display:inline-block;">Download PDF</a>
      </div>`
    )
    .join('');

  const html = wrapBrandEmail(
    `Your ColourNest Order ${escapeHtml(order.orderNumber)} is Ready!`,
    `
      <h2 style="margin-top:0;color:#25233A;">Thank you, ${escapeHtml(order.customerName)}!</h2>
      <p>Your payment of <strong>&#8377;${escapeHtml(order.totalAmount)}</strong> has been confirmed for Order <strong>#${escapeHtml(order.orderNumber)}</strong>.</p>
      <div style="background:#FEF3C7;border-left:4px solid #F59E0B;padding:10px 14px;border-radius:8px;font-size:13px;margin:16px 0;">
        <strong>Digital Product Notice:</strong> No physical item will be shipped. Your printable PDF e-books are ready below!
      </div>
      <h3 style="color:#8B5CF6;margin-bottom:12px;">Your Instant Downloads</h3>
      ${itemsHtml}
      ${
        generatedPassword
          ? `<div style="background:#F5F3FF;border:1px solid #DDD6FE;padding:12px 14px;border-radius:12px;font-size:13px;margin-top:16px;">
              <strong>Your ColourNest Account Is Ready!</strong><br/>
              Email: <strong>${escapeHtml(order.customerEmail)}</strong><br/>
              Temporary Password: <strong>${escapeHtml(generatedPassword)}</strong><br/>
              <span style="font-size:12px;color:#6B7280;">You are automatically signed in on ColourNest.in and can change your password anytime via Forgot Password.</span>
            </div>`
          : ''
      }
      <p style="font-size:13px;color:#6B7280;margin-top:18px;">
        Note: For security, direct links in this email expire in 15 minutes. You can re-download your purchased books anytime from <strong>My Downloads</strong> in your ColourNest account.
      </p>
    `
  );

  return sendEmail({
    to: order.customerEmail,
    subject: `Your ColourNest E-Books Are Ready! (#${order.orderNumber})`,
    html,
  });
};

export const sendPasswordResetEmail = async ({ user, resetUrl }) => {
  const html = wrapBrandEmail(
    'Reset Your ColourNest Password',
    `
      <h2 style="margin-top:0;color:#25233A;">Hi ${user.name},</h2>
      <p>We received a request to reset your ColourNest account password. Click the button below to choose a new password:</p>
      <div style="text-align:center;margin:24px 0;">
        <a href="${resetUrl}" style="background:#8B5CF6;color:#FFFFFF;text-decoration:none;padding:12px 28px;border-radius:999px;font-weight:600;display:inline-block;">Reset Password</a>
      </div>
      <p style="font-size:13px;color:#6B7280;">This link will expire in 30 minutes. If you didn't request this, you can safely ignore this email.</p>
    `
  );

  return sendEmail({
    to: user.email,
    subject: 'Reset Your ColourNest.in Password',
    html,
  });
};
