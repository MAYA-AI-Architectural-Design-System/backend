import {
  Controller,
  Post,
  Body,
  Req,
  Get,
  UseGuards,
  Redirect,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import {
  ApiTags,
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private config: ConfigService,
  ) {}

  @ApiOperation({ summary: 'Register a new user' })
  @ApiBody({
    type: SignupDto,
    examples: {
      sample: {
        summary: 'Sample signup',
        value: {
          name: 'Alice',
          email: 'alice@email.com',
          password: 'StrongPassword123',
          confirmPassword: 'StrongPassword123',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'User registered successfully',
    schema: {
      example: {
        token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      },
    },
  })
  @Post('signup')
  async signup(@Body() dto: SignupDto, @Req() req) {
    const userAgent = req.headers['user-agent'];
    const ip =
      req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    return this.authService.signup(dto, ip, userAgent);
  }

  @ApiOperation({ summary: 'Login with email and password' })
  @ApiBody({
    type: LoginDto,
    examples: {
      sample: {
        summary: 'Sample login',
        value: {
          email: 'alice@email.com',
          password: 'StrongPassword123',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'User logged in successfully',
    schema: {
      example: {
        token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      },
    },
  })
  @Post('login')
  async login(@Body() dto: LoginDto, @Req() req) {
    const userAgent = req.headers['user-agent'];
    const ip =
      req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    return this.authService.login(dto, ip, userAgent);
  }

  @ApiOperation({ summary: 'Start Google OAuth login flow' })
  @Get('google')
  @UseGuards(AuthGuard('google'))
  async googleAuth() {}

  @ApiOperation({ summary: 'Google OAuth callback' })
  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  @Redirect()
  async googleAuthCallback(@Req() req) {
    const userAgent = req.headers['user-agent'];
    const ip =
      req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    const { token } = await this.authService.validateOAuthLogin(
      req.user,
      'google',
      ip,
      userAgent,
    );

    return {
      url: `${this.config.get('frontendURL')}/dashboard?token=${token}`,
    };
  }

  @ApiOperation({ summary: 'Start GitHub OAuth login flow' })
  @Get('github')
  @UseGuards(AuthGuard('github'))
  async githubAuth() {}

  @ApiOperation({ summary: 'GitHub OAuth callback' })
  @Get('github/callback')
  @UseGuards(AuthGuard('github'))
  @Redirect()
  async githubAuthCallback(@Req() req) {
    const userAgent = req.headers['user-agent'];
    const ip =
      req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    const { token } = await this.authService.validateOAuthLogin(
      req.user,
      'github',
      ip,
      userAgent,
    );

    return {
      url: `${this.config.get('frontendURL')}/dashboard?token=${token}`,
    };
  }

  @ApiOperation({ summary: 'Send password reset email' })
  @ApiBody({
    type: ForgotPasswordDto,
    examples: {
      sample: {
        summary: 'Forgot password request',
        value: {
          email: 'alice@email.com',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    schema: {
      example: {
        message: 'Reset link sent to your email',
      },
    },
  })
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email);
  }

  @ApiOperation({ summary: 'Reset password' })
  @ApiBody({
    type: ResetPasswordDto,
    examples: {
      sample: {
        summary: 'Reset password request',
        value: {
          token: 'reset-token-from-email',
          password: 'NewPassword123',
          confirmPassword: 'NewPassword123',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    schema: {
      example: {
        message: 'Password reset successful',
      },
    },
  })
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(
      dto.token,
      dto.password,
      dto.confirmPassword,
    );
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout (client-side: just delete the JWT)' })
  @ApiResponse({
    status: 200,
    schema: {
      example: {
        message: 'Logged out',
      },
    },
  })
  @Post('logout')
  async logout() {
    return { message: 'Logged out' };
  }
}
