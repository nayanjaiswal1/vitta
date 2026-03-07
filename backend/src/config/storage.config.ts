import { registerAs } from '@nestjs/config';

export const storageConfig = registerAs('storage', () => ({
  provider: (process.env.STORAGE_PROVIDER || 'local') as 'local' | 's3',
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
