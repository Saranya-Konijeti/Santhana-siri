import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import type { AuthPrincipal } from '../auth/auth.types';
import { AuditService } from './audit.service';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly audit: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<{
      method: string;
      route?: { path?: string };
      params?: { coupleId?: string };
      user?: AuthPrincipal;
    }>();

    return next.handle().pipe(
      tap(() => {
        if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method))
          return;
        if (!request.user) return;
        void this.audit.append({
          actorUserId: request.user.sub,
          coupleId: request.params?.coupleId,
          action: `${request.method} ${request.route?.path ?? 'unknown'}`,
          entityType: 'API_REQUEST',
        });
      }),
    );
  }
}
