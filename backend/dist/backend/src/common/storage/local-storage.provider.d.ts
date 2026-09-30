import { ConfigService } from '@nestjs/config';
import { StorageProvider } from './storage.provider';
import { StoredFile } from './storage.types';
export declare class LocalStorageProvider implements StorageProvider {
    private readonly configService;
    readonly providerType: "local";
    constructor(configService: ConfigService);
    storeFile(file: Express.Multer.File, options?: {
        folder?: string;
    }): Promise<StoredFile>;
    deleteFile(storageKey: string): Promise<void>;
    readFile(storageKey: string): Promise<Buffer>;
    getFileUrl(storageKey: string): Promise<string>;
    listFiles(folder?: string): Promise<string[]>;
    private inferExtension;
}
