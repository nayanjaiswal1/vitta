import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { StorageProvider } from './storage.provider';
import { StoredFile } from './storage.types';

@Injectable()
export class LocalStorageProvider implements StorageProvider {
  readonly providerType = 'local' as const;

  constructor(private readonly configService: ConfigService) {}

  async storeFile(file: Express.Multer.File, options?: { folder?: string }): Promise<StoredFile> {
    const uploadRoot = this.configService.get<string>('upload.uploadPath') || './uploads';
    const folder = options?.folder || 'documents';
    const targetDir = path.resolve(uploadRoot, folder);
    await fs.promises.mkdir(targetDir, { recursive: true });

    const extension = path.extname(file.originalname || '') || this.inferExtension(file.mimetype);
    const fileName = `${Date.now()}-${randomUUID()}${extension}`;
    const filePath = path.join(targetDir, fileName);

    if (file.buffer) {
      await fs.promises.writeFile(filePath, file.buffer);
    } else if (file.path && fs.existsSync(file.path) && path.resolve(file.path) !== filePath) {
      await fs.promises.copyFile(file.path, filePath);
    } else {
      throw new Error('Uploaded file payload was not available for storage.');
    }

    return {
      storageProvider: this.providerType,
      storageKey: path.join(folder, fileName).replace(/\\/g, '/'),
      filePath,
      fileName,
      originalFileName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      url: `/uploads/${folder}/${fileName}`.replace(/\\/g, '/'),
    };
  }

  async deleteFile(storageKey: string): Promise<void> {
    const uploadRoot = this.configService.get<string>('upload.uploadPath') || './uploads';
    const filePath = path.resolve(uploadRoot, storageKey);
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
  }

  async readFile(storageKey: string): Promise<Buffer> {
    const uploadRoot = this.configService.get<string>('upload.uploadPath') || './uploads';
    const filePath = path.resolve(uploadRoot, storageKey);
    return fs.promises.readFile(filePath);
  }

  async getFileUrl(storageKey: string): Promise<string> {
    return `/uploads/${storageKey}`.replace(/\\/g, '/');
  }

  async listFiles(folder?: string): Promise<string[]> {
    const uploadRoot = this.configService.get<string>('upload.uploadPath') || './uploads';
    const targetDir = path.resolve(uploadRoot, folder || '');

    if (!fs.existsSync(targetDir)) {
      return [];
    }

    const files: string[] = [];

    const walkDir = async (dir: string) => {
      const entries = await fs.promises.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          await walkDir(fullPath);
        } else if (entry.isFile()) {
          const relativePath = path.relative(uploadRoot, fullPath).replace(/\\/g, '/');
          files.push(relativePath);
        }
      }
    };

    await walkDir(targetDir);
    return files;
  }

  private inferExtension(mimeType?: string): string {
    switch (mimeType) {
      case 'application/pdf':
        return '.pdf';
      case 'image/jpeg':
      case 'image/jpg':
        return '.jpg';
      case 'image/png':
        return '.png';
      default:
        return '';
    }
  }
}
