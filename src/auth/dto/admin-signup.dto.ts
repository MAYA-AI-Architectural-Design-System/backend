import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AdminSignupDto {
  @ApiProperty({
    example: 'Admin User',
    description: 'Full name of the admin user',
  })
  @IsString()
  name: string;

  @ApiProperty({
    example: 'admin@mayaai.com',
    description: 'Email address for the admin account',
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    example: 'StrongPassword123',
    description: 'Password for the admin account (minimum 8 characters)',
  })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({
    example: 'StrongPassword123',
    description: 'Password confirmation (must match password)',
  })
  @IsString()
  @MinLength(8)
  confirmPassword: string;
}
