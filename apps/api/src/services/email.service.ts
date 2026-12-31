import nodemailer, { type Transporter } from 'nodemailer';

import { environment } from '../config/environment.js';
import { logger } from '../utils/logger.js';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/**
 * Loosely coupled email provider interface.
 * Swap Nodemailer SMTP (Gmail/Brevo/SES) for Resend/Postmark in this file alone —
 * services calling `emailService` never need to change.
 */
export interface EmailProvider {
  isEnabled(): boolean;
  send(message: EmailMessage): Promise<boolean>;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

class NodemailerEmailProvider implements EmailProvider {
  private transporter: Transporter | null = null;

  isEnabled(): boolean {
    return environment.smtp !== null;
  }

  private getTransporter(): Transporter | null {
    if (!environment.smtp) {
      return null;
    }

    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: environment.smtp.host,
        port: environment.smtp.port,
        secure: environment.smtp.port === 465,
        auth: {
          user: environment.smtp.user,
          pass: environment.smtp.pass,
        },
      });
    }

    return this.transporter;
  }

  async send(message: EmailMessage): Promise<boolean> {
    const transporter = this.getTransporter();
    if (!transporter || !environment.smtp) {
      logger.debug('Email service disabled (SMTP not configured); skipping email', {
        subject: message.subject,
      });
      return false;
    }

    try {
      await transporter.sendMail({
        from: environment.smtp.from,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
      });
      logger.info('Email sent successfully', { subject: message.subject });
      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      // Never block auth, order, or booking requests when email delivery fails.
      logger.warn('Failed to send email', { subject: message.subject, error: errorMessage });
      return false;
    }
  }
}

export class EmailService {
  constructor(private readonly provider: EmailProvider) {}

  isEnabled(): boolean {
    return this.provider.isEnabled();
  }

  sendWelcomeEmail(to: string, fullName: string): Promise<boolean> {
    const safeName = escapeHtml(fullName);
    return this.provider.send({
      to,
      subject: 'Welcome to my_waterRule',
      text: `Hi ${fullName}, your my_waterRule customer account is ready.`,
      html: `<p>Hi ${safeName},</p><p>Welcome to <strong>my_waterRule</strong>! Your customer account is ready to browse hardware and book verified plumbers.</p>`,
    });
  }

  sendLoginAlertEmail(to: string, fullName: string): Promise<boolean> {
    const timestamp = new Date().toISOString();
    const safeName = escapeHtml(fullName);
    return this.provider.send({
      to,
      subject: 'New login to your my_waterRule account',
      text: `Hi ${fullName}, a new login occurred on your my_waterRule account at ${timestamp}. If this was not you, please change your password.`,
      html: `<p>Hi ${safeName},</p><p>A new login occurred on your <strong>my_waterRule</strong> account at <code>${timestamp}</code>.</p><p>If this was not you, please secure your account immediately.</p>`,
    });
  }

  sendOrderPlacedEmail(to: string, orderId: string, totalAmount: number): Promise<boolean> {
    const shortId = orderId.slice(-8).toUpperCase();
    return this.provider.send({
      to,
      subject: `Order #${shortId} confirmed (Cash on Delivery)`,
      text: `Your my_waterRule order #${shortId} for INR ${totalAmount.toFixed(2)} has been placed with Cash on Delivery.`,
      html: `<p>Your <strong>my_waterRule</strong> order <code>#${shortId}</code> for <strong>INR ${totalAmount.toFixed(2)}</strong> has been placed with Cash on Delivery.</p>`,
    });
  }

  sendOrderCancelledEmail(to: string, orderId: string): Promise<boolean> {
    const shortId = orderId.slice(-8).toUpperCase();
    return this.provider.send({
      to,
      subject: `Order #${shortId} cancelled`,
      text: `Your my_waterRule order #${shortId} has been cancelled and reserved stock has been restored.`,
      html: `<p>Your <strong>my_waterRule</strong> order <code>#${shortId}</code> has been cancelled and reserved stock has been restored.</p>`,
    });
  }

  /**
   * STRICT PRIVACY: Only includes `plumberPayout` — never accepts or reveals `serviceCharge`.
   */
  sendBookingHandoverEmail(
    to: string,
    plumberName: string,
    bookingId: string,
    serviceType: string,
    plumberPayout: number | null,
  ): Promise<boolean> {
    const shortId = bookingId.slice(-8).toUpperCase();
    const payoutLabel =
      plumberPayout !== null && plumberPayout !== undefined
        ? `INR ${plumberPayout.toFixed(2)}`
        : 'Pending confirmation';
    const safeName = escapeHtml(plumberName);
    const safeService = escapeHtml(serviceType);
    return this.provider.send({
      to,
      subject: `New job handed over (#${shortId})`,
      text: `Hi ${plumberName}, booking #${shortId} (${serviceType}) has been assigned to you. Your payout: ${payoutLabel}. Log in to Approve or Deny.`,
      html: `<p>Hi ${safeName},</p><p>Booking <code>#${shortId}</code> (<strong>${safeService}</strong>) has been handed over to you.</p><p><strong>Your Payout:</strong> ${payoutLabel}</p><p>Please log in to your Plumber Workspace to Approve or Deny this job.</p>`,
    });
  }
}

export const emailService = new EmailService(new NodemailerEmailProvider());
