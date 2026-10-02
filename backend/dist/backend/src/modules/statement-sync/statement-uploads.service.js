"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatementUploadsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const crypto_1 = require("crypto");
const fs_1 = require("fs");
const os_1 = require("os");
const path_1 = require("path");
const entities_1 = require("../../database/entities");
const encryption_util_1 = require("../../common/utils/encryption.util");
const ai_service_1 = require("../ai/ai.service");
const pdf_parser_service_1 = require("../import/pdf-parser.service");
const password_handler_service_1 = require("../import/password-handler.service");
const statement_sync_service_1 = require("./statement-sync.service");
const statement_format_1 = require("./statement-format");
const SHEET_EXTENSIONS = ['json', 'csv', 'xlsx', 'xls'];
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const MAX_DOCUMENT_CHARS = 200_000;
const HISTORY_LIMIT = 100;
const isPasswordError = (error) => ['PASSWORD_REQUIRED', 'INVALID_PASSWORD'].includes(error?.response?.error);
let StatementUploadsService = class StatementUploadsService {
    constructor(uploadRepository, accountRepository, userRepository, statementSyncService, aiService, pdfParser, passwordHandler) {
        this.uploadRepository = uploadRepository;
        this.accountRepository = accountRepository;
        this.userRepository = userRepository;
        this.statementSyncService = statementSyncService;
        this.aiService = aiService;
        this.pdfParser = pdfParser;
        this.passwordHandler = passwordHandler;
    }
    list(userId) {
        return this.uploadRepository.find({
            where: { userId },
            order: { createdAt: 'DESC' },
            take: HISTORY_LIMIT,
        });
    }
    async remove(userId, id) {
        const { affected } = await this.uploadRepository.delete({ id, userId });
        if (!affected)
            throw new common_1.NotFoundException('Upload not found');
    }
    async extract(userId, file, passwords, reread) {
        const fileHash = (0, crypto_1.createHash)('sha256').update(file.buffer).digest('hex');
        const existing = await this.uploadRepository.findOne({ where: { userId, fileHash } });
        if (existing?.status === 'done' && !reread)
            return { ...existing, cached: true };
        const upload = existing ?? this.uploadRepository.create({ userId, fileHash });
        Object.assign(upload, {
            fileName: file.originalname.slice(0, 255),
            mimeType: file.mimetype.slice(0, 120),
            sizeBytes: file.size,
        });
        try {
            upload.statements = (await this.read(userId, file, passwords));
            upload.status = 'done';
            upload.error = null;
        }
        catch (error) {
            upload.status = isPasswordError(error) ? 'needs_password' : 'failed';
            upload.error = isPasswordError(error)
                ? passwords.length
                    ? 'None of the passwords opened this PDF. Enter its password.'
                    : 'This PDF is password-protected. Enter its password.'
                : errorMessage(error);
            upload.statements = [];
        }
        return { ...(await this.uploadRepository.save(upload)), cached: false };
    }
    async read(userId, file, passwords) {
        const ext = file.originalname.toLowerCase().split('.').pop() ?? '';
        if (SHEET_EXTENSIONS.includes(ext))
            return (0, statement_format_1.parseStatementFile)(file.buffer, file.originalname);
        const { prompt } = await this.statementSyncService.getKit(userId);
        let reply;
        if (ext === 'pdf' || file.mimetype === 'application/pdf') {
            const text = (await this.pdfText(userId, file.buffer, passwords)).trim();
            if (text.length < 20) {
                throw new common_1.BadRequestException('This PDF has no readable text (it is a scan). Upload a photo or screenshot of it instead.');
            }
            reply = await this.aiService.readDocument(userId, prompt, {
                text: text.slice(0, MAX_DOCUMENT_CHARS),
            });
        }
        else if (IMAGE_TYPES.includes(file.mimetype)) {
            reply = await this.aiService.readDocument(userId, prompt, {
                imageDataUrl: `data:${file.mimetype};base64,${file.buffer.toString('base64')}`,
            });
        }
        else {
            throw new common_1.BadRequestException('Upload a PDF, an image, or a JSON/Excel/CSV file');
        }
        return (0, statement_format_1.parseStatementFile)(Buffer.from(reply), 'ai-reply.json');
    }
    async pdfText(userId, buffer, passwords) {
        const path = (0, path_1.join)((0, os_1.tmpdir)(), `fms-upload-${(0, crypto_1.randomUUID)()}.pdf`);
        await fs_1.promises.writeFile(path, buffer);
        try {
            try {
                return (await this.pdfParser.parsePdf(path)).text;
            }
            catch (error) {
                if (!isPasswordError(error))
                    throw error;
            }
            const [user, accounts] = await Promise.all([
                this.userRepository.findOne({ where: { id: userId } }),
                this.accountRepository.find({
                    where: { userId, statementPassword: (0, typeorm_2.Not)((0, typeorm_2.IsNull)()) },
                    select: ['id', 'statementPassword'],
                }),
            ]);
            const saved = accounts.flatMap((a) => {
                try {
                    return [(0, encryption_util_1.decrypt)(a.statementPassword)];
                }
                catch {
                    return [];
                }
            });
            const { text } = await this.passwordHandler.attemptUnlock(path, {
                passwordHints: [...new Set([...passwords, ...saved])],
                user: user ?? undefined,
                enableAutoGeneration: true,
                maxAttempts: passwords.length + saved.length + 20,
            });
            return text;
        }
        finally {
            await fs_1.promises.unlink(path).catch(() => undefined);
        }
    }
};
exports.StatementUploadsService = StatementUploadsService;
exports.StatementUploadsService = StatementUploadsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.DocumentUpload)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        statement_sync_service_1.StatementSyncService,
        ai_service_1.AiService,
        pdf_parser_service_1.PdfParserService,
        password_handler_service_1.PasswordHandlerService])
], StatementUploadsService);
function errorMessage(error) {
    if (error instanceof statement_format_1.StatementFormatError)
        return `The AI's reply was unusable: ${error.message}`;
    const response = error?.response;
    const message = response?.message ?? error?.message;
    return typeof message === 'string' ? message : 'Could not read this file';
}
