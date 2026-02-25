import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { AdminService } from './admin.service';
import { CreateUserDto } from './dto/create-user.dto';
import { AddMembershipDto } from './dto/add-membership.dto';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SUPER_ADMIN)
export class AdminController {
  constructor(private svc: AdminService) {}

  @Get('users')
  users(@Req() req: any) { return this.svc.listUsers(req.user); }

  @Get('orgs')
  orgs(@Req() req: any) { return this.svc.listOrgs(req.user); }

  @Get('users/:id/memberships')
  memberships(@Param('id') id: string, @Req() req: any) { return this.svc.listMemberships(id, req.user); }

  @Post('users')
  createUser(@Body() dto: CreateUserDto, @Req() req: any) { return this.svc.createUser(dto, req.user); }

  @Post('memberships')
  addMembership(@Body() dto: AddMembershipDto, @Req() req: any) { return this.svc.addMembership(dto, req.user); }
}
