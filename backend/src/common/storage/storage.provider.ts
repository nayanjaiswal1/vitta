import { StoredFile, StorageProviderType } from './storage.types';

export interface StorageProvider {
  readonly providerType: StorageProviderType;
  storeFile(file: Express.Multer.File, options?: { folder?: string }): Promise<StoredFile>;
  deleteFile(storageKey: string): Promise<void>;
  readFile(storageKey: string): Promise<Buffer>;
  getFileUrl?(storageKey: string, expiresIn?: number): Promise<string>;
  listFiles?(folder?: string): Promise<string[]>; // Returns list of storage keys
}
