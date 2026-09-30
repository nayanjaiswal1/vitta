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
exports.LocalStorageProvider = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const crypto_1 = require("crypto");
let LocalStorageProvider = class LocalStorageProvider {
    constructor(configService) {
        this.configService = configService;
        this.providerType = 'local';
    }
    async storeFile(file, options) {
        const uploadRoot = this.configService.get('upload.uploadPath') || './uploads';
        const folder = options?.folder || 'documents';
        const targetDir = path.resolve(uploadRoot, folder);
        await fs.promises.mkdir(targetDir, { recursive: true });
        const extension = path.extname(file.originalname || '') || this.inferExtension(file.mimetype);
        const fileName = `${Date.now()}-${(0, crypto_1.randomUUID)()}${extension}`;
        const filePath = path.join(targetDir, fileName);
        if (file.buffer) {
            await fs.promises.writeFile(filePath, file.buffer);
        }
        else if (file.path && fs.existsSync(file.path) && path.resolve(file.path) !== filePath) {
            await fs.promises.copyFile(file.path, filePath);
        }
        else {
            throw new Error('Uploaded file payload was not available for storage.');
        }
        return {
            storageProvider: this.providerType,
            storageKey: path.join(folder, fileName).replace(/\\/g, '/'),
            filePath,
            fileName,
            originalFileName: file.originalname,
            mimeType: file.mimetype,
            size: file.size,
            url: `/uploads/${folder}/${fileName}`.replace(/\\/g, '/'),
        };
    }
    async deleteFile(storageKey) {
        const uploadRoot = this.configService.get('upload.uploadPath') || './uploads';
        const filePath = path.resolve(uploadRoot, storageKey);
        if (fs.existsSync(filePath)) {
            await fs.promises.unlink(filePath);
        }
    }
    async readFile(storageKey) {
        const uploadRoot = this.configService.get('upload.uploadPath') || './uploads';
        const filePath = path.resolve(uploadRoot, storageKey);
        return fs.promises.readFile(filePath);
    }
    async getFileUrl(storageKey) {
        return `/uploads/${storageKey}`.replace(/\\/g, '/');
    }
    async listFiles(folder) {
        const uploadRoot = this.configService.get('upload.uploadPath') || './uploads';
        const targetDir = path.resolve(uploadRoot, folder || '');
        if (!fs.existsSync(targetDir)) {
            return [];
        }
        const files = [];
        const walkDir = async (dir) => {
            const entries = await fs.promises.readdir(dir, { withFileTypes: true });
            for (const entry of entries) {
                const fullPath = path.join(dir, entry.name);
                if (entry.isDirectory()) {
                    await walkDir(fullPath);
                }
                else if (entry.isFile()) {
                    const relativePath = path.relative(uploadRoot, fullPath).replace(/\\/g, '/');
                    files.push(relativePath);
                }
            }
        };
        await walkDir(targetDir);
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
exports.LocalStorageProvider = LocalStorageProvider;
exports.LocalStorageProvider = LocalStorageProvider = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], LocalStorageProvider);
//# sourceMappingURL=local-storage.provider.js.map