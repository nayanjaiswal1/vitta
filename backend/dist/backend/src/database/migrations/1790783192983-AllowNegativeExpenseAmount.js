"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AllowNegativeExpenseAmount1790783192983 = void 0;
class AllowNegativeExpenseAmount1790783192983 {
    constructor() {
        this.name = 'AllowNegativeExpenseAmount1790783192983';
    }
    async up(queryRunner) {
        await queryRunner.query(`
            DO $$
            DECLARE c record;
            BEGIN
                FOR c IN
                    SELECT conname FROM pg_constraint
                    WHERE conrelid = '"transactions"'::regclass AND contype = 'c'
                      AND pg_get_constraintdef(oid) ~ '^CHECK \\(\\(amount >= \\(0\\)::numeric\\)\\)$'
                LOOP
                    EXECUTE format('ALTER TABLE "transactions" DROP CONSTRAINT %I', c.conname);
                END LOOP;
            END $$`);
        await queryRunner.query(`ALTER TABLE "transactions" ADD CONSTRAINT "ck_transactions__r5tp37" CHECK ("amount" >= 0 OR "type" = 'expense')`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "transactions" DROP CONSTRAINT "ck_transactions__r5tp37"`);
        await queryRunner.query(`ALTER TABLE "transactions" ADD CONSTRAINT "ck_transactions__yms56h" CHECK ("amount" >= 0)`);
    }
}
exports.AllowNegativeExpenseAmount1790783192983 = AllowNegativeExpenseAmount1790783192983;
