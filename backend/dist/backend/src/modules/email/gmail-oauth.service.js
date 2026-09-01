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
const googleapis_1 = require("googleapis");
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
        this.oauth2Client = new googleapis_1.google.auth.OAuth2(clientId, clientSecret, redirectUri);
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
            const oauth2 = googleapis_1.google.oauth2({ version: 'v2', auth: this.oauth2Client });
            const userInfo = await oauth2.userinfo.get();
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
        const oauth = new googleapis_1.google.auth.OAuth2();
        oauth.setCredentials({ access_token: accessToken });
        return googleapis_1.google.gmail({ version: 'v1', auth: oauth });
    }
    async fetchEmails(accessToken, options = {}) {
        try {
            const gmail = this.getGmailClient(accessToken);
            const defaultQuery = options.query || 'newer_than:30d';
            const response = await gmail.users.messages.list({
                userId: 'me',
                q: defaultQuery,
                maxResults: options.maxResults || 100,
                labelIds: options.labelIds,
                pageToken: options.pageToken,
            });
            const messages = response.data.messages || [];
            const detailedMessages = [];
            for (const message of messages.slice(0, 50)) {
                try {
                    const detail = await gmail.users.messages.get({
                        userId: 'me',
                        id: message.id,
                        format: 'full',
                    });
                    detailedMessages.push(detail.data);
                }
                catch (error) {
                    this.logger.warn(`Failed to fetch message ${message.id}`, error);
                }
            }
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
            const messages = [];
            for (const item of history) {
                if (item.messagesAdded) {
                    for (const added of item.messagesAdded) {
                        if (added.message?.id) {
                            try {
                                const detail = await gmail.users.messages.get({
                                    userId: 'me',
                                    id: added.message.id,
                                    format: 'full',
                                });
                                messages.push(detail.data);
                            }
                            catch (error) {
                                this.logger.warn(`Failed to fetch message ${added.message.id}`, error);
                            }
                        }
                    }
                }
            }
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
    extractHeaders(message) {
        const headers = message.payload?.headers || [];
        const getHeader = (name) => {
            const header = headers.find((h) => h.name?.toLowerCase() === name.toLowerCase());
            return header?.value || '';
        };
        return {
            from: getHeader('From'),
            to: getHeader('To'),
            subject: getHeader('Subject'),
            date: getHeader('Date'),
        };
    }
};
exports.GmailOAuthService = GmailOAuthService;
exports.GmailOAuthService = GmailOAuthService = GmailOAuthService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], GmailOAuthService);
//# sourceMappingURL=gmail-oauth.service.js.map