import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { ConfigService } from '@nestjs/config';
import { readFileSync } from 'fs';
import * as path from 'path';
import axios from 'axios';

interface GeolocationData {
  ip: string;
  city?: string;
  region?: string;
  country?: string;
  timezone?: string;
  isp?: string;
}

@Injectable()
export class MailService {
  private transporter: nodemailer.Transporter;

  constructor(private config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: config.get('email.user'),
        pass: config.get('email.pass'),
      },
    });
  }

  private async getGeolocationData(ip: string): Promise<GeolocationData> {
    try {
      // Skip geolocation for localhost or private IPs
      if (
        ip === 'localhost' ||
        ip.startsWith('127.') ||
        ip.startsWith('192.168.') ||
        ip.startsWith('10.') ||
        ip.startsWith('172.')
      ) {
        return { ip, city: 'Local Network', country: 'Private IP' };
      }

      const response = await axios.get(
        `http://ip-api.com/json/${ip}?fields=status,message,country,regionName,city,timezone,isp`,
      );

      if (response.data.status === 'success') {
        return {
          ip,
          city: response.data.city,
          region: response.data.regionName,
          country: response.data.country,
          timezone: response.data.timezone,
          isp: response.data.isp,
        };
      }

      return { ip, city: 'Unknown', country: 'Unknown' };
    } catch (error) {
      console.error('Error fetching geolocation:', error);
      return { ip, city: 'Unknown', country: 'Unknown' };
    }
  }

  private replaceTemplateVariables(
    template: string,
    variables: Record<string, string>,
  ): string {
    let result = template;
    for (const [key, value] of Object.entries(variables)) {
      result = result.replace(new RegExp(`{{${key}}}`, 'g'), value);
    }
    return result;
  }

  async sendWelcome(email: string, name: string) {
    const templatePath = path.join(
      process.cwd(),
      'src',
      'mail',
      'templates',
      'welcome.html',
    );
    const html = readFileSync(templatePath, 'utf8');

    const variables = {
      name: name,
      currentYear: new Date().getFullYear().toString(),
    };

    const processedHtml = this.replaceTemplateVariables(html, variables);

    await this.transporter.sendMail({
      to: email,
      from: `"Maya AI" <${this.config.get('email.user')}>`,
      subject: 'Welcome to Maya AI - Your Journey Begins! 🚀',
      html: processedHtml,
      attachments: [this.getLogoAttachment()],
    });
  }

  async sendNotification(
    email: string,
    name: string,
    ip: string,
    userAgent: string,
  ) {
    const geolocationData = await this.getGeolocationData(ip);
    const templatePath = path.join(
      process.cwd(),
      'src',
      'mail',
      'templates',
      'notification.html',
    );
    const html = readFileSync(templatePath, 'utf8');

    const location =
      geolocationData.city && geolocationData.country
        ? `${geolocationData.city}, ${geolocationData.country}`
        : 'Unknown Location';

    const variables = {
      name: name,
      ip: ip,
      location: location,
      city: geolocationData.city || 'Unknown',
      country: geolocationData.country || 'Unknown',
      isp: geolocationData.isp || 'Unknown',
      timezone: geolocationData.timezone || 'Unknown',
      userAgent: userAgent,
      currentYear: new Date().getFullYear().toString(),
    };

    const processedHtml = this.replaceTemplateVariables(html, variables);

    await this.transporter.sendMail({
      to: email,
      from: `"Maya AI Security" <${this.config.get('email.user')}>`,
      subject: '🔒 New Login Detected - Maya AI Security Alert',
      html: processedHtml,
      attachments: [this.getLogoAttachment()],
    });
  }

  async sendResetPassword(email: string, name: string, token: string) {
    const frontend = this.config.get('frontendURL');
    const resetLink = `${frontend}/reset-password?token=${token}`;
    const templatePath = path.join(
      process.cwd(),
      'src',
      'mail',
      'templates',
      'reset-password.html',
    );
    const html = readFileSync(templatePath, 'utf8');

    const variables = {
      userName: name,
      resetLink: resetLink,
      userEmail: email,
      currentYear: new Date().getFullYear().toString(),
    };

    const processedHtml = this.replaceTemplateVariables(html, variables);

    await this.transporter.sendMail({
      to: email,
      from: `"Maya AI Support" <${this.config.get('email.user')}>`,
      subject: '🔑 Reset Your Maya AI Password',
      html: processedHtml,
      attachments: [this.getLogoAttachment()],
    });
  }

  async sendChangePassword(email: string, name: string) {
    const templatePath = path.join(
      process.cwd(),
      'src',
      'mail',
      'templates',
      'change-password.html',
    );
    const html = readFileSync(templatePath, 'utf8');

    const variables = {
      userName: name,
      userEmail: email,
      currentYear: new Date().getFullYear().toString(),
    };

    const processedHtml = this.replaceTemplateVariables(html, variables);

    await this.transporter.sendMail({
      to: email,
      from: `"Maya AI Security" <${this.config.get('email.user')}>`,
      subject: '🔒 Password Changed Successfully - Maya AI Security Alert',
      html: processedHtml,
      attachments: [this.getLogoAttachment()],
    });
  }

  async sendBroadcastEmail(
    email: string,
    name: string,
    subject: string,
    message: string,
  ) {
    const templatePath = path.join(
      process.cwd(),
      'src',
      'mail',
      'templates',
      'broadcast.html',
    );
    const html = readFileSync(templatePath, 'utf8');

    const variables = {
      name: name,
      subject: subject,
      message: message,
      currentYear: new Date().getFullYear().toString(),
    };

    const processedHtml = this.replaceTemplateVariables(html, variables);

    await this.transporter.sendMail({
      to: email,
      from: `"Maya AI Admin" <${this.config.get('email.user')}>`,
      subject: subject,
      html: processedHtml,
      attachments: [this.getLogoAttachment()],
    });
  }

  private getLogoAttachment() {
    const logoPath = path.join(
      process.cwd(),
      'src',
      'mail',
      'logo',
      'logo_darkpng.png',
    );
    const logoBuffer = readFileSync(logoPath);
    return {
      filename: 'logo.png',
      content: logoBuffer,
      contentType: 'image/png',
      cid: 'logo', // Use the same CID as referenced in templates
    };
  }
}
