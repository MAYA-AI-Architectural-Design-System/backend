import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  IsEnum,
  IsDateString,
  IsNumber,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum AuditLogAction {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LOGIN = 'login',
  LOGOUT = 'logout',
  BLOCK = 'block',
  UNBLOCK = 'unblock',
  PROMOTE = 'promote',
  DEMOTE = 'demote',
  EXPORT = 'export',
  IMPORT = 'import',
  BACKUP = 'backup',
  RESTORE = 'restore',
  BROADCAST = 'broadcast',
  SETTINGS_UPDATE = 'settings_update',
}

export enum AuditLogEntity {
  USER = 'user',
  PROJECT = 'project',
  CHAT = 'chat',
  SYSTEM = 'system',
  SETTINGS = 'settings',
  BACKUP = 'backup',
}

export class AuditLogFiltersDto {
  @ApiProperty({
    description: 'Filter by action type',
    enum: AuditLogAction,
    required: false,
  })
  @IsOptional()
  @IsEnum(AuditLogAction)
  action?: AuditLogAction;

  @ApiProperty({
    description: 'Filter by entity type',
    enum: AuditLogEntity,
    required: false,
  })
  @IsOptional()
  @IsEnum(AuditLogEntity)
  entity?: AuditLogEntity;

  @ApiProperty({
    description: 'Filter by user ID who performed the action',
    example: 'user-uuid',
    required: false,
  })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiProperty({
    description: 'Filter by target entity ID',
    example: 'target-uuid',
    required: false,
  })
  @IsOptional()
  @IsString()
  targetId?: string;

  @ApiProperty({
    description: 'Filter by IP address',
    example: '192.168.1.1',
    required: false,
  })
  @IsOptional()
  @IsString()
  ipAddress?: string;

  @ApiProperty({
    description: 'Filter by user agent',
    example: 'Mozilla/5.0...',
    required: false,
  })
  @IsOptional()
  @IsString()
  userAgent?: string;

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
    description: 'Search in description field',
    example: 'user login',
    required: false,
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({
    description: 'Page number',
    example: 1,
    minimum: 1,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @ApiProperty({
    description: 'Items per page',
    example: 50,
    minimum: 1,
    maximum: 1000,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(1000)
  @Type(() => Number)
  limit?: number = 50;

  @ApiProperty({
    description: 'Sort field',
    example: 'createdAt',
    enum: ['createdAt', 'action', 'entity', 'userId'],
    required: false,
  })
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @ApiProperty({
    description: 'Sort order',
    example: 'DESC',
    enum: ['ASC', 'DESC'],
    required: false,
  })
  @IsOptional()
  @IsString()
  sortOrder?: 'ASC' | 'DESC' = 'DESC';
}
