import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '@/prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';

function sha256(input: string) {
  return createHash('sha256').update(input).digest('hex');
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { memberships: { where: { status: 'ACTIVE' } } },
    });
    if (!user || !user.isActive) throw new UnauthorizedException('Invalid credentials');

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    const accessToken = await this.jwt.signAsync({ sub: user.id });

    const refreshToken = cryptoRandomToken(48);
    const refreshHash = sha256(refreshToken);

    const expires = new Date(Date.now() + parseDurationMs(this.config.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '14d'));
    await this.prisma.refreshToken.create({
      data: { userId: user.id, tokenHash: refreshHash, expiresAt: expires },
    });

    return { accessToken, refreshToken };
  }

  async refresh(refreshToken: string) {
    const tokenHash = sha256(refreshToken);
    const found = await this.prisma.refreshToken.findFirst({
      where: { tokenHash, revoked: false, expiresAt: { gt: new Date() } },
    });
    if (!found) throw new UnauthorizedException('Invalid refresh token');

    // rotate
    await this.prisma.refreshToken.update({ where: { id: found.id }, data: { revoked: true } });

    const accessToken = await this.jwt.signAsync({ sub: found.userId });
    const newRefresh = cryptoRandomToken(48);
    const newHash = sha256(newRefresh);
    const expires = new Date(Date.now() + parseDurationMs(this.config.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '14d'));

    await this.prisma.refreshToken.create({
      data: { userId: found.userId, tokenHash: newHash, expiresAt: expires },
    });

    return { accessToken, refreshToken: newRefresh };
  }
}

function cryptoRandomToken(len: number) {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_';
  let out = '';
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

// supports '15m', '14d', '2h'
function parseDurationMs(s: string): number {
  const m = /^([0-9]+)\s*([smhd])$/.exec(s.trim());
  if (!m) return 14 * 24 * 60 * 60 * 1000;
  const n = Number(m[1]);
  const unit = m[2];
  const mult: Record<string, number> = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return n * mult[unit];
}
