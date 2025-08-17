import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsArray,
  IsEnum,
  IsDateString,
} from 'class-validator';

export enum ExportFormat {
  CSV = 'csv',
  JSON = 'json',
  EXCEL = 'excel',
  PDF = 'pdf',
}

export enum ExportType {
  USERS = 'users',
  PROJECTS = 'projects',
  CHATS = 'chats',
  ANALYTICS = 'analytics',
  SECURITY_LOGS = 'security_logs',
}

export class ExportDataDto {
  @ApiProperty({
    description: 'Type of data to export',
    enum: ExportType,
    example: ExportType.USERS,
  })
  @IsEnum(ExportType)
  exportType: ExportType;

  @ApiProperty({
    description: 'Export format',
    enum: ExportFormat,
    example: ExportFormat.CSV,
  })
  @IsEnum(ExportFormat)
  format: ExportFormat;

  @ApiProperty({
    description: 'Date range start (ISO string)',
    example: '2024-01-01T00:00:00.000Z',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @ApiProperty({
    description: 'Date range end (ISO string)',
    example: '2024-12-31T23:59:59.999Z',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  dateTo?: string;

  @ApiProperty({
    description: 'Filter by user status',
    example: ['active', 'blocked'],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  userStatus?: string[];

  @ApiProperty({
    description: 'Filter by admin status',
    example: ['admin', 'user'],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  adminStatus?: string[];

  @ApiProperty({
    description: 'Include specific fields only',
    example: ['id', 'name', 'email', 'createdAt'],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  includeFields?: string[];

  @ApiProperty({
    description: 'Exclude specific fields',
    example: ['password', 'resetToken'],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  excludeFields?: string[];

  @ApiProperty({
    description: 'Search term for filtering',
    example: 'john',
    required: false,
  })
  @IsOptional()
  @IsString()
  searchTerm?: string;
}
