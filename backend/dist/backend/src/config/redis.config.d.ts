export declare const redisConfig: (() => {
    host: string;
    port: number;
    password: string;
    tls: boolean;
    db: number;
    ttl: number;
}) & import("@nestjs/config").ConfigFactoryKeyHost<{
    host: string;
    port: number;
    password: string;
    tls: boolean;
    db: number;
    ttl: number;
}>;
