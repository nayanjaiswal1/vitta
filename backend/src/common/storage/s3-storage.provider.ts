import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { StorageProvider } from './storage.provider';
import { StoredFile } from './storage.types';

@Injectable()
export class S3StorageProvider implements StorageProvider {
  readonly providerType = 's3' as const;
  private readonly bucket: string;
  private readonly client: S3Client;
  private readonly baseUrl?: string;

  constructor(private readonly configService: ConfigService) {
    this.bucket = this.configService.get<string>('storage.s3.bucket')!;
    this.baseUrl = this.configService.get<string>('storage.s3.baseUrl');
    this.client = new S3Client({
      region: this.configService.get<string>('storage.s3.region'),
      endpoint: this.configService.get<string>('storage.s3.endpoint'),
      forcePathStyle: this.configService.get<boolean>('storage.s3.forcePathStyle'),
      credentials: {
        accessKeyId: this.configService.get<string>('storage.s3.accessKeyId') || '',
        secretAccessKey: this.configService.get<string>('storage.s3.secretAccessKey') || '',
      },
    });
  }

  async storeFile(file: Express.Multer.File, options?: { folder?: string }): Promise<StoredFile> {
    const folder = options?.folder || 'documents';
    const extension = path.extname(file.originalname || '') || this.inferExtension(file.mimetype);
    const storageKey = `${folder}/${Date.now()}-${randomUUID()}${extension}`;
    const body = file.buffer || fs.createReadStream(file.path);

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: storageKey,
        Body: body,
        ContentType: file.mimetype,
        ContentLength: file.size,
      }),
    );

    return {
      storageProvider: this.providerType,
      storageKey,
      filePath: `s3://${this.bucket}/${storageKey}`,
      fileName: path.basename(storageKey),
      originalFileName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      url: await this.getFileUrl(storageKey),
    };
  }

  async deleteFile(storageKey: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: storageKey,
      }),
    );
  }

  async readFile(storageKey: string): Promise<Buffer> {
    const response = await this.client.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: storageKey,
      }),
    );

    const stream = response.Body as NodeJS.ReadableStream;
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
  }

  async getFileUrl(storageKey: string, expiresIn: number = 3600): Promise<string> {
    if (this.baseUrl) {
      return `${this.baseUrl.replace(/\/$/, '')}/${storageKey}`;
    }

    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: storageKey,
    });

    return getSignedUrl(this.client, command, { expiresIn });
  }

  async listFiles(folder?: string): Promise<string[]> {
    const prefix = folder ? `${folder}/` : '';

    const files: string[] = [];
    let continuationToken: string | undefined;

    do {
      const response = await this.client.send(
        new ListObjectsV2Command({
          Bucket: this.bucket,
          Prefix: prefix,
          ContinuationToken: continuationToken,
        }),
      );

      if (response.Contents) {
        for (const item of response.Contents) {
          if (item.Key) {
            files.push(item.Key);
          }
        }
      }

      continuationToken = response.NextContinuationToken;
    } while (continuationToken);

    return files;
  }

  private inferExtension(mimeType?: string): string {
    switch (mimeType) {
      case 'application/pdf':
        return '.pdf';
      case 'image/jpeg':
      case 'image/jpg':
        return '.jpg';
      case 'image/png':
        return '.png';
      default:
        return '';
    }
  }
}
