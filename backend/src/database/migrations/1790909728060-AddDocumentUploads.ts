import { MigrationInterface, QueryRunner } from 'typeorm';

/** Files read by "AI sync & edit → Upload files", with what was extracted from each. */
export class AddDocumentUploads1790909728060 implements MigrationInterface {
  name = 'AddDocumentUploads1790909728060';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS "document_uploads" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "file_name" character varying(255) NOT NULL, "file_hash" character varying(64) NOT NULL, "mime_type" character varying(120) NOT NULL, "size_bytes" integer NOT NULL, "status" character varying(20) NOT NULL, "error" text, "statements" jsonb NOT NULL DEFAULT '[]'::jsonb, CONSTRAINT "pk_document_uploads__id" PRIMARY KEY ("id"), CONSTRAINT "fk_document_uploads__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "ix_document_uploads__user_id_created_at" ON "document_uploads" ("user_id", "created_at")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "ix_document_uploads__user_id_file_hash" ON "document_uploads" ("user_id", "file_hash")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "document_uploads"`);
  }
}
