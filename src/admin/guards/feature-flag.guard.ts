import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AdminService } from '../admin.service';

@Injectable()
export class FeatureFlagGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private readonly adminService: AdminService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredFeature = this.reflector.get<string>(
      'requiredFeature',
      context.getHandler(),
    );

    if (!requiredFeature) {
      return true; // No feature requirement specified
    }

    const isEnabled = await this.adminService.isFeatureEnabled(requiredFeature);

    if (!isEnabled) {
      throw new ForbiddenException(
        `Feature '${requiredFeature}' is currently disabled`,
      );
    }

    return true;
  }
}

