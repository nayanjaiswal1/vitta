"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionMerchantSubscriber = void 0;
const typeorm_1 = require("typeorm");
const merchants_1 = require("../../../../shared/brands/merchants");
const transaction_entity_1 = require("../entities/transaction.entity");
const fromDescription = (description) => (0, merchants_1.matchMerchant)(description)?.name ?? null;
let TransactionMerchantSubscriber = class TransactionMerchantSubscriber {
    listenTo() {
        return transaction_entity_1.Transaction;
    }
    beforeInsert({ entity }) {
        if (!entity)
            return;
        entity.merchantName =
            (0, merchants_1.canonicalMerchantName)(entity.merchantName) ?? fromDescription(entity.description);
        if (!entity.name)
            entity.name = entity.merchantName || entity.description;
    }
    beforeUpdate({ entity, databaseEntity: before }) {
        if (!entity || !before)
            return;
        const merchant = (0, merchants_1.canonicalMerchantName)(entity.merchantName);
        if (merchant !== before.merchantName) {
            entity.merchantName = merchant ?? fromDescription(entity.description);
            return;
        }
        const wasDerived = !before.merchantName || before.merchantName === fromDescription(before.description);
        if (wasDerived)
            entity.merchantName = fromDescription(entity.description) ?? before.merchantName;
    }
};
exports.TransactionMerchantSubscriber = TransactionMerchantSubscriber;
exports.TransactionMerchantSubscriber = TransactionMerchantSubscriber = __decorate([
    (0, typeorm_1.EventSubscriber)()
], TransactionMerchantSubscriber);
