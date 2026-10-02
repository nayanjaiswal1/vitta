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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var DocumentProcessingService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DocumentProcessingService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const document_processing_response_entity_1 = require("../../database/entities/document-processing-response.entity");
const document_processing_review_entity_1 = require("../../database/entities/document-processing-review.entity");
const enums_1 = require("../../database/entities/enums");
const entities_2 = require("../../database/entities");
const ai_service_1 = require("../ai/ai.service");
const gemini_service_1 = require("../ai/gemini.service");
const ocr_space_service_1 = require("../ai/ocr-space.service");
const bank_statement_parser_service_1 = require("../import/bank-statement-parser.service");
const statement_metadata_extractor_service_1 = require("../import/statement-metadata-extractor.service");
const account_matching_service_1 = require("../accounts/account-matching.service");
const bank_statement_training_data_entity_1 = require("../../database/entities/bank-statement-training-data.entity");
const account_entity_1 = require("../../database/entities/account.entity");
const transaction_document_ingestion_service_1 = require("../transactions/transaction-document-ingestion.service");
const transactions_service_1 = require("../transactions/transactions.service");
const process_statement_with_password_dto_1 = require("./dto/process-statement-with-password.dto");
const encryption_util_1 = require("../../common/utils/encryption.util");
const balance_effects_1 = require("../transactions/balance-effects");
const statement_format_1 = require("../statement-sync/statement-format");
const storage_service_1 = require("../../common/storage/storage.service");
const crypto_1 = require("crypto");
const fs = __importStar(require("fs"));
const os = __importStar(require("os"));
const path = __importStar(require("path"));
const REVIEW_CONFIDENCE_THRESHOLD = 75;
function closingBalanceAnchor(parsed, accountType) {
    const lines = (parsed.transactions ?? [])
        .map((t) => ({ date: (0, statement_format_1.parseDate)(t.date), balance: t.balance }))
        .filter((t) => !!t.date);
    const latest = (list) => list.reduce((a, t) => (!a || t.date >= a.date ? t : a), undefined);
    let anchor = null;
    const closing = Number(parsed.closingBalance);
    if (parsed.closingBalance != null && Number.isFinite(closing)) {
        const date = (0, statement_format_1.parseDate)(parsed.statementPeriod?.to) ?? latest(lines)?.date;
        if (date)
            anchor = { date, amount: closing };
    }
    else {
        const last = latest(lines.filter((t) => Number.isFinite(Number(t.balance)) && t.balance != null));
        if (last)
            anchor = { date: last.date, amount: Number(last.balance) };
    }
    if (!anchor)
        return null;
    const owed = accountType === enums_1.AccountType.CARD || accountType === enums_1.AccountType.LOAN;
    return owed ? { ...anchor, amount: -Math.abs(anchor.amount) } : anchor;
}
const ESSENTIAL_DOCUMENT_FIELDS = ['merchantName', 'amount', 'date'];
let DocumentProcessingService = DocumentProcessingService_1 = class DocumentProcessingService {
    constructor(requestRepository, reviewRepository, responseRepository, userRepository, trainingDataRepository, accountRepository, dataSource, aiService, geminiService, ocrSpaceService, bankStatementParser, statementMetadataExtractor, accountMatchingService, transactionDocumentIngestionService, transactionsService, storageService) {
        this.requestRepository = requestRepository;
        this.reviewRepository = reviewRepository;
        this.responseRepository = responseRepository;
        this.userRepository = userRepository;
        this.trainingDataRepository = trainingDataRepository;
        this.accountRepository = accountRepository;
        this.dataSource = dataSource;
        this.aiService = aiService;
        this.geminiService = geminiService;
        this.ocrSpaceService = ocrSpaceService;
        this.bankStatementParser = bankStatementParser;
        this.statementMetadataExtractor = statementMetadataExtractor;
        this.accountMatchingService = accountMatchingService;
        this.transactionDocumentIngestionService = transactionDocumentIngestionService;
        this.transactionsService = transactionsService;
        this.storageService = storageService;
        this.logger = new common_1.Logger(DocumentProcessingService_1.name);
    }
    async processDocument(dto) {
        const { userId, file, provider: requestedProvider, allowDuplicate, accountId } = dto;
        const user = await this.userRepository.findOne({ where: { id: userId } });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        const fileHash = await this.computeFileHash(file);
        await this.ensureUniqueDocument(userId, fileHash, allowDuplicate);
        const provider = await this.determineProvider(user, requestedProvider);
        const storedFile = await this.storageService.storeUploadedFile(file, { folder: 'documents' });
        const request = this.requestRepository.create({
            userId,
            fileName: `${Date.now()}-${path.basename(file.originalname)}`,
            originalFileName: file.originalname,
            filePath: storedFile.storageKey,
            fileSizeBytes: String(file.size),
            mimeType: file.mimetype,
            provider,
            status: entities_1.DocumentProcessingStatus.PENDING,
            subscriptionTier: user.subscriptionTier || 'FREE',
            accountId: accountId || null,
            providerHistory: [provider],
            fileHash,
            requestPayload: {
                provider: requestedProvider || provider,
                allowDuplicate: !!allowDuplicate,
                accountId: accountId || null,
            },
        });
        await this.requestRepository.save(request);
        try {
            request.status = entities_1.DocumentProcessingStatus.PROCESSING;
            await this.requestRepository.save(request);
            const result = await this.processWithProvider(provider, file);
            const response = this.responseRepository.create({
                requestId: request.id,
                provider,
                responsePayload: result.responsePayload || {},
                extractedData: result.extractedData,
                confidence: result.confidence,
                processingTimeMs: result.processingTimeMs,
                tokensUsed: result.tokensUsed,
                cost: result.cost,
            });
            response.documentSummary = this.buildDocumentSummary(response.extractedData, response.provider, response.confidence);
            response.fieldProvenance = this.buildFieldProvenance(response.extractedData, response.provider, response.confidence);
            response.reviewRequired = false;
            await this.responseRepository.save(response);
            await this.queueReviewIfNeeded(request, response);
            request.status = entities_1.DocumentProcessingStatus.COMPLETED;
            await this.requestRepository.save(request);
            return { request, response };
        }
        catch (error) {
            this.logger.error(`Document processing failed for request ${request.id}`, error);
            request.status = entities_1.DocumentProcessingStatus.FAILED;
            request.errorMessage = error.message;
            await this.requestRepository.save(request);
            throw error;
        }
    }
    async reprocessDocument(dto) {
        const { userId, originalRequestId, newProvider: requestedProvider, processingMethod, aiProvider, } = dto;
        const newProvider = aiProvider || requestedProvider;
        const originalRequest = await this.requestRepository.findOne({
            where: { id: originalRequestId },
            relations: ['responses'],
        });
        if (!originalRequest) {
            throw new common_1.NotFoundException('Original request not found');
        }
        if (originalRequest.userId !== userId) {
            throw new common_1.ForbiddenException('You do not have access to this request');
        }
        let fileBuffer;
        try {
            fileBuffer = await this.storageService.readFile(originalRequest.filePath);
        }
        catch (error) {
            this.logger.warn(`Reprocess failed to read stored file for request ${originalRequest.id}: ${error.message}`);
            throw new common_1.BadRequestException('Original file no longer exists');
        }
        const user = await this.userRepository.findOne({ where: { id: userId } });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        if (newProvider) {
            await this.validateProviderPermissions(user, newProvider);
        }
        const tempFileName = `reprocess-${(0, crypto_1.randomUUID)()}-${originalRequest.originalFileName}`;
        const tempFilePath = path.join(os.tmpdir(), tempFileName);
        await fs.promises.writeFile(tempFilePath, fileBuffer);
        const file = {
            fieldname: 'file',
            originalname: originalRequest.originalFileName,
            encoding: '7bit',
            mimetype: originalRequest.mimeType,
            size: originalRequest.fileSize,
            buffer: fileBuffer,
            path: tempFilePath,
            destination: os.tmpdir(),
            filename: tempFileName,
            stream: null,
        };
        try {
            if (originalRequest.accountId) {
                const effectiveMethod = processingMethod ||
                    (newProvider ? this.mapProviderToStatementMethod(newProvider) : undefined) ||
                    process_statement_with_password_dto_1.StatementProcessingMethod.AI;
                const effectiveAiProvider = newProvider === entities_1.DocumentProcessingProvider.OPENAI ||
                    newProvider === entities_1.DocumentProcessingProvider.GEMINI
                    ? newProvider
                    : undefined;
                const statementRequest = this.requestRepository.create({
                    userId,
                    accountId: originalRequest.accountId,
                    fileName: originalRequest.fileName,
                    originalFileName: originalRequest.originalFileName,
                    filePath: originalRequest.filePath,
                    fileSizeBytes: originalRequest.fileSizeBytes,
                    mimeType: originalRequest.mimeType,
                    fileHash: originalRequest.fileHash,
                    provider: this.resolveStatementProvider(effectiveMethod, effectiveAiProvider),
                    status: entities_1.DocumentProcessingStatus.PENDING,
                    subscriptionTier: user.subscriptionTier || 'FREE',
                    originalRequestId: originalRequest.id,
                    retryCount: (originalRequest.retryCount || 0) + 1,
                    providerHistory: [
                        ...(originalRequest.providerHistory || []),
                        this.resolveStatementProvider(effectiveMethod, effectiveAiProvider),
                    ],
                    requestPayload: {
                        ...(originalRequest.requestPayload || {}),
                        reprocessProvider: newProvider || null,
                        processingMethod: effectiveMethod,
                        aiProvider: effectiveAiProvider || null,
                    },
                });
                await this.requestRepository.save(statementRequest);
                const statementDto = {
                    accountId: originalRequest.accountId,
                    rememberPassword: Boolean(originalRequest.requestPayload?.rememberPassword),
                    autoGeneratePasswords: originalRequest.requestPayload?.autoGeneratePasswords !== false,
                    storeTrainingData: originalRequest.requestPayload?.storeTrainingData !== false,
                    overrideWrongAccount: Boolean(originalRequest.requestPayload?.overrideWrongAccount),
                    processingMethod: effectiveMethod,
                    aiProvider: effectiveAiProvider,
                };
                const statementResult = await this.processStatementWithPassword(userId, file, statementDto, {
                    requestId: statementRequest.id,
                    allowDuplicate: true,
                });
                return {
                    original: await this.getLatestResponseForRequest(originalRequestId),
                    new: statementResult.response,
                };
            }
            if (!newProvider) {
                throw new common_1.BadRequestException('Provider is required for non-statement reprocessing');
            }
            if (originalRequest.providerHistory?.includes(newProvider)) {
                throw new common_1.BadRequestException(`Document already processed with ${newProvider}`);
            }
            const newRequest = this.requestRepository.create({
                userId,
                fileName: originalRequest.fileName,
                originalFileName: originalRequest.originalFileName,
                filePath: originalRequest.filePath,
                fileSizeBytes: originalRequest.fileSizeBytes,
                mimeType: originalRequest.mimeType,
                provider: newProvider,
                status: entities_1.DocumentProcessingStatus.PENDING,
                subscriptionTier: user.subscriptionTier || 'FREE',
                originalRequestId: originalRequest.id,
                retryCount: (originalRequest.retryCount || 0) + 1,
                providerHistory: [...(originalRequest.providerHistory || []), newProvider],
            });
            await this.requestRepository.save(newRequest);
            newRequest.status = entities_1.DocumentProcessingStatus.PROCESSING;
            await this.requestRepository.save(newRequest);
            const result = (await this.processWithProvider(newProvider, file));
            const newResponse = this.responseRepository.create({
                requestId: newRequest.id,
                provider: newProvider,
                responsePayload: result.responsePayload || {},
                extractedData: result.extractedData,
                confidence: result.confidence,
                processingTimeMs: result.processingTimeMs,
                tokensUsed: result.tokensUsed,
                cost: result.cost,
            });
            await this.responseRepository.save(newResponse);
            newRequest.status = entities_1.DocumentProcessingStatus.COMPLETED;
            await this.requestRepository.save(newRequest);
            return {
                original: await this.getLatestResponseForRequest(originalRequestId),
                new: newResponse,
            };
        }
        catch (error) {
            this.logger.error(`Reprocessing failed for request ${originalRequestId}`, error);
            throw error;
        }
        finally {
            await fs.promises.unlink(tempFilePath).catch(() => undefined);
        }
    }
    async saveEditedData(dto) {
        const { userId, responseId, editedData } = dto;
        const response = await this.responseRepository.findOne({
            where: { id: responseId },
            relations: ['request'],
        });
        if (!response) {
            throw new common_1.NotFoundException('Response not found');
        }
        if (response.request.userId !== userId) {
            throw new common_1.ForbiddenException('You do not have access to this response');
        }
        const editedFields = this.calculateEditedFields(response.extractedData, editedData);
        response.userEditedData = editedData;
        response.wasEdited = true;
        response.editedFields = editedFields;
        response.editedAt = new Date();
        response.editedByUserId = userId;
        await this.responseRepository.save(response);
        await this.syncTrainingDataCorrection(response.requestId, editedData, editedFields);
        return response;
    }
    async getProcessingHistory(userId, requestId) {
        const request = await this.requestRepository.findOne({
            where: { id: requestId },
            relations: ['originalRequest', 'retryAttempts', 'responses'],
        });
        if (!request) {
            throw new common_1.NotFoundException('Request not found');
        }
        if (request.userId !== userId) {
            throw new common_1.ForbiddenException('You do not have access to this request');
        }
        const rootRequest = request.originalRequest || request;
        const allAttempts = await this.requestRepository.find({
            where: [{ id: rootRequest.id }, { originalRequestId: rootRequest.id }],
            relations: ['responses'],
            order: { createdAt: 'ASC' },
        });
        const attempts = allAttempts.map((req) => ({
            request: req,
            response: req.responses?.[0] || null,
        }));
        return {
            original: rootRequest,
            attempts,
        };
    }
    async mergeProviderResults(userId, responseIds) {
        const responses = await this.responseRepository.find({
            where: responseIds.map((id) => ({ id })),
            relations: ['request'],
        });
        if (responses.length !== responseIds.length) {
            throw new common_1.NotFoundException('Some responses not found');
        }
        for (const response of responses) {
            if (response.request.userId !== userId) {
                throw new common_1.ForbiddenException('You do not have access to all responses');
            }
        }
        const merged = {};
        const sources = {};
        let totalConfidence = 0;
        const fields = [
            'merchantName',
            'amount',
            'currency',
            'date',
            'category',
            'items',
            'total',
            'tax',
            'tip',
            'paymentMethod',
        ];
        for (const field of fields) {
            let bestValue = null;
            let bestConfidence = 0;
            let bestProvider = '';
            for (const response of responses) {
                const data = response.userEditedData || response.extractedData;
                const value = data[field];
                if (value !== null && value !== undefined) {
                    const confidence = response.confidence || 0;
                    if (confidence > bestConfidence) {
                        bestValue = value;
                        bestConfidence = confidence;
                        bestProvider = response.provider;
                    }
                }
            }
            if (bestValue !== null) {
                merged[field] = bestValue;
                sources[field] = bestProvider;
                totalConfidence += bestConfidence;
            }
        }
        const averageConfidence = totalConfidence / fields.length;
        return {
            merged,
            sources,
            confidence: averageConfidence,
        };
    }
    async processWithProvider(provider, file) {
        const fileBuffer = file.buffer || fs.readFileSync(file.path);
        switch (provider) {
            case entities_1.DocumentProcessingProvider.OPENAI:
                return this.processWithOpenAI(file.path, fileBuffer, file.mimetype);
            case entities_1.DocumentProcessingProvider.GEMINI:
                const geminiResult = await this.geminiService.processDocument(file.path, fileBuffer, file.mimetype);
                return {
                    extractedData: geminiResult.extractedData,
                    confidence: geminiResult.confidence,
                    processingTimeMs: geminiResult.processingTimeMs,
                    tokensUsed: geminiResult.tokensUsed,
                    cost: geminiResult.cost,
                };
            case entities_1.DocumentProcessingProvider.OCR_SPACE:
                const ocrResult = await this.ocrSpaceService.processDocument(file.path, fileBuffer, file.mimetype);
                return {
                    extractedData: ocrResult.extractedData,
                    confidence: ocrResult.confidence,
                    processingTimeMs: ocrResult.processingTimeMs,
                    tokensUsed: ocrResult.tokensUsed,
                    cost: ocrResult.cost,
                };
            default:
                throw new common_1.BadRequestException(`Unsupported provider: ${provider}`);
        }
    }
    async processWithOpenAI(_filePath, fileBuffer, mimeType) {
        const startTime = Date.now();
        try {
            const result = await this.aiService.extractTransactionData(fileBuffer, mimeType);
            const processingTimeMs = Date.now() - startTime;
            return {
                extractedData: result,
                confidence: 0.85,
                processingTimeMs,
                tokensUsed: 0,
                cost: 0,
            };
        }
        catch (error) {
            this.logger.error('OpenAI processing failed', error);
            throw new common_1.BadRequestException(`OpenAI processing failed: ${error.message}`);
        }
    }
    async determineProvider(user, requestedProvider) {
        const tier = user.subscriptionTier || enums_1.SubscriptionTier.FREE;
        if (requestedProvider) {
            await this.validateProviderPermissions(user, requestedProvider);
            return requestedProvider;
        }
        switch (tier) {
            case enums_1.SubscriptionTier.ENTERPRISE:
            case enums_1.SubscriptionTier.PREMIUM:
                return entities_1.DocumentProcessingProvider.OPENAI;
            case enums_1.SubscriptionTier.BASIC:
                return this.geminiService.isConfigured()
                    ? entities_1.DocumentProcessingProvider.GEMINI
                    : entities_1.DocumentProcessingProvider.OCR_SPACE;
            case enums_1.SubscriptionTier.FREE:
            default:
                return entities_1.DocumentProcessingProvider.OCR_SPACE;
        }
    }
    async validateProviderPermissions(user, provider) {
        const tier = (user.subscriptionTier || enums_1.SubscriptionTier.FREE).toLowerCase();
        const permissions = {
            [enums_1.SubscriptionTier.FREE]: [entities_1.DocumentProcessingProvider.OCR_SPACE],
            [enums_1.SubscriptionTier.BASIC]: [
                entities_1.DocumentProcessingProvider.OCR_SPACE,
                entities_1.DocumentProcessingProvider.GEMINI,
            ],
            [enums_1.SubscriptionTier.PREMIUM]: [
                entities_1.DocumentProcessingProvider.OCR_SPACE,
                entities_1.DocumentProcessingProvider.GEMINI,
                entities_1.DocumentProcessingProvider.OPENAI,
            ],
            [enums_1.SubscriptionTier.ENTERPRISE]: [
                entities_1.DocumentProcessingProvider.OCR_SPACE,
                entities_1.DocumentProcessingProvider.GEMINI,
                entities_1.DocumentProcessingProvider.OPENAI,
            ],
        };
        const allowedProviders = permissions[tier] || permissions[enums_1.SubscriptionTier.FREE];
        if (!allowedProviders.includes(provider)) {
            this.logger.warn(`Provider ${provider} not allowed for user ${user.id} with tier ${tier}`);
            throw new common_1.ForbiddenException(`Provider ${provider} is not available for ${tier} tier. Upgrade your subscription to access this provider.`);
        }
    }
    calculateEditedFields(original, edited) {
        const editedFields = [];
        for (const key in edited) {
            if (edited[key] !== original[key]) {
                if (JSON.stringify(edited[key]) !== JSON.stringify(original[key])) {
                    editedFields.push(key);
                }
            }
        }
        return editedFields;
    }
    async getUserHistory(userId, limit = 50, offset = 0, accountId) {
        const where = { userId };
        if (accountId) {
            where.accountId = accountId;
        }
        const requests = await this.requestRepository.find({
            where: where,
            relations: ['responses'],
            select: {
                id: true,
                fileName: true,
                originalFileName: true,
                fileSizeBytes: true,
                provider: true,
                status: true,
                errorMessage: true,
                createdAt: true,
                responses: {
                    id: true,
                    provider: true,
                    extractedData: true,
                    responsePayload: true,
                    confidence: true,
                    processingTimeMs: true,
                    reviewRequired: true,
                    errorMessage: true,
                },
            },
            order: { createdAt: 'DESC' },
            take: limit,
            skip: offset,
        });
        for (const request of requests) {
            for (const response of request.responses || []) {
                if (response.extractedData) {
                    const summary = { ...response.extractedData };
                    delete summary.transactions;
                    delete summary.importedTransactionIds;
                    response.extractedData = summary;
                }
            }
        }
        return requests.map((request) => this.sortResponsesNewestFirst(request));
    }
    async getRequest(userId, requestId) {
        const request = await this.requestRepository.findOne({
            where: { id: requestId },
            relations: ['responses'],
        });
        if (!request) {
            throw new common_1.NotFoundException('Request not found');
        }
        if (request.userId !== userId) {
            throw new common_1.ForbiddenException('You do not have access to this request');
        }
        return this.sortResponsesNewestFirst(request);
    }
    async processStatementWithPassword(userId, file, dto, options = {}) {
        const user = await this.userRepository.findOne({ where: { id: userId } });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        const targetAccount = await this.accountRepository.findOne({
            where: { id: dto.accountId, userId },
        });
        if (!targetAccount) {
            throw new common_1.NotFoundException('Account not found');
        }
        const fileHash = await this.computeFileHash(file);
        await this.ensureUniqueDocument(userId, fileHash, options.allowDuplicate || !!options.requestId);
        if (options.requestId) {
            await this.requestRepository.update({ id: options.requestId, userId }, {
                status: entities_1.DocumentProcessingStatus.PROCESSING,
                errorMessage: null,
            });
        }
        let account = null;
        let storedPassword;
        if (dto.accountId) {
            account = await this.accountRepository.findOne({
                where: { id: dto.accountId, userId },
            });
            if (account?.statementPassword) {
                storedPassword = (0, encryption_util_1.decrypt)(account.statementPassword);
            }
        }
        const passwords = [];
        if (dto.password) {
            passwords.push(dto.password);
        }
        else {
            if (storedPassword)
                passwords.push(storedPassword);
            if (dto.passwordHints)
                passwords.push(...dto.passwordHints);
        }
        try {
            const parseResult = await this.bankStatementParser.parseStatement({
                userId,
                user,
                filePath: file.path,
                passwords: passwords.length > 0 ? passwords : undefined,
                accountName: account?.name,
                processingMethod: dto.processingMethod || process_statement_with_password_dto_1.StatementProcessingMethod.AI,
                aiProvider: dto.aiProvider === entities_1.DocumentProcessingProvider.OPENAI ||
                    dto.aiProvider === entities_1.DocumentProcessingProvider.GEMINI
                    ? dto.aiProvider
                    : undefined,
                storeTrainingData: dto.storeTrainingData !== false,
                useAutoGeneration: !dto.password,
            });
            const metadata = this.statementMetadataExtractor.extractMetadata(parseResult.pdfData.text, parseResult.pdfData.metadata);
            this.logger.log(`Extracted ${Object.keys(metadata).filter((k) => metadata[k]).length} metadata fields from statement`);
            let validationWarnings = [];
            if (dto.accountId) {
                const accountValidation = await this.accountMatchingService.matchAccountFromStatement(userId, dto.accountId, {
                    accountNumberLast4: parseResult.accountNumberLast4,
                    bankName: parseResult.bankName,
                    accountHolderName: metadata.accountHolderName,
                    ifscCode: metadata.ifscCode,
                    branchName: metadata.branchName,
                });
                validationWarnings = accountValidation.warnings;
                if (!dto.overrideWrongAccount &&
                    !accountValidation.isCorrectAccount &&
                    accountValidation.confidence > 80) {
                    this.logger.warn(`Account mismatch detected: ${accountValidation.warnings[0].message}`);
                    throw new common_1.BadRequestException({
                        error: 'WRONG_ACCOUNT',
                        message: accountValidation.warnings[0].message,
                        suggestedAccountId: accountValidation.suggestedAccount?.id,
                        suggestedAccountName: accountValidation.suggestedAccount?.name,
                        confidence: accountValidation.confidence,
                        allowOverride: true,
                    });
                }
                if (validationWarnings.length > 0) {
                    this.logger.warn(`Statement validation warnings: ${validationWarnings.length}`);
                }
            }
            if (dto.rememberPassword && parseResult.pdfData.passwordUsed && account) {
                account.statementPassword = (0, encryption_util_1.encrypt)(parseResult.pdfData.passwordUsed);
                await this.accountRepository.save(account);
                this.logger.log(`Saved statement password for account ${account.id}`);
            }
            if (account) {
                await this.accountMatchingService.updateAccountMetadata(account.id, {
                    accountNumberLast4: parseResult.accountNumberLast4,
                    bankName: parseResult.bankName,
                    metadata: {
                        accountHolderName: metadata.accountHolderName,
                        branchName: metadata.branchName,
                        branchCode: metadata.branchCode,
                        ifscCode: metadata.ifscCode,
                        swiftCode: metadata.swiftCode,
                        sortCode: metadata.sortCode,
                        routingNumber: metadata.routingNumber,
                        iban: metadata.iban,
                        accountType: metadata.accountType,
                        lastKnownBalance: parseResult.closingBalance,
                        lastBalanceDate: parseResult.statementPeriod?.to
                            ? new Date(parseResult.statementPeriod.to)
                            : new Date(),
                        customerIdFromStatement: metadata.customerIdNumber,
                    },
                });
                this.logger.log(`Updated metadata for account ${account.id}`);
            }
            const statementProvider = parseResult.aiProvider === 'openai'
                ? entities_1.DocumentProcessingProvider.OPENAI
                : parseResult.method === 'ai' || parseResult.method === 'hybrid'
                    ? entities_1.DocumentProcessingProvider.GEMINI
                    : entities_1.DocumentProcessingProvider.OCR_SPACE;
            const persisted = await this.dataSource.transaction(async (manager) => {
                const requestRepository = manager.getRepository(entities_1.DocumentProcessingRequest);
                const request = options.requestId
                    ? await requestRepository.findOne({
                        where: { id: options.requestId, userId },
                    })
                    : null;
                const persistedRequest = request ||
                    requestRepository.create({
                        userId,
                        accountId: dto.accountId,
                        fileName: `${Date.now()}-${path.basename(file.originalname)}`,
                        originalFileName: file.originalname,
                        filePath: file.path,
                        fileSizeBytes: String(file.size),
                        mimeType: file.mimetype,
                        provider: statementProvider,
                        status: entities_1.DocumentProcessingStatus.PENDING,
                        subscriptionTier: user.subscriptionTier || enums_1.SubscriptionTier.FREE,
                        providerHistory: [statementProvider],
                        fileHash,
                        requestPayload: {},
                    });
                persistedRequest.accountId = dto.accountId;
                persistedRequest.provider = statementProvider;
                persistedRequest.status = entities_1.DocumentProcessingStatus.COMPLETED;
                persistedRequest.subscriptionTier =
                    user.subscriptionTier || enums_1.SubscriptionTier.FREE;
                persistedRequest.fileHash = fileHash;
                persistedRequest.requestPayload = {
                    ...(persistedRequest.requestPayload || {}),
                    processingMethod: dto.processingMethod || process_statement_with_password_dto_1.StatementProcessingMethod.AI,
                    aiProvider: dto.aiProvider || null,
                    rememberPassword: !!dto.rememberPassword,
                    autoGeneratePasswords: dto.autoGeneratePasswords !== false,
                    storeTrainingData: dto.storeTrainingData !== false,
                    overrideWrongAccount: !!dto.overrideWrongAccount,
                };
                persistedRequest.providerHistory = Array.from(new Set([...(persistedRequest.providerHistory || []), statementProvider]));
                await requestRepository.save(persistedRequest);
                const response = manager.getRepository(document_processing_response_entity_1.DocumentProcessingResponse).create({
                    requestId: persistedRequest.id,
                    provider: statementProvider,
                    responsePayload: {
                        validationIssues: parseResult.validationIssues || [],
                        comparisonData: parseResult.comparisonData || null,
                    },
                    extractedData: {
                        transactions: parseResult.transactions,
                        accountNumberLast4: parseResult.accountNumberLast4,
                        bankName: parseResult.bankName,
                        openingBalance: parseResult.openingBalance,
                        closingBalance: parseResult.closingBalance,
                        statementPeriod: parseResult.statementPeriod,
                        metadata: metadata,
                    },
                    confidence: (parseResult.confidence || 0) / 100,
                    processingTimeMs: parseResult.processingTimeMs,
                    tokensUsed: parseResult.tokensUsed,
                    cost: parseResult.cost,
                    reviewRequired: false,
                });
                await manager.getRepository(document_processing_response_entity_1.DocumentProcessingResponse).save(response);
                const importedTransactions = await this.transactionDocumentIngestionService.importStatementTransactionsInManager(manager, {
                    userId,
                    accountId: dto.accountId,
                    request: persistedRequest,
                    response,
                    parsedTransactions: parseResult.transactions || [],
                });
                const anchor = closingBalanceAnchor(parseResult, account?.type);
                const balanceSet = anchor &&
                    (await (0, balance_effects_1.setBalanceAsOf)(manager, userId, dto.accountId, anchor.date, anchor.amount));
                response.extractedData = {
                    ...response.extractedData,
                    importedTransactionIds: importedTransactions.map((transaction) => transaction.id),
                    importedTransactionCount: importedTransactions.length,
                    ...(anchor && { balanceAnchor: { ...anchor, changed: !!balanceSet } }),
                };
                response.errorMessage = this.getStatementProcessingMessage(parseResult.validationIssues, importedTransactions.length, parseResult.transactions.length);
                response.documentSummary = this.buildDocumentSummary(response.extractedData, response.provider, response.confidence);
                response.fieldProvenance = this.buildFieldProvenance(response.extractedData, response.provider, response.confidence);
                await manager.getRepository(document_processing_response_entity_1.DocumentProcessingResponse).save(response);
                return { request: persistedRequest, response, importedTransactions };
            });
            const { request, response, importedTransactions } = persisted;
            if (dto.storeTrainingData !== false) {
                try {
                    await this.storeTrainingDataWithMetadata(userId, parseResult, metadata, request.id);
                }
                catch (error) {
                    this.logger.error(`Failed to store training data: ${error.message}`);
                }
            }
            this.logger.log(`Statement processing completed: ${parseResult.transactions.length} parsed, ` +
                `${importedTransactions.length} imported, ` +
                `${parseResult.method} method, ${parseResult.confidence}% confidence`);
            await this.queueReviewIfNeeded(request, response);
            return {
                request,
                response,
                parseResult,
                validationWarnings: validationWarnings.length > 0 ? validationWarnings : undefined,
            };
        }
        catch (error) {
            if (error.response?.error === 'PASSWORD_REQUIRED') {
                throw new common_1.BadRequestException({
                    error: 'PASSWORD_REQUIRED',
                    message: 'PDF is password-protected. Please provide a password.',
                    isPasswordProtected: true,
                });
            }
            if (error.response?.error === 'INVALID_PASSWORD') {
                throw new common_1.BadRequestException({
                    error: 'INVALID_PASSWORD',
                    message: 'Failed to unlock PDF. All password attempts failed.',
                    attemptsCount: error.response.attemptsCount,
                });
            }
            if (error instanceof common_1.BadRequestException &&
                error.getResponse()['error'] === 'WRONG_ACCOUNT') {
                if (options.requestId) {
                    await this.requestRepository.update({ id: options.requestId, userId }, {
                        status: entities_1.DocumentProcessingStatus.FAILED,
                        errorMessage: error.message,
                    });
                }
                throw error;
            }
            if (options.requestId) {
                await this.requestRepository.update({ id: options.requestId, userId }, {
                    status: entities_1.DocumentProcessingStatus.FAILED,
                    errorMessage: error.message,
                });
            }
            this.logger.error(`Statement processing failed: ${error.message}`, error.stack);
            throw error;
        }
    }
    async storeTrainingDataWithMetadata(userId, parseResult, metadata, documentRequestId) {
        try {
            const entity = new bank_statement_training_data_entity_1.BankStatementTrainingData();
            entity.userId = userId;
            entity.documentRequestId = documentRequestId || undefined;
            entity.rawPdfText = parseResult.pdfData?.text || '';
            entity.extractedTables =
                parseResult.pdfData?.tables || null;
            entity.pdfMetadata =
                parseResult.pdfData?.metadata || null;
            entity.extractionMethod = parseResult.method || 'unknown';
            entity.aiExtractedData =
                parseResult.method === 'ai' ? JSON.stringify(parseResult.transactions) : null;
            entity.aiConfidence = String((parseResult.confidence || 0) / 100);
            entity.bankName = parseResult.bankName || null;
            entity.accountNumber = parseResult.accountNumberLast4 || null;
            entity.statementFormat =
                parseResult.pdfData?.tables?.length > 0 ? 'table' : 'text';
            entity.statementStartDate = parseResult.statementPeriod?.from
                ? new Date(parseResult.statementPeriod.from)
                : null;
            entity.statementEndDate = parseResult.statementPeriod?.to
                ? new Date(parseResult.statementPeriod.to)
                : null;
            entity.extendedMetadata = JSON.stringify(metadata);
            entity.overallConfidence = String((parseResult.confidence || 0) / 100);
            entity.isValidForTraining = (parseResult.confidence || 0) >= 80;
            entity.trainingWeight = String((parseResult.confidence || 0) / 100);
            entity.qualityLevel =
                (parseResult.confidence || 0) >= 90
                    ? 'high'
                    : (parseResult.confidence || 0) >= 70
                        ? 'medium'
                        : 'low';
            entity.processingTimeMs = parseResult.processingTimeMs || null;
            entity.tokensUsed = parseResult.tokensUsed || null;
            entity.processingCost = parseResult.cost || 0;
            entity.transactionCount = parseResult.transactions?.length || 0;
            entity.extractionErrors = parseResult.validationIssues || [];
            entity.parserNotes = JSON.stringify(parseResult.parserNotes || []);
            entity.userConsentedToTraining = true;
            entity.dataAnonymized = false;
            await this.trainingDataRepository.save(entity);
            this.logger.log(`Stored training data with ${Object.keys(metadata).filter((k) => metadata[k]).length} metadata fields`);
        }
        catch (error) {
            this.logger.error(`Failed to store training data: ${error.message}`, error.stack);
        }
    }
    async syncTrainingDataCorrection(requestId, editedData, editedFields) {
        const trainingRecord = await this.trainingDataRepository.findOne({
            where: { documentRequestId: requestId },
            order: { createdAt: 'DESC' },
        });
        if (!trainingRecord) {
            return;
        }
        const correctedTransactions = Array.isArray(editedData.transactions)
            ? editedData.transactions.length
            : trainingRecord.correctTransactionCount;
        const originalTransactions = trainingRecord.transactionCount || correctedTransactions || 0;
        trainingRecord.userCorrectedData = editedData;
        trainingRecord.correctedFields = editedFields;
        trainingRecord.wasEdited = true;
        trainingRecord.editedAt = new Date();
        trainingRecord.correctTransactionCount = correctedTransactions;
        trainingRecord.extractionAccuracy =
            originalTransactions > 0 && correctedTransactions !== undefined
                ? Math.min(100, (correctedTransactions / originalTransactions) * 100)
                : trainingRecord.extractionAccuracy;
        trainingRecord.qualityLevel = 'gold';
        trainingRecord.isValidForTraining = true;
        trainingRecord.trainingWeight = String(Math.max(Number(trainingRecord.trainingWeight) || 1, 1.25));
        await this.trainingDataRepository.save(trainingRecord);
    }
    async findMatchingAccountForEmail(userId, emailData) {
        try {
            const matchResult = await this.accountMatchingService.findBestMatchingAccount(userId, emailData);
            if (matchResult && matchResult.confidence >= 70) {
                return {
                    accountId: matchResult.account.id,
                    accountName: matchResult.account.name,
                    confidence: matchResult.confidence,
                    matchReason: matchResult.matchReason,
                };
            }
            return null;
        }
        catch (error) {
            this.logger.error(`Error finding matching account: ${error.message}`, error.stack);
            return null;
        }
    }
    async deleteStatement(userId, importLogId, deleteTransactions = false) {
        const statementId = importLogId;
        const statement = await this.requestRepository.findOne({
            where: { id: statementId, userId },
        });
        if (!statement) {
            throw new common_1.NotFoundException('Statement not found');
        }
        let deletedTransactionsCount = 0;
        if (deleteTransactions) {
            deletedTransactionsCount = await this.transactionsService.removeStatementTransactions(userId, statementId);
            this.logger.log(`Deleted ${deletedTransactionsCount} transactions for statement ${statementId}`);
        }
        let deletedFile = false;
        if (statement.filePath) {
            try {
                await this.storageService.deleteFile(statement.filePath);
                deletedFile = true;
                this.logger.log(`Deleted file: ${statement.filePath}`);
            }
            catch (error) {
                this.logger.warn(`Failed to delete file ${statement.filePath}: ${error.message}`);
            }
        }
        statement.deletedAt = new Date();
        await this.requestRepository.save(statement);
        this.logger.log(`Deleted statement ${statementId} and ${deletedTransactionsCount} transactions`);
        return {
            deletedStatement: true,
            deletedTransactionsCount,
            deletedFile,
        };
    }
    async getReviewQueue(userId, options) {
        const status = options?.status || enums_1.DocumentReviewStatus.PENDING;
        return this.reviewRepository.find({
            where: { userId, status },
            relations: ['request', 'response'],
            order: { createdAt: 'DESC' },
            skip: options?.offset || 0,
            take: options?.limit || 50,
        });
    }
    async resolveReview(userId, reviewId, resolutionNotes) {
        const review = await this.reviewRepository.findOne({
            where: { id: reviewId },
            relations: ['response'],
        });
        if (!review) {
            throw new common_1.NotFoundException('Review task not found');
        }
        if (review.userId !== userId) {
            throw new common_1.ForbiddenException('You do not own this review');
        }
        review.status = enums_1.DocumentReviewStatus.RESOLVED;
        review.resolutionNotes = resolutionNotes || null;
        review.resolvedByUserId = userId;
        review.resolvedAt = new Date();
        await this.reviewRepository.save(review);
        if (review.response) {
            review.response.reviewRequired = false;
            await this.responseRepository.save(review.response);
        }
        return review;
    }
    buildDocumentSummary(extractedData, provider, confidence) {
        return {
            provider,
            confidence,
            merchantName: extractedData?.merchantName || extractedData?.vendor || null,
            total: extractedData?.total ?? extractedData?.amount ?? null,
            currency: extractedData?.currency || extractedData?.paymentCurrency || null,
            documentDate: extractedData?.date || extractedData?.transactionDate || null,
            accountNumber: extractedData?.accountNumberLast4 || null,
            items: extractedData?.items || [],
            source: extractedData?.source || 'document',
        };
    }
    buildFieldProvenance(extractedData, provider, confidence) {
        const fields = ['merchantName', 'amount', 'date', 'category', 'total', 'paymentMethod'];
        const provenance = {};
        fields.forEach((field) => {
            if (extractedData?.[field] !== undefined) {
                provenance[field] = { provider, confidence };
            }
        });
        return provenance;
    }
    async queueReviewIfNeeded(request, response) {
        const reviewMeta = this.shouldQueueReview(response);
        if (!reviewMeta) {
            return;
        }
        response.reviewRequired = true;
        await this.responseRepository.save(response);
        const existing = await this.reviewRepository.findOne({
            where: {
                responseId: response.id,
                status: enums_1.DocumentReviewStatus.PENDING,
            },
        });
        if (existing) {
            return;
        }
        const review = this.reviewRepository.create({
            requestId: request.id,
            responseId: response.id,
            userId: request.userId,
            reason: reviewMeta.reason,
            priority: reviewMeta.priority,
        });
        await this.reviewRepository.save(review);
    }
    shouldQueueReview(response) {
        const confidence = Number(response.confidence ?? 0);
        const importedTransactionCount = Number(response.extractedData?.importedTransactionCount ?? 0);
        const parsedTransactions = Array.isArray(response.extractedData?.transactions)
            ? response.extractedData.transactions
            : [];
        const validationIssues = Array.isArray(response.responsePayload?.validationIssues)
            ? response.responsePayload.validationIssues
            : [];
        if (confidence < REVIEW_CONFIDENCE_THRESHOLD) {
            return { reason: 'low_confidence', priority: 'high' };
        }
        if (validationIssues.some((issue) => issue?.severity === 'error')) {
            return { reason: 'statement_validation_error', priority: 'high' };
        }
        if (parsedTransactions.length === 0) {
            return { reason: 'statement_no_transactions_extracted', priority: 'high' };
        }
        if (importedTransactionCount === 0) {
            return { reason: 'statement_no_transactions_imported', priority: 'medium' };
        }
        const missingFields = ESSENTIAL_DOCUMENT_FIELDS.filter((field) => response.extractedData?.[field] === null || response.extractedData?.[field] === undefined);
        if (missingFields.length > 0) {
            return {
                reason: `missing_fields:${missingFields.join(',')}`,
                priority: 'medium',
            };
        }
        return null;
    }
    async createQueuedStatementRequest(userId, file, dto) {
        if (!dto.accountId) {
            throw new common_1.BadRequestException('Statement upload requires an accountId');
        }
        const user = await this.userRepository.findOne({ where: { id: userId } });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        const account = await this.accountRepository.findOne({
            where: { id: dto.accountId, userId },
        });
        if (!account) {
            throw new common_1.NotFoundException('Account not found');
        }
        if (account.type === enums_1.AccountType.CASH) {
            throw new common_1.BadRequestException('Cash accounts have no bank statement to upload — statement processing is not available for this account type');
        }
        const fileHash = await this.computeFileHash(file);
        await this.ensureUniqueDocument(userId, fileHash, false);
        const storedFile = await this.storageService.storeUploadedFile(file, { folder: 'documents' });
        const provider = this.resolveStatementProvider(dto.processingMethod, dto.aiProvider);
        const request = this.requestRepository.create({
            userId,
            accountId: dto.accountId,
            fileName: `${Date.now()}-${path.basename(file.originalname)}`,
            originalFileName: file.originalname,
            filePath: storedFile.storageKey,
            fileSizeBytes: String(file.size),
            mimeType: file.mimetype,
            fileHash,
            provider,
            status: entities_1.DocumentProcessingStatus.PENDING,
            subscriptionTier: user.subscriptionTier || enums_1.SubscriptionTier.FREE,
            providerHistory: [provider],
            requestPayload: {
                processingMethod: dto.processingMethod || process_statement_with_password_dto_1.StatementProcessingMethod.AI,
                aiProvider: dto.aiProvider || null,
                rememberPassword: !!dto.rememberPassword,
                autoGeneratePasswords: dto.autoGeneratePasswords !== false,
                storeTrainingData: dto.storeTrainingData !== false,
                overrideWrongAccount: !!dto.overrideWrongAccount,
            },
        });
        return this.requestRepository.save(request);
    }
    resolveStatementProvider(method, aiProvider) {
        if (method === process_statement_with_password_dto_1.StatementProcessingMethod.AI &&
            aiProvider === entities_1.DocumentProcessingProvider.OPENAI) {
            return entities_1.DocumentProcessingProvider.OPENAI;
        }
        return method === process_statement_with_password_dto_1.StatementProcessingMethod.REGEX
            ? entities_1.DocumentProcessingProvider.OCR_SPACE
            : entities_1.DocumentProcessingProvider.GEMINI;
    }
    mapProviderToStatementMethod(provider) {
        if (provider === entities_1.DocumentProcessingProvider.OCR_SPACE) {
            return process_statement_with_password_dto_1.StatementProcessingMethod.REGEX;
        }
        if (provider === entities_1.DocumentProcessingProvider.GEMINI ||
            provider === entities_1.DocumentProcessingProvider.OPENAI) {
            return process_statement_with_password_dto_1.StatementProcessingMethod.AI;
        }
        return process_statement_with_password_dto_1.StatementProcessingMethod.AUTO;
    }
    getStatementProcessingMessage(validationIssues, importedTransactionCount, parsedTransactionCount) {
        const issues = Array.isArray(validationIssues) ? validationIssues : [];
        const blockingIssue = issues.find((issue) => issue.severity === 'error' && typeof issue.message === 'string');
        if (blockingIssue?.message) {
            return blockingIssue.message;
        }
        if (parsedTransactionCount === 0) {
            return 'No transactions were extracted from the statement.';
        }
        if (importedTransactionCount === 0) {
            return 'No new transactions were imported from the statement.';
        }
        return null;
    }
    sortResponsesNewestFirst(request) {
        if (Array.isArray(request.responses)) {
            request.responses = [...request.responses].sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime());
        }
        return request;
    }
    async getLatestResponseForRequest(requestId) {
        const response = await this.responseRepository.findOne({
            where: { requestId },
            order: { createdAt: 'DESC' },
        });
        if (!response) {
            throw new common_1.NotFoundException('Original response not found');
        }
        return response;
    }
    computeFileHash(file) {
        if (file.buffer) {
            return Promise.resolve((0, crypto_1.createHash)('sha256').update(file.buffer).digest('hex'));
        }
        return new Promise((resolve, reject) => {
            const hash = (0, crypto_1.createHash)('sha256');
            const stream = fs.createReadStream(file.path);
            stream.on('data', (chunk) => hash.update(chunk));
            stream.on('error', reject);
            stream.on('end', () => resolve(hash.digest('hex')));
        });
    }
    async ensureUniqueDocument(userId, fileHash, allowDuplicate) {
        if (allowDuplicate || !fileHash) {
            return;
        }
        const existing = await this.requestRepository.findOne({
            where: { userId, fileHash },
            order: { createdAt: 'DESC' },
        });
        if (existing) {
            throw new common_1.BadRequestException('Duplicate document detected for this user');
        }
    }
};
exports.DocumentProcessingService = DocumentProcessingService;
exports.DocumentProcessingService = DocumentProcessingService = DocumentProcessingService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.DocumentProcessingRequest)),
    __param(1, (0, typeorm_1.InjectRepository)(document_processing_review_entity_1.DocumentProcessingReview)),
    __param(2, (0, typeorm_1.InjectRepository)(document_processing_response_entity_1.DocumentProcessingResponse)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_2.User)),
    __param(4, (0, typeorm_1.InjectRepository)(bank_statement_training_data_entity_1.BankStatementTrainingData)),
    __param(5, (0, typeorm_1.InjectRepository)(account_entity_1.Account)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource,
        ai_service_1.AiService,
        gemini_service_1.GeminiService,
        ocr_space_service_1.OcrSpaceService,
        bank_statement_parser_service_1.BankStatementParserService,
        statement_metadata_extractor_service_1.StatementMetadataExtractorService,
        account_matching_service_1.AccountMatchingService,
        transaction_document_ingestion_service_1.TransactionDocumentIngestionService,
        transactions_service_1.TransactionsService,
        storage_service_1.StorageService])
], DocumentProcessingService);
