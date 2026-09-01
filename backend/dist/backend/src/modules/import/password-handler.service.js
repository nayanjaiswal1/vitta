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
var PasswordHandlerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PasswordHandlerService = void 0;
const common_1 = require("@nestjs/common");
const password_generator_service_1 = require("./password-generator.service");
const fs = __importStar(require("fs"));
const pdf_mjs_1 = require("pdfjs-dist/legacy/build/pdf.mjs");
let PasswordHandlerService = PasswordHandlerService_1 = class PasswordHandlerService {
    constructor(passwordGeneratorService) {
        this.passwordGeneratorService = passwordGeneratorService;
        this.logger = new common_1.Logger(PasswordHandlerService_1.name);
    }
    async attemptUnlock(filePath, options) {
        const maxAttempts = options.maxAttempts || 20;
        const passwords = this.buildPasswordList(options, maxAttempts);
        this.logger.log(`Attempting to unlock PDF with ${passwords.length} password candidates (max: ${maxAttempts})`);
        const fileBuffer = await fs.promises.readFile(filePath);
        const uint8Array = new Uint8Array(fileBuffer.buffer, fileBuffer.byteOffset, fileBuffer.byteLength);
        let attemptsCount = 0;
        for (const passwordInfo of passwords) {
            attemptsCount++;
            try {
                this.logger.debug(`Password attempt ${attemptsCount}/${passwords.length}: ${passwordInfo.source}`);
                const loadingTask = (0, pdf_mjs_1.getDocument)({
                    data: uint8Array,
                    password: passwordInfo.password,
                });
                const pdfDocument = await loadingTask.promise;
                let fullText = '';
                const tables = [];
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
                    const pageTable = this.extractTableFromStructuredText(items);
                    if (pageTable.length > 0) {
                        tables.push({ page: i, rows: pageTable });
                    }
                }
                const metadata = await pdfDocument.getMetadata().catch(() => null);
                await pdfDocument.destroy();
                this.logger.log(`✅ PDF unlocked successfully with password from: ${passwordInfo.source} (attempt ${attemptsCount})`);
                return {
                    text: fullText,
                    tables: tables.length > 0 ? tables : this.extractTablesFromText(fullText),
                    numPages: pdfDocument.numPages,
                    passwordUsed: passwordInfo.password,
                    attemptsCount,
                    metadata: metadata?.info || null,
                };
            }
            catch (error) {
                this.logger.debug(`Error details - Type: ${error?.name}, Code: ${error?.code}, Message: ${error?.message}`);
                if (!this.isPasswordError(error)) {
                    this.logger.warn(`Non-password error encountered: ${error.message}. Stopping password attempts.`);
                    throw error;
                }
                this.logger.debug(`Password-related error, trying next password. Source: ${passwordInfo.source}`);
            }
        }
        this.logger.warn(`Failed to unlock PDF after ${attemptsCount} attempts`);
        throw new common_1.BadRequestException({
            error: 'INVALID_PASSWORD',
            message: options.userPassword
                ? 'The provided password is incorrect. Please verify and try again.'
                : `Failed to unlock PDF with ${attemptsCount} auto-generated password attempts. Please provide the correct password manually.`,
            attemptsCount,
            isPasswordProtected: true,
        });
    }
    buildPasswordList(options, maxAttempts) {
        const passwords = [];
        if (options.userPassword && options.userPassword.trim()) {
            passwords.push({
                password: options.userPassword,
                source: 'User-provided password',
            });
        }
        if (options.storedPassword && options.storedPassword.trim()) {
            passwords.push({
                password: options.storedPassword,
                source: 'Stored password from account',
            });
        }
        if (options.passwordHints && options.passwordHints.length > 0) {
            options.passwordHints
                .filter((hint) => hint && hint.trim())
                .forEach((hint, index) => {
                passwords.push({
                    password: hint,
                    source: `Password hint #${index + 1}`,
                });
            });
        }
        if (options.enableAutoGeneration && !options.userPassword && options.user) {
            const generatedPasswords = this.passwordGeneratorService.generateCommonPasswords(options.user, options.accountName, options.user.dateOfBirth);
            const remainingSlots = maxAttempts - passwords.length;
            const autoGenCount = Math.min(remainingSlots, generatedPasswords.length);
            generatedPasswords.slice(0, autoGenCount).forEach((candidate) => {
                passwords.push({
                    password: candidate.password,
                    source: candidate.source,
                });
            });
            this.logger.debug(`Added ${autoGenCount} auto-generated passwords (${generatedPasswords.length} total available)`);
        }
        const seen = new Set();
        const uniquePasswords = passwords.filter((p) => {
            if (seen.has(p.password))
                return false;
            seen.add(p.password);
            return true;
        });
        return uniquePasswords.slice(0, maxAttempts);
    }
    isPasswordError(error) {
        const errorMessage = error?.message?.toLowerCase() || '';
        const errorName = error?.name?.toLowerCase() || '';
        return (errorMessage.includes('password') ||
            errorMessage.includes('encrypted') ||
            errorMessage.includes('invalid password') ||
            errorMessage.includes('no password given') ||
            errorMessage.includes('incorrectpassword') ||
            errorMessage.includes('needpassword') ||
            errorMessage.includes('passwordprotected') ||
            errorName === 'passwordexception' ||
            error?.code === 1 ||
            error?.code === 2);
    }
    extractTableFromStructuredText(items) {
        const table = [];
        const rows = new Map();
        for (const item of items) {
            const x = Math.round(item.transform[4] / 10) * 10;
            const y = Math.round(item.transform[5] / 10) * 10;
            const text = item.str.trim();
            if (!text)
                continue;
            if (!rows.has(y)) {
                rows.set(y, new Map());
            }
            const row = rows.get(y);
            if (row.has(x)) {
                row.set(x, row.get(x) + ' ' + text);
            }
            else {
                row.set(x, text);
            }
        }
        const sortedRows = Array.from(rows.entries()).sort((a, b) => b[0] - a[0]);
        for (const [, rowMap] of sortedRows) {
            const sortedCols = Array.from(rowMap.entries()).sort((a, b) => a[0] - b[0]);
            const rowArray = sortedCols.map(([, text]) => text);
            if (rowArray.length >= 2) {
                table.push(rowArray);
            }
        }
        return table;
    }
    extractTablesFromText(text) {
        const lines = text.split('\n');
        const tables = [];
        let currentTable = [];
        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) {
                if (currentTable.length > 0) {
                    tables.push({ rows: currentTable });
                    currentTable = [];
                }
                continue;
            }
            const columns = trimmed.split(/\s{2,}/);
            if (columns.length > 1) {
                currentTable.push(columns);
            }
            else if (currentTable.length > 0) {
                tables.push({ rows: currentTable });
                currentTable = [];
            }
        }
        if (currentTable.length > 0) {
            tables.push({ rows: currentTable });
        }
        return tables;
    }
    isValidPassword(password) {
        return password && password.length > 0 && password.length <= 128;
    }
};
exports.PasswordHandlerService = PasswordHandlerService;
exports.PasswordHandlerService = PasswordHandlerService = PasswordHandlerService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [password_generator_service_1.PasswordGeneratorService])
], PasswordHandlerService);
//# sourceMappingURL=password-handler.service.js.map