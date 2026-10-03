"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionNameAndStatementText1790990000000 = void 0;
class TransactionNameAndStatementText1790990000000 {
    constructor() {
        this.name = 'TransactionNameAndStatementText1790990000000';
    }
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "transactions" ADD "name" character varying(500)`);
        await queryRunner.query(`UPDATE "transactions"
          SET "name" = COALESCE(NULLIF("ai_display_name", ''), NULLIF("merchant_name", ''), "description"),
              "metadata" = COALESCE("metadata", '{}'::jsonb) || jsonb_build_object('statementText', "description")`);
        await queryRunner.query(`ALTER TABLE "transactions" ALTER COLUMN "name" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN "description"`);
        await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN "ai_display_name"`);
        await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN "ai_icon_key"`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "transactions" ADD "ai_icon_key" character varying(64)`);
        await queryRunner.query(`ALTER TABLE "transactions" ADD "ai_display_name" character varying(120)`);
        await queryRunner.query(`ALTER TABLE "transactions" ADD "description" character varying(500)`);
        await queryRunner.query(`UPDATE "transactions"
          SET "description" = COALESCE("metadata"->>'statementText', "name"),
              "ai_display_name" = LEFT("name", 120),
              "metadata" = "metadata" - 'statementText'`);
        await queryRunner.query(`ALTER TABLE "transactions" ALTER COLUMN "description" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN "name"`);
    }
}
exports.TransactionNameAndStatementText1790990000000 = TransactionNameAndStatementText1790990000000;
