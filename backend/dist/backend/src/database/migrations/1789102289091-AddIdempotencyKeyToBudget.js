"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddIdempotencyKeyToBudget1789102289091 = void 0;
class AddIdempotencyKeyToBudget1789102289091 {
    constructor() {
        this.name = 'AddIdempotencyKeyToBudget1789102289091';
    }
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "budgets" ADD "idempotency_key" character varying(120)`);
        await queryRunner.query(`CREATE UNIQUE INDEX "ix_budgets__user_id_idempotency_key__partial" ON "budgets" ("user_id", "idempotency_key") WHERE "idempotency_key" IS NOT NULL`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX "public"."ix_budgets__user_id_idempotency_key__partial"`);
        await queryRunner.query(`ALTER TABLE "budgets" DROP COLUMN "idempotency_key"`);
    }
}
exports.AddIdempotencyKeyToBudget1789102289091 = AddIdempotencyKeyToBudget1789102289091;
//# sourceMappingURL=1789102289091-AddIdempotencyKeyToBudget.js.map