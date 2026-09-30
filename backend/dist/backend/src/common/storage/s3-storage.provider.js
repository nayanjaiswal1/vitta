"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.S3StorageProvider = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const client_s3_1 = require("@aws-sdk/client-s3");
const s3_request_presigner_1 = require("@aws-sdk/s3-request-presigner");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const crypto_1 = require("crypto");
let S3StorageProvider = class S3StorageProvider {
    constructor(configService) {
        this.configService = configService;
        this.providerType = 's3';
        this.bucket = this.configService.get('storage.s3.bucket');
        this.baseUrl = this.configService.get('storage.s3.baseUrl');
        this.client = new client_s3_1.S3Client({
            region: this.configService.get('storage.s3.region'),
            endpoint: this.configService.get('storage.s3.endpoint'),
            forcePathStyle: this.configService.get('storage.s3.forcePathStyle'),
            credentials: {
                accessKeyId: this.configService.get('storage.s3.accessKeyId') || '',
                secretAccessKey: this.configService.get('storage.s3.secretAccessKey') || '',
            },
        });
    }
    async storeFile(file, options) {
        const folder = options?.folder || 'documents';
        const extension = path.extname(file.originalname || '') || this.inferExtension(file.mimetype);
        const storageKey = `${folder}/${Date.now()}-${(0, crypto_1.randomUUID)()}${extension}`;
        const body = file.buffer || fs.createReadStream(file.path);
        await this.client.send(new client_s3_1.PutObjectCommand({
            Bucket: this.bucket,
            Key: storageKey,
            Body: body,
            ContentType: file.mimetype,
            ContentLength: file.size,
        }));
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
    async deleteFile(storageKey) {
        await this.client.send(new client_s3_1.DeleteObjectCommand({
            Bucket: this.bucket,
            Key: storageKey,
        }));
    }
    async readFile(storageKey) {
        const response = await this.client.send(new client_s3_1.GetObjectCommand({
            Bucket: this.bucket,
            Key: storageKey,
        }));
        const stream = response.Body;
        const chunks = [];
        for await (const chunk of stream) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
        return Buffer.concat(chunks);
    }
    async getFileUrl(storageKey, expiresIn = 3600) {
        if (this.baseUrl) {
            return `${this.baseUrl.replace(/\/$/, '')}/${storageKey}`;
        }
        const command = new client_s3_1.GetObjectCommand({
            Bucket: this.bucket,
            Key: storageKey,
        });
        return (0, s3_request_presigner_1.getSignedUrl)(this.client, command, { expiresIn });
    }
    async listFiles(folder) {
        const prefix = folder ? `${folder}/` : '';
        const files = [];
        let continuationToken;
        do {
            const response = await this.client.send(new client_s3_1.ListObjectsV2Command({
                Bucket: this.bucket,
                Prefix: prefix,
                ContinuationToken: continuationToken,
            }));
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
    inferExtension(mimeType) {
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
};
exports.S3StorageProvider = S3StorageProvider;
exports.S3StorageProvider = S3StorageProvider = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], S3StorageProvider);
//# sourceMappingURL=s3-storage.provider.js.map