import { Inject, Injectable } from '@nestjs/common';
import { STORAGE_PROVIDER } from './storage.constants';
import { StorageProvider } from './storage.provider';
import { StoredFile } from './storage.types';

@Injectable()
export class StorageService {
  constructor(@Inject(STORAGE_PROVIDER) private readonly provider: StorageProvider) {}

  async storeUploadedFile(
    file: Express.Multer.File,
    options?: { folder?: string },
  ): Promise<StoredFile> {
    return this.provider.storeFile(file, options);
  }

  async deleteFile(storageKey: string): Promise<void> {
    return this.provider.deleteFile(storageKey);
  }

  async readFile(storageKey: string): Promise<Buffer> {
    return this.provider.readFile(storageKey);
  }

  async getFileUrl(storageKey: string, expiresIn?: number): Promise<string> {
    if (this.provider.getFileUrl) {
      return this.provider.getFileUrl(storageKey, expiresIn);
    }

    return '';
  }

  async listFiles(folder?: string): Promise<string[]> {
    if (this.provider.listFiles) {
      return this.provider.listFiles(folder);
    }

    return [];
  }
}
