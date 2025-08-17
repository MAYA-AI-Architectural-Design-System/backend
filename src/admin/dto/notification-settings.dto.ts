import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, IsArray } from 'class-validator';

export class NotificationSettingsDto {
  @ApiProperty({
    description: 'Enable email notifications for new users',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  emailNewUsers?: boolean;

  @ApiProperty({
    description: 'Enable email notifications for failed logins',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  emailFailedLogins?: boolean;

  @ApiProperty({
    description: 'Enable email notifications for suspicious activity',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  emailSuspiciousActivity?: boolean;

  @ApiProperty({
    description: 'Enable email notifications for system alerts',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  emailSystemAlerts?: boolean;

  @ApiProperty({
    description: 'Enable email notifications for storage warnings',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  emailStorageWarnings?: boolean;

  @ApiProperty({
    description: 'Admin email addresses for notifications',
    example: ['admin@mayaai.com', 'support@mayaai.com'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  adminEmails?: string[];

  @ApiProperty({
    description: 'Slack webhook URL for notifications',
    example: 'https://hooks.slack.com/services/...',
  })
  @IsOptional()
  @IsString()
  slackWebhookUrl?: string;

  @ApiProperty({
    description: 'Discord webhook URL for notifications',
    example: 'https://discord.com/api/webhooks/...',
  })
  @IsOptional()
  @IsString()
  discordWebhookUrl?: string;

  @ApiProperty({
    description: 'Telegram bot token for notifications',
    example: '1234567890:ABCdefGHIjklMNOpqrsTUVwxyz',
  })
  @IsOptional()
  @IsString()
  telegramBotToken?: string;

  @ApiProperty({
    description: 'Telegram chat ID for notifications',
    example: '-1001234567890',
  })
  @IsOptional()
  @IsString()
  telegramChatId?: string;

  @ApiProperty({
    description: 'Notification frequency (immediate, hourly, daily)',
    example: 'immediate',
    enum: ['immediate', 'hourly', 'daily'],
  })
  @IsOptional()
  @IsString()
  notificationFrequency?: string;

  @ApiProperty({
    description: 'Enable push notifications',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  enablePushNotifications?: boolean;

  @ApiProperty({
    description: 'Enable SMS notifications',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  enableSmsNotifications?: boolean;

  @ApiProperty({
    description: 'SMS phone numbers for notifications',
    example: ['+1234567890', '+0987654321'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  smsPhoneNumbers?: string[];
}
