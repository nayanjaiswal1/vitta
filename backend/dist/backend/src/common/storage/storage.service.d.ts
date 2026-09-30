import { StorageProvider } from './storage.provider';
import { StoredFile } from './storage.types';
export declare class StorageService {
    private readonly provider;
    constructor(provider: StorageProvider);
    storeUploadedFile(file: Express.Multer.File, options?: {
        folder?: string;
    }): Promise<StoredFile>;
    deleteFile(storageKey: string): Promise<void>;
    readFile(storageKey: string): Promise<Buffer>;
    getFileUrl(storageKey: string, expiresIn?: number): Promise<string>;
    listFiles(folder?: string): Promise<string[]>;
}
