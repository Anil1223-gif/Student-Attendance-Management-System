const nodemailer = require("nodemailer");

// Email Configuration
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || "smtp.gmail.com",
  port: process.env.EMAIL_PORT || 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  tls: {
    rejectUnauthorized: false, // for development only
  },
});

// Verify transporter configuration
transporter.verify(function (error, success) {
  if (error) {
    console.error("❌ Email transporter error:", error);
  } else {
    console.log("✅ Email server is ready to send messages");
  }
});

// Send Email Notification
const sendEmailNotification = async (email, subject, message) => {
  try {
    // Check if email is configured
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log("⚠️ Email service not configured - skipping email");
      return false;
    }

    console.log("📧 Attempting to send email to:", email);
    console.log("📧 Subject:", subject);

    const mailOptions = {
      from: process.env.EMAIL_FROM || `FlexTrack <${process.env.EMAIL_USER}>`,
      to: email,
      subject: subject,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5;">
          <div style="max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
            <div style="text-align: center; margin-bottom: 20px;">
              <div style="width: 60px; height: 60px; background: linear-gradient(135deg, #0066FF, #00D4B1); border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 24px; margin: 0 auto;">
                FT
              </div>
              <h2 style="color: #0066FF; margin-top: 10px;">FlexTrack</h2>
            </div>
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #262626; margin-top: 0;">${subject}</h3>
              <div style="color: #595959; font-size: 16px; line-height: 1.6;">${message}</div>
            </div>
            <hr style="border: 1px solid #e0e0e0; margin: 20px 0;">
            <p style="color: #8c8c8c; font-size: 12px; text-align: center; margin: 0;">
              This is an automated message from FlexTrack. Please do not reply to this email.
            </p>
          </div>
        </div>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("✅ Email sent successfully to:", email);
    console.log("📧 Message ID:", info.messageId);
    return true;
  } catch (error) {
    console.error("❌ Email sending error:", error.message);
    console.error("Full error:", error);
    return false;
  }
};

module.exports = {
  sendEmailNotification,
};
