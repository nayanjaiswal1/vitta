"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var SplitwiseClient_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SplitwiseClient = void 0;
const common_1 = require("@nestjs/common");
const API_BASE_URL = 'https://secure.splitwise.com/api/v3.0';
let SplitwiseClient = SplitwiseClient_1 = class SplitwiseClient {
    constructor() {
        this.logger = new common_1.Logger(SplitwiseClient_1.name);
    }
    async request(accessToken, path, retries = 3) {
        for (let attempt = 0;; attempt++) {
            const response = await fetch(`${API_BASE_URL}${path}`, {
                headers: { Authorization: `Bearer ${accessToken}` },
            });
            if (response.status === 429 && attempt < retries) {
                const delayMs = 1000 * Math.pow(2, attempt);
                this.logger.warn(`Splitwise rate limit hit on ${path}, retrying in ${delayMs}ms`);
                await new Promise((resolve) => setTimeout(resolve, delayMs));
                continue;
            }
            if (response.status === 401) {
                throw new common_1.UnauthorizedException('Splitwise access token is invalid or expired');
            }
            if (!response.ok) {
                const body = await response.text().catch(() => '');
                throw new common_1.BadRequestException(`Splitwise API error (${response.status}): ${body}`);
            }
            return (await response.json());
        }
    }
    async getCurrentUser(accessToken) {
        const data = await this.request(accessToken, '/get_current_user');
        return data.user;
    }
    async getGroups(accessToken) {
        const data = await this.request(accessToken, '/get_groups');
        return data.groups;
    }
    async getFriends(accessToken) {
        const data = await this.request(accessToken, '/get_friends');
        return data.friends;
    }
    async getExpenses(accessToken, params) {
        const query = new URLSearchParams();
        query.set('limit', String(params.limit ?? 100));
        query.set('offset', String(params.offset ?? 0));
        if (params.updated_after)
            query.set('updated_after', params.updated_after);
        if (params.group_id !== undefined)
            query.set('group_id', String(params.group_id));
        const data = await this.request(accessToken, `/get_expenses?${query.toString()}`);
        return data.expenses;
    }
    async getAllExpenses(accessToken, params) {
        const PAGE_SIZE = 100;
        const all = [];
        for (let offset = 0;; offset += PAGE_SIZE) {
            const page = await this.getExpenses(accessToken, { ...params, limit: PAGE_SIZE, offset });
            all.push(...page);
            if (page.length < PAGE_SIZE)
                break;
        }
        return all;
    }
};
exports.SplitwiseClient = SplitwiseClient;
exports.SplitwiseClient = SplitwiseClient = SplitwiseClient_1 = __decorate([
    (0, common_1.Injectable)()
], SplitwiseClient);
//# sourceMappingURL=splitwise.client.js.map