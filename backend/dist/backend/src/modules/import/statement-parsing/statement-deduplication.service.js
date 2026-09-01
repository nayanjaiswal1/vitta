"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatementDeduplicationService = void 0;
const common_1 = require("@nestjs/common");
let StatementDeduplicationService = class StatementDeduplicationService {
    deduplicate(transactions) {
        const seen = new Set();
        const deduped = [];
        let duplicatesRemoved = 0;
        for (const transaction of transactions) {
            const signature = this.createSignature(transaction);
            if (seen.has(signature)) {
                duplicatesRemoved += 1;
                continue;
            }
            seen.add(signature);
            deduped.push(transaction);
        }
        return {
            transactions: deduped,
            duplicatesRemoved,
        };
    }
    createSignature(transaction) {
        const normalizedDescription = transaction.description
            .toLowerCase()
            .replace(/[^\w\s]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
        return [
            transaction.date,
            normalizedDescription,
            transaction.amount.toFixed(2),
            transaction.type,
            transaction.balance?.toFixed(2) || '',
        ].join('|');
    }
};
exports.StatementDeduplicationService = StatementDeduplicationService;
exports.StatementDeduplicationService = StatementDeduplicationService = __decorate([
    (0, common_1.Injectable)()
], StatementDeduplicationService);
//# sourceMappingURL=statement-deduplication.service.js.map