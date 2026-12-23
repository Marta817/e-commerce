import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

export interface RateLimitOptions {
  limit: number;
  ttl: number; // dalam milidetik
}

export const RATE_LIMIT_KEY = 'storeku_rate_limit';

export const RateLimit = (options: RateLimitOptions) =>
  SetMetadata(RATE_LIMIT_KEY, options);

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

interface HttpRequestLike {
  ip?: string;
  path?: string;
  originalUrl?: string;
  headers?: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
}

interface HttpResponseLike {
  setHeader?: (name: string, value: string | number) => void;
}

@Injectable()
export class RateLimitGuard implements CanActivate {
  private static readonly hits = new Map<string, RateLimitEntry>();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const options =
      this.reflector.getAllAndOverride<RateLimitOptions>(RATE_LIMIT_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? { limit: 30, ttl: 60000 };

    const http = context.switchToHttp();
    const request = http.getRequest<HttpRequestLike>();
    const response = http.getResponse<HttpResponseLike>();

    const now = Date.now();
    this.cleanupExpired(now);

    const clientIp = this.extractClientIp(request);
    const routeKey = request.path || request.originalUrl || 'default';
    const key = `${clientIp}:${routeKey}`;

    const existing = RateLimitGuard.hits.get(key);
    let entry: RateLimitEntry;

    if (!existing || existing.resetAt <= now) {
      entry = { count: 1, resetAt: now + options.ttl };
      RateLimitGuard.hits.set(key, entry);
    } else {
      existing.count += 1;
      entry = existing;
    }

    const remaining = Math.max(0, options.limit - entry.count);
    const resetSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

    response?.setHeader?.('X-RateLimit-Limit', options.limit);
    response?.setHeader?.('X-RateLimit-Remaining', remaining);
    response?.setHeader?.('X-RateLimit-Reset', resetSeconds);

    if (entry.count > options.limit) {
      response?.setHeader?.('Retry-After', resetSeconds);
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          error: 'Too Many Requests',
          message: `Terlalu banyak percobaan. Silakan coba lagi dalam ${resetSeconds} detik.`,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }

  private extractClientIp(request: HttpRequestLike): string {
    const forwarded = request.headers?.['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
      return forwarded.split(',')[0].trim();
    }
    if (Array.isArray(forwarded) && forwarded.length > 0) {
      return forwarded[0].trim();
    }
    return request.ip || request.socket?.remoteAddress || 'unknown';
  }

  private cleanupExpired(now: number): void {
    if (RateLimitGuard.hits.size < 200) {
      return;
    }
    for (const [key, entry] of RateLimitGuard.hits.entries()) {
      if (entry.resetAt <= now) {
        RateLimitGuard.hits.delete(key);
      }
    }
  }
}

