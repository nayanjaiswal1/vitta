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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var GmailService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.GmailService = void 0;
const common_1 = require("@nestjs/common");
const bottleneck_1 = __importDefault(require("bottleneck"));
const opossum_1 = __importDefault(require("opossum"));
let GmailService = GmailService_1 = class GmailService {
    constructor() {
        this.logger = new common_1.Logger(GmailService_1.name);
        this.rateLimiter = new bottleneck_1.default({
            minTime: 200,
            maxConcurrent: 5,
            reservoir: 250,
            reservoirRefreshAmount: 250,
            reservoirRefreshInterval: 60 * 1000,
        });
        this.breaker = new opossum_1.default(this.callGmailAPI.bind(this), {
            timeout: 30000,
            errorThresholdPercentage: 50,
            resetTimeout: 60000,
            volumeThreshold: 10,
        });
        this.breaker.on('open', () => {
            this.logger.error('Gmail API circuit breaker OPENED - too many failures');
        });
        this.breaker.on('halfOpen', () => {
            this.logger.warn('Gmail API circuit breaker HALF-OPEN - testing...');
        });
        this.breaker.on('close', () => {
            this.logger.log('Gmail API circuit breaker CLOSED - recovered');
        });
    }
    async fetchMessages(accessToken, query, maxResults = 50, pageToken) {
        return this.rateLimiter.schedule(() => this.breaker.fire(accessToken, query, maxResults, pageToken));
    }
    async callGmailAPI(accessToken, query, maxResults, pageToken) {
        const url = new URL('https://gmail.googleapis.com/gmail/v1/users/me/messages');
        url.searchParams.set('q', query);
        url.searchParams.set('maxResults', maxResults.toString());
        if (pageToken)
            url.searchParams.set('pageToken', pageToken);
        const response = await fetch(url.toString(), {
            headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!response.ok) {
            const error = await response.text();
            this.logger.error(`Gmail API error: ${response.status} ${response.statusText}`);
            throw new Error(`Gmail API error: ${response.statusText} - ${error}`);
        }
        return response.json();
    }
    async getMessage(accessToken, messageId) {
        return this.rateLimiter.schedule(async () => {
            const url = `https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}`;
            const response = await fetch(url, {
                headers: { Authorization: `Bearer ${accessToken}` },
            });
            if (!response.ok) {
                const error = await response.text();
                this.logger.error(`Gmail API error fetching message ${messageId}: ${response.status}`);
                throw new Error(`Gmail API error: ${response.statusText} - ${error}`);
            }
            return response.json();
        });
    }
    async getHistory(accessToken, startHistoryId, historyTypes = ['messageAdded']) {
        const url = new URL('https://gmail.googleapis.com/gmail/v1/users/me/history');
        url.searchParams.set('startHistoryId', startHistoryId);
        url.searchParams.set('historyTypes', historyTypes.join(','));
        const response = await fetch(url.toString(), {
            headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!response.ok) {
            const error = await response.text();
            throw new Error(`Gmail API error: ${response.statusText} - ${error}`);
        }
        return response.json();
    }
    buildSearchQuery(settings, lastSyncDate) {
        const s = settings;
        const parts = [];
        const startDate = s?.emailStartDate || this.getCurrentMonthStart();
        const endDate = s?.emailEndDate || new Date();
        if (lastSyncDate && lastSyncDate > startDate) {
            parts.push(`after:${this.formatDate(lastSyncDate)}`);
        }
        else {
            parts.push(`after:${this.formatDate(startDate)}`);
        }
        parts.push(`before:${this.formatDate(endDate)}`);
        if (s?.trackedSenderEmails && s.trackedSenderEmails.length > 0) {
            const senders = s.trackedSenderEmails.map((e) => `from:${e}`).join(' OR ');
            parts.push(`(${senders})`);
        }
        else {
            parts.push(this.getDefaultSenderFilter());
        }
        return parts.join(' ');
    }
    getDefaultSenderFilter() {
        const knownSenders = [
            'statements@chase.com',
            'alerts@chase.com',
            'alerts@bankofamerica.com',
            'noreply@wellsfargo.com',
            'notify@citi.com',
            'alerts@usbank.com',
            'alerts@pnc.com',
            'alerts@capitalone.com',
            'alerts@discover.com',
            'alerts@americanexpress.com',
            'ship-confirm@amazon.com',
            'auto-confirm@amazon.com',
            'order-update@amazon.com',
            'store-news@amazon.com',
            'ebay@ebay.com',
            'paypal@paypal.com',
            'venmo@venmo.com',
            'no-reply@walmart.com',
            'orders@target.com',
            'orders@bestbuy.com',
            'stripe@stripe.com',
            'square@square.com',
            'donotreply@apple.com',
            'no_reply@email.apple.com',
        ];
        return '(' + knownSenders.map((s) => `from:${s}`).join(' OR ') + ')';
    }
    formatDate(date) {
        return date.toISOString().split('T')[0].replace(/-/g, '/');
    }
    getCurrentMonthStart() {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), 1);
    }
    extractEmailParts(gmailMessage) {
        const headers = gmailMessage.payload?.headers || [];
        const from = headers.find((h) => h.name === 'From')?.value || '';
        const to = headers.find((h) => h.name === 'To')?.value || '';
        const subject = headers.find((h) => h.name === 'Subject')?.value || '';
        const dateStr = headers.find((h) => h.name === 'Date')?.value || '';
        let body = '';
        if (gmailMessage.payload?.body?.data) {
            body = Buffer.from(gmailMessage.payload.body.data, 'base64').toString('utf-8');
        }
        else if (gmailMessage.payload?.parts) {
            const textPart = gmailMessage.payload.parts.find((p) => p.mimeType === 'text/plain');
            if (textPart?.body?.data) {
                body = Buffer.from(textPart.body.data, 'base64').toString('utf-8');
            }
            else {
                const htmlPart = gmailMessage.payload.parts.find((p) => p.mimeType === 'text/html');
                if (htmlPart?.body?.data) {
                    body = Buffer.from(htmlPart.body.data, 'base64').toString('utf-8');
                }
            }
        }
        return {
            from,
            to,
            subject,
            body,
            date: dateStr ? new Date(dateStr) : new Date(),
        };
    }
};
exports.GmailService = GmailService;
exports.GmailService = GmailService = GmailService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], GmailService);
//# sourceMappingURL=gmail.service.js.map