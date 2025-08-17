import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // Check if user exists and is an admin (either from user table or admin table)
    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    // For admin table users, check type
    if (user.type === 'admin') {
      return true;
    }

    // For user table users, check isAdmin flag
    if (user.isAdmin) {
      return true;
    }

    throw new ForbiddenException('Admin access only');
  }
}
