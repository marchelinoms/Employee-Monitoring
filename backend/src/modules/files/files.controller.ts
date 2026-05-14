import {
  Controller,
  Get,
  Param,
  Res,
  NotFoundException,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import * as fs from 'fs';
import { FilesService } from './files.service';
import { JwtAuthGuard } from '../auth/guards';

@ApiTags('Files')
@ApiBearerAuth()
@Controller('files')
@UseGuards(JwtAuthGuard)
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Get('*path')
  @ApiOperation({ summary: 'Get uploaded file' })
  @ApiParam({ name: 'path', description: 'File path' })
  async getFile(@Param('path') path: string | string[], @Res() res: Response): Promise<void> {
    const requestedPath = Array.isArray(path) ? path.join('/') : path;
    const filePath = this.filesService.getFilePath(requestedPath);

    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('File not found');
    }

    res.sendFile(filePath);
  }
}
