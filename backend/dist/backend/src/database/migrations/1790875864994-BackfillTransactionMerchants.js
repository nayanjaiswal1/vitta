"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BackfillTransactionMerchants1790875864994 = void 0;
const banks_1 = require("../../../../shared/brands/banks");
const merchants_1 = require("../../../../shared/brands/merchants");
const BATCH = 1000;
class BackfillTransactionMerchants1790875864994 {
    constructor() {
        this.name = 'BackfillTransactionMerchants1790875864994';
    }
    async up(queryRunner) {
        let lastId = '00000000-0000-0000-0000-000000000000';
        for (;;) {
            const rows = await queryRunner.query(`SELECT id, description, merchant_name,
                metadata->>'merchantName' AS meta_merchant,
                metadata->'documentSummary'->>'merchantName' AS doc_merchant,
                metadata->>'merchant' AS email_merchant
           FROM transactions WHERE id > $1 ORDER BY id LIMIT $2`, [lastId, BATCH]);
            if (!rows.length)
                break;
            lastId = rows[rows.length - 1].id;
            const ids = [];
            const names = [];
            for (const row of rows) {
                const emailMerchant = (0, banks_1.matchBank)(row.email_merchant) ? null : row.email_merchant;
                const name = (0, merchants_1.canonicalMerchantName)(row.merchant_name ?? row.meta_merchant ?? row.doc_merchant ?? emailMerchant) ??
                    (0, merchants_1.matchMerchant)(row.description)?.name ??
                    null;
                if (name && name !== row.merchant_name) {
                    ids.push(row.id);
                    names.push(name.slice(0, 255));
                }
            }
            if (ids.length) {
                await queryRunner.query(`UPDATE transactions t SET merchant_name = v.name
             FROM unnest($1::uuid[], $2::varchar[]) AS v(id, name) WHERE t.id = v.id`, [ids, names]);
            }
        }
        await queryRunner.query(`UPDATE transactions SET metadata = metadata - 'merchantName' - 'merchant'
         WHERE metadata ?| array['merchantName', 'merchant']`);
    }
    async down() {
    }
}
exports.BackfillTransactionMerchants1790875864994 = BackfillTransactionMerchants1790875864994;
