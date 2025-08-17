import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AdminAuthController } from './admin-auth.controller';
import { AdminAuthService } from './admin-auth.service';
import { UsersModule } from '../users/users.module';
import { ProjectsModule } from '../projects/projects.module';
import { ChatModule } from '../chat/chat.module';
import { MailModule } from '../mail/mail.module';
import { AdminGuard } from './guards/admin.guard';
import { FeatureFlagGuard } from './guards/feature-flag.guard';
import { AdminJwtStrategy } from '../auth/strategies/admin-jwt.strategy';
import { User } from '../users/user.entity';
import { Project } from '../projects/project.entity';
import { Chat } from '../chat/chat.entity';
import { Admin } from './admin.entity';
import { SystemSettings } from './entities/system-settings.entity';
import { SecurityEvent } from './entities/security-event.entity';
import { SettingsIntegrationService } from './services/settings-integration.service';
import { SecurityEventsService } from './services/security-events.service';

@Module({
  imports: [
    UsersModule,
    ProjectsModule,
    ChatModule,
    MailModule,
    TypeOrmModule.forFeature([
      User,
      Project,
      Chat,
      Admin,
      SystemSettings,
      SecurityEvent,
    ]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get('JWT_SECRET'),
        signOptions: { expiresIn: '24h' },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AdminController, AdminAuthController],
  providers: [
    AdminService,
    AdminAuthService,
    AdminGuard,
    FeatureFlagGuard,
    AdminJwtStrategy,
    SettingsIntegrationService,
    SecurityEventsService,
  ],
  exports: [
    AdminService,
    AdminAuthService,
    AdminGuard,
    SettingsIntegrationService,
    SecurityEventsService,
  ],
})
export class AdminModule {}
