"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddTransactionTime1791040000000 = void 0;
class AddTransactionTime1791040000000 {
    constructor() {
        this.name = 'AddTransactionTime1791040000000';
    }
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "transactions" ADD COLUMN IF NOT EXISTS "time" time`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN IF EXISTS "time"`);
    }
}
exports.AddTransactionTime1791040000000 = AddTransactionTime1791040000000;
