"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddDocumentUploads1790909728060 = void 0;
class AddDocumentUploads1790909728060 {
    constructor() {
        this.name = 'AddDocumentUploads1790909728060';
    }
    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "document_uploads" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "file_name" character varying(255) NOT NULL, "file_hash" character varying(64) NOT NULL, "mime_type" character varying(120) NOT NULL, "size_bytes" integer NOT NULL, "status" character varying(20) NOT NULL, "error" text, "statements" jsonb NOT NULL DEFAULT '[]'::jsonb, CONSTRAINT "pk_document_uploads__id" PRIMARY KEY ("id"), CONSTRAINT "fk_document_uploads__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "ix_document_uploads__user_id_created_at" ON "document_uploads" ("user_id", "created_at")`);
        await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS "ix_document_uploads__user_id_file_hash" ON "document_uploads" ("user_id", "file_hash")`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE "document_uploads"`);
    }
}
exports.AddDocumentUploads1790909728060 = AddDocumentUploads1790909728060;
