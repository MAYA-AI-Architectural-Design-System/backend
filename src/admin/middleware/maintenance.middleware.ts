import {
  Injectable,
  NestMiddleware,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { AdminService } from '../admin.service';

@Injectable()
export class MaintenanceMiddleware implements NestMiddleware {
  constructor(private readonly adminService: AdminService) {}

  async use(req: Request, res: Response, next: NextFunction) {
    try {
      // Skip maintenance check for admin endpoints and health checks
      if (
        req.path.startsWith('/admin') ||
        req.path === '/health' ||
        req.path === '/api'
      ) {
        return next();
      }

      const isMaintenanceMode = await this.adminService.isMaintenanceMode();

      if (isMaintenanceMode) {
        const maintenanceMessage =
          await this.adminService.getMaintenanceMessage();
        throw new ServiceUnavailableException({
          message: maintenanceMessage,
          maintenanceMode: true,
        });
      }

      next();
    } catch (error) {
      next(error);
    }
  }
}

