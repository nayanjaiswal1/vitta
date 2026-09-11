"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DropTransactionPaymentMode1789119314438 = void 0;
class DropTransactionPaymentMode1789119314438 {
    constructor() {
        this.name = 'DropTransactionPaymentMode1789119314438';
    }
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN "payment_mode"`);
        await queryRunner.query(`DROP TYPE "public"."payment_mode"`);
    }
    async down(queryRunner) {
        await queryRunner.query(`CREATE TYPE "public"."payment_mode" AS ENUM('cash', 'card', 'bank_transfer', 'check', 'digital_wallet', 'other')`);
        await queryRunner.query(`ALTER TABLE "transactions" ADD "payment_mode" "public"."payment_mode" NOT NULL DEFAULT 'other'`);
    }
}
exports.DropTransactionPaymentMode1789119314438 = DropTransactionPaymentMode1789119314438;
//# sourceMappingURL=1789119314438-DropTransactionPaymentMode.js.map