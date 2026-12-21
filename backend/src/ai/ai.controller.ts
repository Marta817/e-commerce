import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { AiService } from './ai.service.js';
import { ParseOrderTextDto } from './dto/parse-order-text.dto.js';

// Endpoint AI diproteksi JwtAuthGuard (harus login) + ThrottlerGuard (cegah spam kuota AI)
@Controller('ai')
@UseGuards(JwtAuthGuard, ThrottlerGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('parse-order')
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  parseOrder(@Body() dto: ParseOrderTextDto) {
    return this.aiService.parseOrderText(dto);
  }
}

