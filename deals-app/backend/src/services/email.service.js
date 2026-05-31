const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.EMAIL_FROM || 'hello@dealsottawa.ca';

async function sendWelcomeEmail(user) {
  await resend.emails.send({
    from: FROM,
    to: user.email,
    subject: "Welcome to DEALS — Your savings start now 🎉",
    html: `
      <div style="font-family:'DM Sans',sans-serif;max-width:600px;margin:0 auto;background:#F8F7F4;padding:40px 20px">
        <div style="text-align:center;margin-bottom:32px">
          <h1 style="font-family:'Syne',sans-serif;color:#FF4D00;font-size:48px;margin:0">DEALS</h1>
          <p style="color:#6B7280;margin:8px 0 0">Ottawa's premium discount club</p>
        </div>
        <div style="background:white;border-radius:16px;padding:32px">
          <h2 style="color:#1A1A2E;font-size:24px;margin:0 0 16px">Hey ${user.firstName}! Welcome aboard 👋</h2>
          <p style="color:#6B7280;line-height:1.6">You're now a DEALS member. Here's how to get started:</p>
          <ol style="color:#1A1A2E;line-height:2">
            <li>Browse deals near you in the <strong>Discover</strong> tab</li>
            <li>Tap <strong>Redeem Now</strong> on any deal</li>
            <li>Show the QR code to your server</li>
            <li>Watch your savings add up!</li>
          </ol>
          <div style="margin-top:24px;text-align:center">
            <a href="${process.env.FRONTEND_URL}" style="background:#FF4D00;color:white;padding:14px 32px;border-radius:100px;text-decoration:none;font-weight:700;font-size:16px">Start Saving Now →</a>
          </div>
        </div>
        <p style="text-align:center;color:#6B7280;font-size:12px;margin-top:24px">The app that pays for itself in one dinner.</p>
      </div>
    `
  });
}

async function sendPasswordResetEmail(user, resetToken) {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
  await resend.emails.send({
    from: FROM,
    to: user.email,
    subject: "Reset your DEALS password",
    html: `
      <div style="font-family:'DM Sans',sans-serif;max-width:600px;margin:0 auto;padding:40px 20px">
        <h1 style="color:#FF4D00;font-size:36px">DEALS</h1>
        <h2>Password Reset</h2>
        <p>Click the link below to reset your password. This link expires in 1 hour.</p>
        <a href="${resetUrl}" style="background:#FF4D00;color:white;padding:14px 32px;border-radius:100px;text-decoration:none;font-weight:700">Reset Password</a>
        <p style="color:#6B7280;font-size:12px;margin-top:24px">If you didn't request this, ignore this email.</p>
      </div>
    `
  });
}

async function sendPaymentFailedEmail(user) {
  await resend.emails.send({
    from: FROM,
    to: user.email,
    subject: "Action required: DEALS payment failed",
    html: `
      <div style="font-family:'DM Sans',sans-serif;max-width:600px;margin:0 auto;padding:40px 20px">
        <h1 style="color:#FF4D00">DEALS</h1>
        <h2>Your payment didn't go through</h2>
        <p>We couldn't process your subscription payment. You have a 3-day grace period to update your payment info.</p>
        <a href="${process.env.FRONTEND_URL}/account/billing" style="background:#EF4444;color:white;padding:14px 32px;border-radius:100px;text-decoration:none;font-weight:700">Update Payment Info</a>
      </div>
    `
  });
}

async function sendMerchantApprovalEmail(merchant) {
  await resend.emails.send({
    from: FROM,
    to: merchant.contactEmail,
    subject: "🎉 Your DEALS merchant account is approved!",
    html: `
      <div style="font-family:'DM Sans',sans-serif;max-width:600px;margin:0 auto;padding:40px 20px">
        <h1 style="color:#FF4D00">DEALS</h1>
        <h2>Welcome to DEALS, ${merchant.businessName}!</h2>
        <p>Your merchant account has been approved. You can now log in and create your first deal.</p>
        <a href="${process.env.FRONTEND_URL}/merchant/dashboard" style="background:#FF4D00;color:white;padding:14px 32px;border-radius:100px;text-decoration:none;font-weight:700">Go to Dashboard</a>
      </div>
    `
  });
}

async function sendMonthlySummaryEmail(user, savings) {
  await resend.emails.send({
    from: FROM,
    to: user.email,
    subject: `Your DEALS savings recap — you saved $${savings.total}! 🎊`,
    html: `
      <div style="font-family:'DM Sans',sans-serif;max-width:600px;margin:0 auto;background:#F8F7F4;padding:40px 20px">
        <h1 style="color:#FF4D00;text-align:center">DEALS</h1>
        <div style="background:white;border-radius:16px;padding:32px;text-align:center">
          <p style="color:#6B7280">Last month you saved</p>
          <p style="font-size:64px;font-weight:900;color:#FF4D00;margin:8px 0">$${savings.total}</p>
          <p style="color:#6B7280">That's ${savings.roi}x your subscription cost!</p>
          <hr style="border:1px solid #F8F7F4;margin:24px 0">
          <p><strong>${savings.dealCount}</strong> deals redeemed</p>
          <p>Top spot: <strong>${savings.topMerchant}</strong></p>
        </div>
        <p style="text-align:center;color:#6B7280;margin-top:24px;font-size:12px">The app that pays for itself in one dinner.</p>
      </div>
    `
  });
}

module.exports = { sendWelcomeEmail, sendPasswordResetEmail, sendPaymentFailedEmail, sendMerchantApprovalEmail, sendMonthlySummaryEmail };
