import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Repository,
  Like,
  SelectQueryBuilder,
  IsNull,
  Not,
  MoreThanOrEqual,
} from 'typeorm';
import { User } from './user.entity';
import * as bcrypt from 'bcrypt';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserFiltersDto } from './dto/user-filters.dto';
import { MailService } from '../mail/mail.service';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private repo: Repository<User>,
    private mailService: MailService,
  ) {}

  async findByEmail(email: string): Promise<User | undefined> {
    const user = await this.repo.findOne({ where: { email } });
    return user === null ? undefined : user;
  }

  async findById(id: string): Promise<User | undefined> {
    const user = await this.repo.findOne({ where: { id } });
    return user === null ? undefined : user;
  }

  async findByGoogleId(googleId: string): Promise<User | undefined> {
    const user = await this.repo.findOne({ where: { googleId } });
    return user === null ? undefined : user;
  }

  async findByGithubId(githubId: string): Promise<User | undefined> {
    const user = await this.repo.findOne({ where: { githubId } });
    return user === null ? undefined : user;
  }

  async create(user: Partial<User>): Promise<User> {
    return await this.repo.save(user);
  }

  async update(id: string, attrs: Partial<User>): Promise<User> {
    await this.repo.update(id, attrs);
    return (await this.findById(id))!;
  }

  async findAll(): Promise<User[]> {
    return this.repo.find();
  }

  async findWithFilters(filters: UserFiltersDto): Promise<{
    users: User[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const {
      search,
      isAdmin,
      isActive,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = filters;

    const queryBuilder = this.repo.createQueryBuilder('user');

    // Apply search filter
    if (search) {
      queryBuilder.where(
        '(user.name LIKE :search OR user.email LIKE :search)',
        { search: `%${search}%` },
      );
    }

    // Apply status filters
    if (isAdmin !== undefined) {
      queryBuilder.andWhere('user.isAdmin = :isAdmin', { isAdmin });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere('user.isActive = :isActive', { isActive });
    }

    // Apply sorting
    queryBuilder.orderBy(`user.${sortBy}`, sortOrder);

    // Apply pagination
    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const [users, total] = await queryBuilder.getManyAndCount();
    const totalPages = Math.ceil(total / limit);

    return { users, total, page, totalPages };
  }

  async updateUser(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if email is being changed and if it's already taken
    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const existingUser = await this.findByEmail(updateUserDto.email);
      if (existingUser) {
        throw new BadRequestException('Email already exists');
      }
    }

    await this.repo.update(id, updateUserDto);
    return (await this.findById(id))!;
  }

  async deleteUser(id: string): Promise<{ message: string }> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.repo.remove(user);
    return { message: 'User deleted successfully' };
  }

  async blockUser(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.isActive) {
      throw new BadRequestException('User is already blocked');
    }

    await this.repo.update(id, { isActive: false });
    return (await this.findById(id))!;
  }

  async unblockUser(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.isActive) {
      throw new BadRequestException('User is already active');
    }

    await this.repo.update(id, { isActive: true });
    return (await this.findById(id))!;
  }

  async promoteToAdmin(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.isAdmin) {
      throw new BadRequestException('User is already an admin');
    }

    await this.repo.update(id, { isAdmin: true });
    return (await this.findById(id))!;
  }

  async demoteFromAdmin(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.isAdmin) {
      throw new BadRequestException('User is not an admin');
    }

    await this.repo.update(id, { isAdmin: false });
    return (await this.findById(id))!;
  }

  async updateLastLogin(id: string): Promise<void> {
    await this.repo.update(id, { lastLogin: new Date() });
  }

  async getUserStatistics(): Promise<{
    totalUsers: number;
    activeUsers: number;
    blockedUsers: number;
    adminUsers: number;
    oauthUsers: number;
    emailUsers: number;
    recentRegistrations: number;
  }> {
    const [
      totalUsers,
      activeUsers,
      blockedUsers,
      adminUsers,
      oauthUsers,
      emailUsers,
      recentRegistrations,
    ] = await Promise.all([
      this.repo.count(),
      this.repo.count({ where: { isActive: true } }),
      this.repo.count({ where: { isActive: false } }),
      this.repo.count({ where: { isAdmin: true } }),
      this.repo.count({ where: { password: IsNull() } }),
      this.repo.count({ where: { password: Not(IsNull()) } }),
      this.repo.count({
        where: {
          createdAt: MoreThanOrEqual(
            new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          ),
        },
      }),
    ]);

    return {
      totalUsers,
      activeUsers,
      blockedUsers,
      adminUsers,
      oauthUsers,
      emailUsers,
      recentRegistrations,
    };
  }

  async changePassword(
    userId: string,
    changePasswordDto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    const { currentPassword, newPassword, confirmNewPassword } =
      changePasswordDto;

    // Validate password confirmation
    if (newPassword !== confirmNewPassword) {
      throw new BadRequestException('New passwords do not match');
    }

    // Get user with password
    const user = await this.findById(userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Check if user has a password (not OAuth user)
    if (!user.password) {
      throw new BadRequestException(
        'Password change not available for OAuth users',
      );
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password,
    );
    if (!isCurrentPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    // Check if new password is different from current
    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
      throw new BadRequestException(
        'New password must be different from current password',
      );
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 12);

    // Update password
    await this.repo.update(userId, { password: hashedNewPassword });

    // Send password change notification email
    try {
      await this.mailService.sendChangePassword(user.email, user.name);
    } catch (error) {
      // Log the error but don't fail the password change
      console.error('Failed to send password change email:', error);
    }

    return { message: 'Password changed successfully' };
  }

  // For reset password token
  async setResetToken(email: string, token: string, expiry: Date) {
    await this.repo.update(
      { email },
      { resetToken: token, resetTokenExpiry: expiry },
    );
  }

  async clearResetToken(email: string) {
    await this.repo.update(
      { email },
      { resetToken: null, resetTokenExpiry: null },
    );
  }

  // Used by AuthService for reset password by token
  async findByResetToken(token: string): Promise<User | undefined> {
    const user = await this.repo.findOne({ where: { resetToken: token } });
    return user === null ? undefined : user;
  }

  async countUsersCreatedAfter(date: Date): Promise<number> {
    return await this.repo.count({
      where: {
        createdAt: MoreThanOrEqual(date),
      },
    });
  }
}
