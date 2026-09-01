export declare const storageConfig: (() => {
    provider: "local" | "s3";
    s3: {
        bucket: string;
        region: string;
        endpoint: string;
        baseUrl: string;
        accessKeyId: string;
        secretAccessKey: string;
        forcePathStyle: boolean;
    };
}) & import("@nestjs/config").ConfigFactoryKeyHost<{
    provider: "local" | "s3";
    s3: {
        bucket: string;
        region: string;
        endpoint: string;
        baseUrl: string;
        accessKeyId: string;
        secretAccessKey: string;
        forcePathStyle: boolean;
    };
}>;
