import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  MinLength,
  MaxLength,
} from 'class-validator';

export class EmailBroadcastDto {
  @ApiProperty({
    description: 'Email subject',
    example: 'Important System Update',
    minLength: 5,
    maxLength: 200,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(5)
  @MaxLength(200)
  subject: string;

  @ApiProperty({
    description: 'Email message content (HTML supported)',
    example:
      '<h2>System Maintenance</h2><p>We will be performing maintenance on...</p>',
    minLength: 10,
    maxLength: 5000,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(10)
  @MaxLength(5000)
  message: string;

  @ApiProperty({
    description: 'Target user groups',
    example: ['all', 'admins', 'active', 'inactive'],
    required: false,
    enum: ['all', 'admins', 'active', 'inactive', 'oauth', 'email'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  targetGroups?: string[];

  @ApiProperty({
    description: 'Specific user IDs to target',
    example: ['uuid1', 'uuid2'],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  targetUserIds?: string[];

  @ApiProperty({
    description: 'Schedule broadcast for later',
    example: '2024-01-01T12:00:00.000Z',
    required: false,
  })
  @IsOptional()
  @IsString()
  scheduledAt?: string;
}
