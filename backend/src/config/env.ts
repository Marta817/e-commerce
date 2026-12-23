import 'dotenv/config';

// Helper untuk membaca konfigurasi wajib dari environment variable (fail-fast jika belum diatur)
export function getRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Environment variable "${name}" wajib diisi di .env atau dashboard hosting sebelum server dijalankan.`,
    );
  }
  return value;
}

export function getJwtSecret(): string {
  return getRequiredEnv('JWT_SECRET');
}

type JwtExpiresValue = `${number}${'s' | 'm' | 'h' | 'd'}`;

export function getJwtExpiresIn(): JwtExpiresValue {
  const value = process.env.JWT_EXPIRES_IN?.trim() || '1d';
  return value as JwtExpiresValue;
}

export function getCorsOrigins(): string[] {
  const raw =
    process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:5174';
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export function getServerPort(): number {
  const parsed = Number(process.env.PORT);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 3000;
}
