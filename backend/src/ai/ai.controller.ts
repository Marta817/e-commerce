import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import {
  RateLimit,
  RateLimitGuard,
} from '../common/guards/rate-limit.guard.js';
import { AiService } from './ai.service.js';
import { ParseOrderTextDto } from './dto/parse-order-text.dto.js';

// Endpoint AI diproteksi JwtAuthGuard (harus login) + RateLimitGuard (cegah spam kuota AI)
@Controller('ai')
@UseGuards(JwtAuthGuard, RateLimitGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('parse-order')
  @RateLimit({ limit: 15, ttl: 60000 })
  @HttpCode(HttpStatus.OK)
  parseOrder(@Body() dto: ParseOrderTextDto) {
    return this.aiService.parseOrderText(dto);
  }
}

