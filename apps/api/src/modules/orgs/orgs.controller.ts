import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { OrgsService } from './orgs.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { RolesGuard } from '@/common/guards/roles.guard';
import { CreateOrgDto } from './dto/create-org.dto';

@Controller('orgs')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrgsController {
  constructor(private orgs: OrgsService) {}

  @Get()
  list(@Req() req: any) {
    return this.orgs.listForUser(req.user.userId);
  }

  @Post()
  @Roles(Role.SUPER_ADMIN)
  create(@Body() dto: CreateOrgDto, @Req() req: any) {
    return this.orgs.create(dto, req.user);
  }
}
