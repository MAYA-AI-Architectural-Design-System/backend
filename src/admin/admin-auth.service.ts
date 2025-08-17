import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { Admin } from './admin.entity';
import { AdminSignupDto } from '../auth/dto/admin-signup.dto';
import { AdminLoginDto } from '../auth/dto/admin-login.dto';
import { MailService } from '../mail/mail.service';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';

@Injectable()
export class AdminAuthService {
  constructor(
    @InjectRepository(Admin) private adminRepo: Repository<Admin>,
    private jwtService: JwtService,
    private mailService: MailService,
  ) {}

  async adminSignup(dto: AdminSignupDto, reqIp: string, userAgent: string) {
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    const existing = await this.findByEmail(dto.email);
    if (existing) throw new BadRequestException('Email already exists');

    const hashed = await bcrypt.hash(dto.password, 12);
    const admin = await this.create({
      name: dto.name,
      email: dto.email,
      password: hashed,
      isActive: true,
    });

    await this.mailService.sendWelcome(admin.email, admin.name);
    await this.mailService.sendNotification(
      admin.email,
      admin.name,
      reqIp,
      userAgent,
    );

    const token = this.jwtService.sign({
      sub: admin.id,
      type: 'admin',
    });

    return {
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        isActive: admin.isActive,
      },
    };
  }

  async adminLogin(dto: AdminLoginDto, reqIp: string, userAgent: string) {
    const admin = await this.findByEmail(dto.email);
    if (!admin || !admin.password) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if admin is active
    if (!admin.isActive) {
      throw new UnauthorizedException(
        'Account is blocked. Please contact support.',
      );
    }

    const valid = await bcrypt.compare(dto.password, admin.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    // Update last login
    await this.updateLastLogin(admin.id);

    await this.mailService.sendNotification(
      admin.email,
      admin.name,
      reqIp,
      userAgent,
    );

    const token = this.jwtService.sign({
      sub: admin.id,
      type: 'admin',
    });

    return {
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        isActive: admin.isActive,
      },
    };
  }

  async findByEmail(email: string): Promise<Admin | undefined> {
    const admin = await this.adminRepo.findOne({ where: { email } });
    return admin === null ? undefined : admin;
  }

  async findById(id: string): Promise<Admin | undefined> {
    const admin = await this.adminRepo.findOne({ where: { id } });
    return admin === null ? undefined : admin;
  }

  async create(admin: Partial<Admin>): Promise<Admin> {
    return await this.adminRepo.save(admin);
  }

  async updateLastLogin(id: string): Promise<void> {
    await this.adminRepo.update(id, { lastLogin: new Date() });
  }

  async forgotPassword(email: string) {
    const admin = await this.findByEmail(email);
    if (!admin) throw new NotFoundException('No admin with this email');

    // Token valid for 1 hour
    const token = randomBytes(32).toString('hex');
    const expiry = new Date(Date.now() + 60 * 60 * 1000);
    await this.setResetToken(email, token, expiry);

    await this.mailService.sendResetPassword(admin.email, admin.name, token);
    return { message: 'Reset link sent to your email' };
  }

  async resetPassword(
    token: string,
    password: string,
    confirmPassword: string,
  ) {
    if (password !== confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    const admin = await this.findByResetToken(token);
    if (
      !admin ||
      !admin.resetTokenExpiry ||
      admin.resetTokenExpiry < new Date()
    ) {
      throw new BadRequestException('Invalid or expired token');
    }

    const hashed = await bcrypt.hash(password, 12);
    await this.adminRepo.update(admin.id, {
      password: hashed,
      resetToken: null,
      resetTokenExpiry: null,
    });

    return { message: 'Password reset successful' };
  }

  async setResetToken(email: string, token: string, expiry: Date) {
    await this.adminRepo.update(
      { email },
      { resetToken: token, resetTokenExpiry: expiry },
    );
  }

  async findByResetToken(token: string): Promise<Admin | undefined> {
    const admin = await this.adminRepo.findOne({
      where: { resetToken: token },
    });
    return admin === null ? undefined : admin;
  }

  async getAllAdmins(): Promise<Admin[]> {
    return this.adminRepo.find();
  }

  async updateAdmin(id: string, attrs: Partial<Admin>): Promise<Admin> {
    await this.adminRepo.update(id, attrs);
    return (await this.findById(id))!;
  }

  async deleteAdmin(id: string): Promise<{ message: string }> {
    const admin = await this.findById(id);
    if (!admin) {
      throw new NotFoundException('Admin not found');
    }

    await this.adminRepo.remove(admin);
    return { message: 'Admin deleted successfully' };
  }

  async blockAdmin(id: string): Promise<Admin> {
    const admin = await this.findById(id);
    if (!admin) {
      throw new NotFoundException('Admin not found');
    }

    if (!admin.isActive) {
      throw new BadRequestException('Admin is already blocked');
    }

    await this.adminRepo.update(id, { isActive: false });
    return (await this.findById(id))!;
  }

  async unblockAdmin(id: string): Promise<Admin> {
    const admin = await this.findById(id);
    if (!admin) {
      throw new NotFoundException('Admin not found');
    }

    if (admin.isActive) {
      throw new BadRequestException('Admin is already active');
    }

    await this.adminRepo.update(id, { isActive: true });
    return (await this.findById(id))!;
  }
}
