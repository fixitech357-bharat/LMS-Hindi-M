import nodemailer from 'nodemailer';

export class EmailService {
  private static transporter: nodemailer.Transporter | null = null;

  static async getTransporter() {
    if (this.transporter) return this.transporter;

    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    } else {
      console.log('[EmailService] No SMTP credentials found. Creating Ethereal test account...');
      const testAccount = await nodemailer.createTestAccount();
      this.transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
    }

    return this.transporter;
  }

  static generateOTP(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  static async sendEmail(to: string, subject: string, htmlContent: string): Promise<boolean> {
    try {
      const t = await this.getTransporter();
      const info = await t.sendMail({
        from: '"Quick Hindi LMS" <noreply@quickhindilms.com>',
        to,
        subject,
        html: htmlContent,
      });

      console.log(`[EmailService] Message sent: ${info.messageId}`);
      if (info.messageId && info.messageId.includes('@ethereal.email')) {
        console.log(`[EmailService] Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
      }
      return true;
    } catch (err) {
      console.error('[EmailService] Failed to send email:', err);
      return false;
    }
  }

  static async sendOTP(to: string, otp: string, purpose: 'register' | 'forgot_password'): Promise<boolean> {
    const subject = purpose === 'register' ? 'Verify your Quick Hindi LMS account' : 'Password Reset Request';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #ea580c; text-align: center;">Quick Hindi LMS</h2>
        <p style="color: #334155; font-size: 16px;">Hello,</p>
        <p style="color: #334155; font-size: 16px;">
          ${purpose === 'register' ? 'Thank you for registering! Please use the following code to verify your email address.' : 'We received a request to reset your password. Use the following code to proceed.'}
        </p>
        <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
          <h1 style="color: #0f172a; letter-spacing: 5px; margin: 0; font-size: 32px;">${otp}</h1>
        </div>
        <p style="color: #64748b; font-size: 14px; text-align: center;">
          This code will expire in 10 minutes. If you did not request this, you can safely ignore this email.
        </p>
      </div>
    `;

    return this.sendEmail(to, subject, html);
  }
}
