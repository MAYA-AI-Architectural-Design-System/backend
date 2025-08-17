import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcrypt';
import { SignupDto } from './dto/signup.dto';

import { LoginDto } from './dto/login.dto';
import { MailService } from '../mail/mail.service';
import { randomBytes } from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private mailService: MailService,
  ) {}

  async signup(dto: SignupDto, reqIp: string, userAgent: string) {
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) throw new BadRequestException('Email already exists');

    const hashed = await bcrypt.hash(dto.password, 12);
    const user = await this.usersService.create({
      name: dto.name,
      email: dto.email,
      password: hashed,
    });

    await this.mailService.sendWelcome(user.email, user.name);
    await this.mailService.sendNotification(
      user.email,
      user.name,
      reqIp,
      userAgent,
    );

    const token = this.jwtService.sign({ sub: user.id });

    return { token };
  }

  async login(dto: LoginDto, reqIp: string, userAgent: string) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user || !user.password)
      throw new UnauthorizedException('Invalid credentials');

    // Check if user is active
    if (!user.isActive) {
      throw new UnauthorizedException(
        'Account is blocked. Please contact support.',
      );
    }

    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    // Update last login
    await this.usersService.updateLastLogin(user.id);

    await this.mailService.sendNotification(
      user.email,
      user.name,
      reqIp,
      userAgent,
    );

    const token = this.jwtService.sign({ sub: user.id });
    return { token };
  }

  async validateOAuthLogin(
    profile: any,
    provider: 'google' | 'github',
    reqIp: string,
    userAgent: string,
  ) {
    let user;

    if (provider === 'google') {
      // First check if user exists by Google ID
      user = await this.usersService.findByGoogleId(profile.googleId);

      if (!user) {
        // If not found by Google ID, check if user exists by email
        user = await this.usersService.findByEmail(profile.email);

        if (user) {
          // User exists with email but no Google ID - link the accounts
          await this.usersService.update(user.id, {
            googleId: profile.googleId,
          });
        } else {
          // Create new user
          user = await this.usersService.create({
            name: profile.name,
            email: profile.email,
            googleId: profile.googleId,
          });
          await this.mailService.sendWelcome(user.email, user.name);
        }
      }
    } else if (provider === 'github') {
      // First check if user exists by GitHub ID
      user = await this.usersService.findByGithubId(profile.githubId);

      if (!user) {
        // If not found by GitHub ID, check if user exists by email
        user = await this.usersService.findByEmail(profile.email);

        if (user) {
          // User exists with email but no GitHub ID - link the accounts
          await this.usersService.update(user.id, {
            githubId: profile.githubId,
          });
        } else {
          // Create new user
          user = await this.usersService.create({
            name: profile.name,
            email: profile.email,
            githubId: profile.githubId,
          });
          await this.mailService.sendWelcome(user.email, user.name);
        }
      }
    }

    // Update last login
    await this.usersService.updateLastLogin(user.id);

    await this.mailService.sendNotification(
      user.email,
      user.name,
      reqIp,
      userAgent,
    );

    const token = this.jwtService.sign({ sub: user.id });
    return { token };
  }

  async forgotPassword(email: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) throw new NotFoundException('No user with this email');
    // Token valid for 1 hour
    const token = randomBytes(32).toString('hex');
    const expiry = new Date(Date.now() + 60 * 60 * 1000);
    await this.usersService.setResetToken(email, token, expiry);

    await this.mailService.sendResetPassword(user.email, user.name, token);
    return { message: 'Reset link sent to your email' };
  }

  async resetPassword(
    token: string,
    password: string,
    confirmPassword: string,
  ) {
    if (password !== confirmPassword)
      throw new BadRequestException('Passwords do not match');
    const user = await this.usersService.findByResetToken(token);
    if (!user || !user.resetTokenExpiry || user.resetTokenExpiry < new Date())
      throw new BadRequestException('Invalid or expired token');
    const hashed = await bcrypt.hash(password, 12);
    await this.usersService.update(user.id, {
      password: hashed,
      resetToken: null,
      resetTokenExpiry: null,
    });
    return { message: 'Password reset successful' };
  }
}
