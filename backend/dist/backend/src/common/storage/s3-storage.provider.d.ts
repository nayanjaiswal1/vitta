import { ConfigService } from '@nestjs/config';
import { StorageProvider } from './storage.provider';
import { StoredFile } from './storage.types';
export declare class S3StorageProvider implements StorageProvider {
    private readonly configService;
    readonly providerType: "s3";
    private readonly bucket;
    private readonly client;
    private readonly baseUrl?;
    constructor(configService: ConfigService);
    storeFile(file: Express.Multer.File, options?: {
        folder?: string;
    }): Promise<StoredFile>;
    deleteFile(storageKey: string): Promise<void>;
    readFile(storageKey: string): Promise<Buffer>;
    getFileUrl(storageKey: string, expiresIn?: number): Promise<string>;
    listFiles(folder?: string): Promise<string[]>;
    private inferExtension;
}
