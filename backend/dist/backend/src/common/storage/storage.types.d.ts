export type StorageProviderType = 'local' | 's3';
export interface StoredFile {
    storageProvider: StorageProviderType;
    storageKey: string;
    filePath: string;
    fileName: string;
    originalFileName: string;
    mimeType: string;
    size: number;
    url: string;
}
