import { Injectable } from '@nestjs/common';
import { AdminService } from '../admin.service';

@Injectable()
export class SettingsIntegrationService {
  constructor(private readonly adminService: AdminService) {}

  async canUserRegister(): Promise<boolean> {
    return this.adminService.isFeatureEnabled('allowUserRegistration');
  }

  async canUserLoginWithOAuth(): Promise<boolean> {
    return this.adminService.isFeatureEnabled('allowOAuthLogin');
  }

  async canUserLoginWithEmail(): Promise<boolean> {
    return this.adminService.isFeatureEnabled('allowEmailLogin');
  }

  async canUserCreateProject(): Promise<boolean> {
    return this.adminService.isFeatureEnabled('allowProjectCreation');
  }

  async canUserUseChat(): Promise<boolean> {
    return this.adminService.isFeatureEnabled('allowChatFeatures');
  }

  async getMaxProjectsPerUser(): Promise<number> {
    const settings = await this.adminService.getSystemSettings();
    return settings.maxProjectsPerUser || 50;
  }

  async getMaxFileUploadSize(): Promise<number> {
    const settings = await this.adminService.getSystemSettings();
    return settings.maxFileUploadSize || 10;
  }

  async getApiRateLimit(): Promise<number> {
    const settings = await this.adminService.getSystemSettings();
    return settings.apiRateLimit || 100;
  }

  async isSystemInMaintenanceMode(): Promise<boolean> {
    return this.adminService.isMaintenanceMode();
  }

  async getMaintenanceMessage(): Promise<string> {
    return this.adminService.getMaintenanceMessage();
  }

  async getSystemAnnouncement(): Promise<{ show: boolean; message: string }> {
    return this.adminService.getSystemAnnouncement();
  }

  async validateUserCanCreateProject(
    userId: string,
    currentProjectCount: number,
  ): Promise<{ allowed: boolean; reason?: string }> {
    const canCreate = await this.canUserCreateProject();
    if (!canCreate) {
      return {
        allowed: false,
        reason: 'Project creation is currently disabled',
      };
    }

    const maxProjects = await this.getMaxProjectsPerUser();
    if (currentProjectCount >= maxProjects) {
      return {
        allowed: false,
        reason: `Maximum projects per user (${maxProjects}) reached`,
      };
    }

    return { allowed: true };
  }

  async validateFileUploadSize(
    fileSizeInMB: number,
  ): Promise<{ allowed: boolean; reason?: string }> {
    const maxSize = await this.getMaxFileUploadSize();
    if (fileSizeInMB > maxSize) {
      return {
        allowed: false,
        reason: `File size exceeds maximum allowed size of ${maxSize}MB`,
      };
    }

    return { allowed: true };
  }
}

