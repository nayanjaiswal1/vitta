"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserCurrencyUntilChosen1791012368738 = void 0;
class UserCurrencyUntilChosen1791012368738 {
    constructor() {
        this.name = 'UserCurrencyUntilChosen1791012368738';
    }
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "user_settings" ALTER COLUMN "currency" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "user_settings" ALTER COLUMN "currency" DROP DEFAULT`);
        await queryRunner.query(`UPDATE "user_settings" SET "currency" = NULL WHERE "currency" = 'USD'`);
    }
    async down(queryRunner) {
        await queryRunner.query(`UPDATE "user_settings" SET "currency" = 'USD' WHERE "currency" IS NULL`);
        await queryRunner.query(`ALTER TABLE "user_settings" ALTER COLUMN "currency" SET DEFAULT 'USD'`);
        await queryRunner.query(`ALTER TABLE "user_settings" ALTER COLUMN "currency" SET NOT NULL`);
    }
}
exports.UserCurrencyUntilChosen1791012368738 = UserCurrencyUntilChosen1791012368738;
