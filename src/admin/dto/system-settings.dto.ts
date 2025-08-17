import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsBoolean,
  IsOptional,
  IsNumber,
  Min,
  Max,
} from 'class-validator';

export class SystemSettingsDto {
  @ApiProperty({
    description: 'Enable/disable user registration',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  allowUserRegistration?: boolean;

  @ApiProperty({
    description: 'Enable/disable OAuth login',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  allowOAuthLogin?: boolean;

  @ApiProperty({
    description: 'Enable/disable email login',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  allowEmailLogin?: boolean;

  @ApiProperty({
    description: 'Enable/disable project creation',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  allowProjectCreation?: boolean;

  @ApiProperty({
    description: 'Enable/disable chat features',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  allowChatFeatures?: boolean;

  @ApiProperty({
    description: 'Maximum projects per user',
    example: 50,
    minimum: 1,
    maximum: 1000,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(1000)
  maxProjectsPerUser?: number;

  @ApiProperty({
    description: 'Maximum file upload size (MB)',
    example: 10,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  maxFileUploadSize?: number;

  @ApiProperty({
    description: 'Rate limit for API requests (requests per minute)',
    example: 100,
    minimum: 10,
    maximum: 1000,
  })
  @IsOptional()
  @IsNumber()
  @Min(10)
  @Max(1000)
  apiRateLimit?: number;

  @ApiProperty({
    description: 'Maintenance mode message',
    example: 'System is under maintenance. Please try again later.',
  })
  @IsOptional()
  @IsString()
  maintenanceMessage?: string;

  @ApiProperty({
    description: 'Enable/disable maintenance mode',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  maintenanceMode?: boolean;

  @ApiProperty({
    description: 'System announcement',
    example: 'Welcome to Maya AI! New features coming soon.',
  })
  @IsOptional()
  @IsString()
  systemAnnouncement?: string;

  @ApiProperty({
    description: 'Enable/disable system announcement',
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  showAnnouncement?: boolean;
}
