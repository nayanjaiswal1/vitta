"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddSplitLineItemsAndAiNaming1789063850874 = void 0;
class AddSplitLineItemsAndAiNaming1789063850874 {
    constructor() {
        this.name = 'AddSplitLineItemsAndAiNaming1789063850874';
    }
    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE "ledger_split_line_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "split_id" uuid NOT NULL, "line_item_id" uuid NOT NULL, "share_amount" numeric(19,4) NOT NULL, CONSTRAINT "ck_ledger_split_line_items__nbkyp3" CHECK ("share_amount" >= 0), CONSTRAINT "pk_ledger_split_line_items__id" PRIMARY KEY ("id")); COMMENT ON COLUMN "ledger_split_line_items"."share_amount" IS 'This member''s share of this line item'`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_ledger_split_line_items__split_id_line_item_id" ON "ledger_split_line_items" ("split_id", "line_item_id") `);
        await queryRunner.query(`ALTER TABLE "transactions" ADD "ai_display_name" character varying(120)`);
        await queryRunner.query(`ALTER TABLE "transactions" ADD "ai_icon_key" character varying(64)`);
        await queryRunner.query(`ALTER TYPE "public"."ledger_split_type" RENAME TO "ledger_split_type_old"`);
        await queryRunner.query(`CREATE TYPE "public"."ledger_split_type" AS ENUM('equal', 'exact', 'percentage', 'shares', 'full', 'itemized')`);
        await queryRunner.query(`ALTER TABLE "ledger_entries" ALTER COLUMN "split_type" TYPE "public"."ledger_split_type" USING "split_type"::"text"::"public"."ledger_split_type"`);
        await queryRunner.query(`DROP TYPE "public"."ledger_split_type_old"`);
        await queryRunner.query(`ALTER TABLE "ledger_split_line_items" ADD CONSTRAINT "fk_ledger_split_line_items__split_id" FOREIGN KEY ("split_id") REFERENCES "ledger_entry_splits"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "ledger_split_line_items" ADD CONSTRAINT "fk_ledger_split_line_items__line_item_id" FOREIGN KEY ("line_item_id") REFERENCES "transaction_line_items"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "ledger_split_line_items" DROP CONSTRAINT "fk_ledger_split_line_items__line_item_id"`);
        await queryRunner.query(`ALTER TABLE "ledger_split_line_items" DROP CONSTRAINT "fk_ledger_split_line_items__split_id"`);
        await queryRunner.query(`CREATE TYPE "public"."ledger_split_type_old" AS ENUM('equal', 'exact', 'percentage', 'shares', 'full')`);
        await queryRunner.query(`ALTER TABLE "ledger_entries" ALTER COLUMN "split_type" TYPE "public"."ledger_split_type_old" USING "split_type"::"text"::"public"."ledger_split_type_old"`);
        await queryRunner.query(`DROP TYPE "public"."ledger_split_type"`);
        await queryRunner.query(`ALTER TYPE "public"."ledger_split_type_old" RENAME TO "ledger_split_type"`);
        await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN "ai_icon_key"`);
        await queryRunner.query(`ALTER TABLE "transactions" DROP COLUMN "ai_display_name"`);
        await queryRunner.query(`DROP INDEX "public"."uq_ledger_split_line_items__split_id_line_item_id"`);
        await queryRunner.query(`DROP TABLE "ledger_split_line_items"`);
    }
}
exports.AddSplitLineItemsAndAiNaming1789063850874 = AddSplitLineItemsAndAiNaming1789063850874;
//# sourceMappingURL=1789063850874-AddSplitLineItemsAndAiNaming.js.map