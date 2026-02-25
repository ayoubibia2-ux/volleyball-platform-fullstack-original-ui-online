import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@/prisma/prisma.service';
import { Role } from '@prisma/client';

type JwtPayload = { sub: string };

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private config: ConfigService, private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.get<string>('JWT_ACCESS_SECRET'),
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: { memberships: { where: { status: 'ACTIVE' } } },
    });
    if (!user || !user.isActive) return null;

    const roles = Array.from(new Set(user.memberships.map((m) => m.role))) as Role[];
    const orgIds = user.memberships.map((m) => m.orgId);

    return { userId: user.id, email: user.email, roles, orgIds };
  }
}
