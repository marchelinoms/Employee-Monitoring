import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

export interface UploadedFileInfo {
  originalFilename: string;
  storagePath: string;
  mimeType: string;
  fileSize: number;
}

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

@Injectable()
export class FilesService {
  private readonly uploadDir: string;

  constructor(private readonly configService: ConfigService) {
    this.uploadDir = this.configService.get<string>('UPLOAD_DIR', 'uploads');
    this.ensureUploadDir();
  }

  private ensureUploadDir(): void {
    const fullPath = path.resolve(this.uploadDir);
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true });
    }
  }

  async saveFile(
    file: Express.Multer.File,
    subFolder?: string,
  ): Promise<UploadedFileInfo> {
    // Validate file
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException(
        `Invalid file type. Allowed: ${ALLOWED_MIME_TYPES.join(', ')}`,
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException(
        `File too large. Maximum size: ${MAX_FILE_SIZE / 1024 / 1024}MB`,
      );
    }

    // Generate unique filename
    const ext = path.extname(file.originalname);
    const uniqueFilename = `${uuidv4()}${ext}`;

    // Create subfolder path
    const datePath = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const targetDir = path.resolve(
      this.uploadDir,
      subFolder ?? 'general',
      datePath,
    );

    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const storagePath = path.join(targetDir, uniqueFilename);

    // Write file
    await fs.promises.writeFile(storagePath, file.buffer);

    return {
      originalFilename: file.originalname,
      storagePath: path.relative(this.uploadDir, storagePath),
      mimeType: file.mimetype,
      fileSize: file.size,
    };
  }

  async deleteFile(storagePath: string): Promise<void> {
    const fullPath = path.resolve(this.uploadDir, storagePath);
    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath);
    }
  }

  getFileUrl(storagePath: string): string {
    // In production, this would return a signed URL or CDN path
    // For now, return a relative API path
    return `/api/v1/files/${storagePath}`;
  }

  getFilePath(storagePath: string): string {
    return path.resolve(this.uploadDir, storagePath);
  }
}
