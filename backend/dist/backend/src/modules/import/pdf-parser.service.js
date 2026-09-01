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
var PdfParserService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PdfParserService = void 0;
const common_1 = require("@nestjs/common");
const fs = __importStar(require("fs"));
const pdf_mjs_1 = require("pdfjs-dist/legacy/build/pdf.mjs");
let PdfParserService = PdfParserService_1 = class PdfParserService {
    constructor() {
        this.logger = new common_1.Logger(PdfParserService_1.name);
    }
    async parsePdf(filePath) {
        try {
            const dataBuffer = await fs.promises.readFile(filePath);
            const uint8Array = new Uint8Array(dataBuffer.buffer, dataBuffer.byteOffset, dataBuffer.byteLength);
            const loadingTask = (0, pdf_mjs_1.getDocument)({
                data: uint8Array,
            });
            const pdfDocument = await loadingTask.promise;
            let fullText = '';
            for (let i = 1; i <= pdfDocument.numPages; i++) {
                const page = await pdfDocument.getPage(i);
                const textContent = await page.getTextContent();
                const items = textContent.items;
                let pageText = '';
                let lastY = -1;
                for (const item of items) {
                    const y = item.transform[5];
                    if (lastY !== -1 && Math.abs(y - lastY) > 5) {
                        pageText += '\n';
                    }
                    pageText += item.str + ' ';
                    lastY = y;
                }
                fullText += pageText.trim() + '\n\n';
            }
            const metadata = await pdfDocument.getMetadata().catch(() => null);
            await pdfDocument.destroy();
            return {
                text: fullText,
                numPages: pdfDocument.numPages,
                metadata: metadata?.info || null,
                isPasswordProtected: false,
                tables: this.extractTables(fullText),
                confidence: 90,
            };
        }
        catch (error) {
            const isPasswordError = error.message?.toLowerCase().includes('password') ||
                error.message?.toLowerCase().includes('encrypted') ||
                error.message?.toLowerCase().includes('incorrectpassword') ||
                error.message?.toLowerCase().includes('needpassword') ||
                error.name?.toLowerCase() === 'passwordexception' ||
                error?.code === 1 ||
                error?.code === 2;
            if (isPasswordError) {
                throw new common_1.BadRequestException({
                    error: 'PASSWORD_REQUIRED',
                    message: 'PDF is password-protected. Please provide a password.',
                    isPasswordProtected: true,
                });
            }
            this.logger.error(`Error parsing PDF: ${error.message}`, error.stack);
            throw new common_1.BadRequestException({
                error: 'PDF_PARSE_ERROR',
                message: `Failed to parse PDF: ${error.message}`,
            });
        }
    }
    async parsePdfWithPassword(filePath, password) {
        try {
            const dataBuffer = await fs.promises.readFile(filePath);
            const uint8Array = new Uint8Array(dataBuffer.buffer, dataBuffer.byteOffset, dataBuffer.byteLength);
            const loadingTask = (0, pdf_mjs_1.getDocument)({
                data: uint8Array,
                password: password,
            });
            const pdfDocument = await loadingTask.promise;
            let fullText = '';
            for (let i = 1; i <= pdfDocument.numPages; i++) {
                const page = await pdfDocument.getPage(i);
                const textContent = await page.getTextContent();
                const items = textContent.items;
                let pageText = '';
                let lastY = -1;
                for (const item of items) {
                    const y = item.transform[5];
                    if (lastY !== -1 && Math.abs(y - lastY) > 5) {
                        pageText += '\n';
                    }
                    pageText += item.str + ' ';
                    lastY = y;
                }
                fullText += pageText.trim() + '\n\n';
            }
            const metadata = await pdfDocument.getMetadata().catch(() => null);
            await pdfDocument.destroy();
            return {
                text: fullText,
                numPages: pdfDocument.numPages,
                metadata: metadata?.info || null,
                isPasswordProtected: true,
                passwordUsed: password,
                tables: this.extractTables(fullText),
                confidence: 85,
            };
        }
        catch (error) {
            this.logger.error(`Password attempt failed: ${error.message}`);
            throw error;
        }
    }
    extractTables(text) {
        const lines = text.split('\n');
        const tables = [];
        let currentTable = [];
        let inTable = false;
        for (const line of lines) {
            const hasMultipleSpaces = line.includes('  ') || line.includes('\t');
            const hasNumbers = /\d/.test(line);
            if (hasMultipleSpaces && hasNumbers && line.trim().length > 0) {
                inTable = true;
                currentTable.push(line);
            }
            else if (inTable && currentTable.length > 2) {
                tables.push({
                    rows: currentTable,
                    lineCount: currentTable.length,
                });
                currentTable = [];
                inTable = false;
            }
            else if (!hasMultipleSpaces) {
                inTable = false;
                currentTable = [];
            }
        }
        if (currentTable.length > 2) {
            tables.push({
                rows: currentTable,
                lineCount: currentTable.length,
            });
        }
        return tables;
    }
};
exports.PdfParserService = PdfParserService;
exports.PdfParserService = PdfParserService = PdfParserService_1 = __decorate([
    (0, common_1.Injectable)()
], PdfParserService);
//# sourceMappingURL=pdf-parser.service.js.map