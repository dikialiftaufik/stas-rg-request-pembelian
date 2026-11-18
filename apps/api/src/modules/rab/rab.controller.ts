import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Put,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import type { z } from 'zod';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtCookieAuthGuard } from '../../common/guards/jwt-cookie-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import type { AuthenticatedUser } from '../auth/auth.types';
import type { UploadedInvoiceFileInput } from '../purchase-requests/purchase-requests.service';
import { rabCreateSchema, rabMigrationSchema } from './dto/rab.dto';
import { toRabItem } from './rab.types';
import { RabService } from './rab.service';

function metadata<T>(schema: z.ZodType<T>, raw: string): T {
  try {
    return schema.parse(JSON.parse(raw) as unknown);
  } catch {
    throw new BadRequestException('Metadata atau baris RAB tidak valid.');
  }
}
@Controller('rabs')
@UseGuards(JwtCookieAuthGuard, RolesGuard)
export class RabController {
  constructor(@Inject(RabService) private readonly service: RabService) {}
  @Get()
  @Roles('admin', 'pengaju')
  list(@CurrentUser() actor: AuthenticatedUser) {
    return this.service.list(actor);
  }
  @Post()
  @Roles('admin')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024, fieldSize: 2 * 1024 * 1024 } }),
  )
  create(
    @Body('metadata') raw: string,
    @UploadedFile() file: UploadedInvoiceFileInput | undefined,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.createVersion(metadata(rabCreateSchema, raw), file, actor);
  }
  @Post('migrate-local')
  @Roles('admin')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024, fieldSize: 2 * 1024 * 1024 } }),
  )
  migrate(
    @Body('metadata') raw: string,
    @UploadedFile() file: UploadedInvoiceFileInput | undefined,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.migrateLocal(metadata(rabMigrationSchema, raw), file, actor);
  }
  @Get(':id')
  @Roles('admin', 'pengaju')
  async find(@Param('id') id: string, @CurrentUser() actor: AuthenticatedUser) {
    return { data: toRabItem(await this.service.find(id, actor)) };
  }
  @Post(':id/activate')
  @Roles('admin')
  activate(@Param('id') id: string, @CurrentUser() actor: AuthenticatedUser) {
    return this.service.activate(id, actor);
  }
  @Put(':id/file')
  @Roles('admin')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  restore(
    @Param('id') id: string,
    @UploadedFile() file: UploadedInvoiceFileInput | undefined,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.restoreFile(id, file, actor);
  }
  @Get(':id/file')
  @Roles('admin', 'pengaju')
  async file(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Res() res: Response,
  ) {
    const file = await this.service.file(id, actor);
    res.setHeader('Content-Type', file.mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
    );
    res.end(file.content);
  }
}
