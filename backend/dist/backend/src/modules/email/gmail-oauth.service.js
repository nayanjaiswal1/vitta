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
var GmailOAuthService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.GmailOAuthService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const gmail_1 = require("@googleapis/gmail");
const google_auth_library_1 = require("google-auth-library");
let GmailOAuthService = GmailOAuthService_1 = class GmailOAuthService {
    constructor(configService) {
        this.configService = configService;
        this.logger = new common_1.Logger(GmailOAuthService_1.name);
        const clientId = this.configService.get('GMAIL_CLIENT_ID') ||
            this.configService.get('GOOGLE_CLIENT_ID');
        const clientSecret = this.configService.get('GMAIL_CLIENT_SECRET') ||
            this.configService.get('GOOGLE_CLIENT_SECRET');
        const redirectUri = this.configService.get('GMAIL_REDIRECT_URI') ||
            this.configService.get('GOOGLE_REDIRECT_URI') ||
            `${this.configService.get('FRONTEND_URL')}/email/callback`;
        if (!clientId || !clientSecret) {
            this.logger.warn('Gmail OAuth credentials not configured. Please set GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET in .env');
        }
        this.logger.log(`Gmail OAuth initialized with redirect URI: ${redirectUri}`);
        this.oauth2Client = new google_auth_library_1.OAuth2Client(clientId, clientSecret, redirectUri);
    }
    getAuthUrl() {
        const scopes = [
            'https://www.googleapis.com/auth/gmail.readonly',
            'https://www.googleapis.com/auth/gmail.modify',
            'https://www.googleapis.com/auth/userinfo.email',
        ];
        return this.oauth2Client.generateAuthUrl({
            access_type: 'offline',
            scope: scopes,
            prompt: 'consent',
        });
    }
    async getTokensFromCode(code) {
        try {
            const { tokens } = await this.oauth2Client.getToken(code);
            if (!tokens.access_token) {
                throw new common_1.BadRequestException('Failed to obtain access token');
            }
            this.oauth2Client.setCredentials(tokens);
            const userInfo = await this.oauth2Client.request({
                url: 'https://www.googleapis.com/oauth2/v2/userinfo',
            });
            return {
                accessToken: tokens.access_token,
                refreshToken: tokens.refresh_token || '',
                expiresAt: new Date(tokens.expiry_date || Date.now() + 3600 * 1000),
                email: userInfo.data.email || '',
            };
        }
        catch (error) {
            this.logger.error('Failed to exchange code for tokens', error);
            throw new common_1.BadRequestException('Invalid authorization code');
        }
    }
    async refreshAccessToken(refreshToken) {
        try {
            this.oauth2Client.setCredentials({
                refresh_token: refreshToken,
            });
            const { credentials } = await this.oauth2Client.refreshAccessToken();
            return {
                accessToken: credentials.access_token || '',
                expiresAt: new Date(credentials.expiry_date || Date.now() + 3600 * 1000),
            };
        }
        catch (error) {
            this.logger.error('Failed to refresh access token', error);
            throw new common_1.BadRequestException('Failed to refresh access token');
        }
    }
    getGmailClient(accessToken) {
        const oauth = new google_auth_library_1.OAuth2Client();
        oauth.setCredentials({ access_token: accessToken });
        return (0, gmail_1.gmail)({ version: 'v1', auth: oauth });
    }
    sleep(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
    isQuotaExceededError(error) {
        return (error?.code === 429 ||
            error?.response?.status === 429 ||
            /quota exceeded/i.test(error?.message || ''));
    }
    async withQuotaRetry(fn, retries = 3) {
        for (let attempt = 0;; attempt++) {
            try {
                return await fn();
            }
            catch (error) {
                if (!this.isQuotaExceededError(error) || attempt >= retries)
                    throw error;
                const delayMs = 2000 * Math.pow(2, attempt);
                this.logger.warn(`Gmail quota hit, retrying in ${delayMs}ms (attempt ${attempt + 1})`);
                await this.sleep(delayMs);
            }
        }
    }
    async fetchMessageDetails(gmail, stubs) {
        const CONCURRENCY = 5;
        const BATCH_DELAY_MS = 300;
        const results = [];
        for (let i = 0; i < stubs.length; i += CONCURRENCY) {
            const batch = stubs.slice(i, i + CONCURRENCY);
            const settled = await Promise.all(batch.map(async (stub) => {
                if (!stub.id)
                    return null;
                try {
                    const detail = await this.withQuotaRetry(() => gmail.users.messages.get({ userId: 'me', id: stub.id, format: 'full' }));
                    return detail.data;
                }
                catch (error) {
                    this.logger.warn(`Failed to fetch message ${stub.id}`, error);
                    return null;
                }
            }));
            results.push(...settled.filter((m) => m !== null));
            if (i + CONCURRENCY < stubs.length) {
                await this.sleep(BATCH_DELAY_MS);
            }
        }
        return results;
    }
    async fetchEmails(accessToken, options = {}) {
        try {
            const gmail = this.getGmailClient(accessToken);
            const defaultQuery = options.query || 'newer_than:30d';
            const response = await this.withQuotaRetry(() => gmail.users.messages.list({
                userId: 'me',
                q: defaultQuery,
                maxResults: options.maxResults || 100,
                labelIds: options.labelIds,
                pageToken: options.pageToken,
            }));
            const messages = response.data.messages || [];
            const detailedMessages = await this.fetchMessageDetails(gmail, messages.slice(0, 50));
            return {
                messages: detailedMessages,
                nextPageToken: response.data.nextPageToken,
                historyId: detailedMessages[0]?.historyId,
            };
        }
        catch (error) {
            this.logger.error('Failed to fetch emails from Gmail', error);
            throw new common_1.BadRequestException('Failed to fetch emails');
        }
    }
    async fetchEmailsSinceHistory(accessToken, historyId) {
        try {
            const gmail = this.getGmailClient(accessToken);
            const response = await gmail.users.history.list({
                userId: 'me',
                startHistoryId: historyId,
                historyTypes: ['messageAdded'],
            });
            const history = response.data.history || [];
            const addedIds = history
                .flatMap((item) => item.messagesAdded || [])
                .map((added) => added.message?.id)
                .filter((id) => !!id);
            const messages = await this.fetchMessageDetails(gmail, addedIds.map((id) => ({ id })));
            return {
                messages,
                historyId: response.data.historyId,
            };
        }
        catch (error) {
            this.logger.error('Failed to fetch email history', error);
            return this.fetchEmails(accessToken, { maxResults: 50 });
        }
    }
    extractEmailBody(message) {
        let text = '';
        let html = '';
        const extractPart = (part) => {
            if (part.mimeType === 'text/plain' && part.body?.data) {
                text += Buffer.from(part.body.data, 'base64').toString('utf-8');
            }
            else if (part.mimeType === 'text/html' && part.body?.data) {
                html += Buffer.from(part.body.data, 'base64').toString('utf-8');
            }
            if (part.parts) {
                part.parts.forEach(extractPart);
            }
        };
        if (message.payload) {
            extractPart(message.payload);
        }
        return { text, html };
    }
    findPdfAttachments(message) {
        const attachments = [];
        const walk = (part) => {
            const isPdf = part.mimeType === 'application/pdf' || part.filename?.toLowerCase().endsWith('.pdf');
            if (isPdf && part.body?.attachmentId && part.filename) {
                attachments.push({ filename: part.filename, attachmentId: part.body.attachmentId });
            }
            if (part.parts) {
                part.parts.forEach(walk);
            }
        };
        if (message.payload) {
            walk(message.payload);
        }
        return attachments;
    }
    async fetchAttachment(accessToken, messageId, attachmentId) {
        const gmail = this.getGmailClient(accessToken);
        const response = await gmail.users.messages.attachments.get({
            userId: 'me',
            messageId,
            id: attachmentId,
        });
        const data = response.data.data;
        if (!data) {
            throw new common_1.BadRequestException('Attachment has no data');
        }
        return Buffer.from(data, 'base64url');
    }
    extractHeaders(message) {
        const headers = message.payload?.headers || [];
        const getHeader = (name) => {
            const header = headers.find((h) => h.name?.toLowerCase() === name.toLowerCase());
            return header?.value || '';
        };
        const isBulkMail = headers.some((h) => h.name?.toLowerCase() === 'list-unsubscribe');
        return {
            from: getHeader('From'),
            to: getHeader('To'),
            subject: getHeader('Subject'),
            date: getHeader('Date'),
            isBulkMail,
        };
    }
};
exports.GmailOAuthService = GmailOAuthService;
exports.GmailOAuthService = GmailOAuthService = GmailOAuthService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], GmailOAuthService);
//# sourceMappingURL=gmail-oauth.service.js.map