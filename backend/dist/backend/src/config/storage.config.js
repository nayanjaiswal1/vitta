"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.storageConfig = void 0;
const config_1 = require("@nestjs/config");
exports.storageConfig = (0, config_1.registerAs)('storage', () => ({
    provider: (process.env.STORAGE_PROVIDER || 'local'),
    s3: {
        bucket: process.env.STORAGE_S3_BUCKET,
        region: process.env.STORAGE_S3_REGION,
        endpoint: process.env.STORAGE_S3_ENDPOINT,
        baseUrl: process.env.STORAGE_S3_BASE_URL,
        accessKeyId: process.env.STORAGE_S3_ACCESS_KEY_ID,
        secretAccessKey: process.env.STORAGE_S3_SECRET_ACCESS_KEY,
        forcePathStyle: process.env.STORAGE_S3_FORCE_PATH_STYLE === 'true',
    },
}));
//# sourceMappingURL=storage.config.js.map