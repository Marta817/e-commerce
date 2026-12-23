import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  RateLimit,
  RateLimitGuard,
} from '../common/guards/rate-limit.guard.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import {
  type AuthenticatedRequest,
  JwtAuthGuard,
} from './guards/jwt-auth.guard.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // Registrasi akun baru (dibatasi rate limit maks 10x per menit)
  @Post('register')
  @UseGuards(RateLimitGuard)
  @RateLimit({ limit: 10, ttl: 60000 })
  @HttpCode(HttpStatus.CREATED)
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  // Login (rate limit maks 5 percobaan per menit -> ke-6 kena 429 Too Many Requests)
  @Post('login')
  @UseGuards(RateLimitGuard)
  @RateLimit({ limit: 5, ttl: 60000 })
  @HttpCode(HttpStatus.OK)
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  // Endpoint privat: profil user yang sedang login (wajib Bearer token)
  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  getProfile(@Req() req: AuthenticatedRequest) {
    return this.authService.getProfile(req.user!.sub);
  }
}

