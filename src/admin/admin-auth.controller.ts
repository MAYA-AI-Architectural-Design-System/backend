import { Controller, Post, Body, Req, Get, UseGuards } from '@nestjs/common';
import { AdminAuthService } from './admin-auth.service';
import { AdminSignupDto } from '../auth/dto/admin-signup.dto';
import { AdminLoginDto } from '../auth/dto/admin-login.dto';
import { ForgotPasswordDto } from '../auth/dto/forgot-password.dto';
import { ResetPasswordDto } from '../auth/dto/reset-password.dto';
import {
  ApiTags,
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard';
import { AdminGuard } from './guards/admin.guard';

@ApiTags('admin-auth')
@Controller('admin/auth')
export class AdminAuthController {
  constructor(private adminAuthService: AdminAuthService) {}

  @ApiOperation({ summary: 'Register a new admin user' })
  @ApiBody({
    type: AdminSignupDto,
    examples: {
      sample: {
        summary: 'Sample admin signup',
        value: {
          name: 'Admin User',
          email: 'admin@mayaai.com',
          password: 'StrongPassword123',
          confirmPassword: 'StrongPassword123',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Admin user registered successfully',
    schema: {
      example: {
        token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        admin: {
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: 'Admin User',
          email: 'admin@mayaai.com',
          isActive: true,
        },
      },
    },
  })
  @Post('signup')
  async adminSignup(@Body() dto: AdminSignupDto, @Req() req) {
    const userAgent = req.headers['user-agent'];
    const ip =
      req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    return this.adminAuthService.adminSignup(dto, ip, userAgent);
  }

  @ApiOperation({ summary: 'Admin login' })
  @ApiBody({
    type: AdminLoginDto,
    examples: {
      sample: {
        summary: 'Sample admin login',
        value: {
          email: 'admin@mayaai.com',
          password: 'StrongPassword123',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Admin login successful',
    schema: {
      example: {
        token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        admin: {
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: 'Admin User',
          email: 'admin@mayaai.com',
          isActive: true,
        },
      },
    },
  })
  @Post('login')
  async adminLogin(@Body() dto: AdminLoginDto, @Req() req) {
    const userAgent = req.headers['user-agent'];
    const ip =
      req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    return this.adminAuthService.adminLogin(dto, ip, userAgent);
  }

  @ApiOperation({ summary: 'Admin forgot password' })
  @ApiBody({
    type: ForgotPasswordDto,
    examples: {
      sample: {
        summary: 'Sample forgot password',
        value: {
          email: 'admin@mayaai.com',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Reset link sent to email',
    schema: {
      example: {
        message: 'Reset link sent to your email',
      },
    },
  })
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.adminAuthService.forgotPassword(dto.email);
  }

  @ApiOperation({ summary: 'Admin reset password' })
  @ApiBody({
    type: ResetPasswordDto,
    examples: {
      sample: {
        summary: 'Sample reset password',
        value: {
          token: 'reset_token_here',
          password: 'NewPassword123',
          confirmPassword: 'NewPassword123',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Password reset successful',
    schema: {
      example: {
        message: 'Password reset successful',
      },
    },
  })
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.adminAuthService.resetPassword(
      dto.token,
      dto.password,
      dto.confirmPassword,
    );
  }

  @ApiOperation({ summary: 'Get admin profile' })
  @ApiBearerAuth()
  @ApiResponse({
    status: 200,
    description: 'Admin profile retrieved successfully',
    schema: {
      example: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Admin User',
        email: 'admin@mayaai.com',
        isActive: true,
        lastLogin: '2024-01-15T10:30:00.000Z',
        createdAt: '2024-01-01T00:00:00.000Z',
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseGuards(AdminJwtAuthGuard, AdminGuard)
  @Get('profile')
  async getAdminProfile(@Req() req) {
    const admin = await this.adminAuthService.findById(req.user.sub);
    if (!admin) {
      throw new Error('Admin not found');
    }

    return {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      isActive: admin.isActive,
      lastLogin: admin.lastLogin,
      createdAt: admin.createdAt,
    };
  }
}
