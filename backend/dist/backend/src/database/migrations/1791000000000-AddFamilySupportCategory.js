"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddFamilySupportCategory1791000000000 = void 0;
class AddFamilySupportCategory1791000000000 {
    constructor() {
        this.name = 'AddFamilySupportCategory1791000000000';
    }
    async up(queryRunner) {
        await queryRunner.query(`INSERT INTO "categories" ("version", "name", "kind", "icon", "color", "is_default", "description")
       SELECT 1, 'Family Support', 'expense', 'HandHeart', '#F97316', true, 'Money sent to family that is not paid back'
        WHERE EXISTS (SELECT 1 FROM "categories" WHERE "is_default" AND "user_id" IS NULL)
          AND NOT EXISTS (
            SELECT 1 FROM "categories"
             WHERE "name" = 'Family Support' AND "is_default" AND "user_id" IS NULL AND "parent_id" IS NULL
          )`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DELETE FROM "categories"
        WHERE "name" = 'Family Support' AND "is_default" AND "user_id" IS NULL AND "parent_id" IS NULL
          AND NOT EXISTS (SELECT 1 FROM "transactions" t WHERE t."category_id" = "categories"."id")`);
    }
}
exports.AddFamilySupportCategory1791000000000 = AddFamilySupportCategory1791000000000;
