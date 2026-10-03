"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddAccountCategorySlugs1791011737876 = void 0;
const TABLES = ['accounts', 'categories'];
class AddAccountCategorySlugs1791011737876 {
    constructor() {
        this.name = 'AddAccountCategorySlugs1791011737876';
    }
    async up(queryRunner) {
        await queryRunner.query(`CREATE OR REPLACE FUNCTION "fms_slugify"(value text) RETURNS text
         LANGUAGE sql IMMUTABLE AS
       $$ SELECT NULLIF(trim(BOTH '-' FROM regexp_replace(lower(value), '[^a-z0-9]+', '-', 'g')), '') $$`);
        await queryRunner.query(`CREATE OR REPLACE FUNCTION "fms_set_slug"() RETURNS trigger LANGUAGE plpgsql AS
       $$ BEGIN
         IF NEW."slug" IS NULL THEN NEW."slug" := left("fms_slugify"(NEW."name"), 120); END IF;
         RETURN NEW;
       END $$`);
        for (const table of TABLES) {
            await queryRunner.query(`ALTER TABLE "${table}" ADD "slug" character varying(120)`);
            await queryRunner.query(`UPDATE "${table}" SET "slug" = left("fms_slugify"("name"), 120)`);
            await queryRunner.query(`CREATE TRIGGER "trg_${table}__slug" BEFORE INSERT ON "${table}"
           FOR EACH ROW EXECUTE FUNCTION "fms_set_slug"()`);
        }
    }
    async down(queryRunner) {
        for (const table of TABLES) {
            await queryRunner.query(`DROP TRIGGER IF EXISTS "trg_${table}__slug" ON "${table}"`);
            await queryRunner.query(`ALTER TABLE "${table}" DROP COLUMN "slug"`);
        }
        await queryRunner.query(`DROP FUNCTION IF EXISTS "fms_set_slug"()`);
        await queryRunner.query(`DROP FUNCTION IF EXISTS "fms_slugify"(text)`);
    }
}
exports.AddAccountCategorySlugs1791011737876 = AddAccountCategorySlugs1791011737876;
