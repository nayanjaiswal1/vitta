"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddChangeSets1790793683513 = void 0;
class AddChangeSets1790793683513 {
    constructor() {
        this.name = 'AddChangeSets1790793683513';
    }
    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "change_sets" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "source" character varying(40) NOT NULL, "label" character varying(255) NOT NULL, "summary" jsonb NOT NULL DEFAULT '{}'::jsonb, "changes" jsonb NOT NULL DEFAULT '[]'::jsonb, "reverted_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "pk_change_sets__id" PRIMARY KEY ("id"), CONSTRAINT "fk_change_sets__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "ix_change_sets__user_id_created_at" ON "change_sets" ("user_id", "created_at")`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE "change_sets"`);
    }
}
exports.AddChangeSets1790793683513 = AddChangeSets1790793683513;
