import { ImportSourceKind, ImportStatus } from '@database/entities';
declare const ImportType: typeof ImportSourceKind;
type ImportType = ImportSourceKind;
export declare class CreateImportDto {
    type: ImportType;
    fileName: string;
    description?: string;
}
export declare class ParseFileDto {
    fileContent: string;
    fileType: ImportType;
    mappingConfig?: Record<string, any>;
}
export declare class ConfirmImportDto {
    importId: string;
    transactions: any[];
    defaultAccountId?: string;
    autoCategorize?: boolean;
}
export declare class GetImportHistoryDto {
    status?: ImportStatus;
    type?: ImportType;
}
export {};
