import { MigrationInterface, QueryRunner } from 'typeorm';

/** Generic, revertible history of batch data changes (statement uploads, bulk edits, ...). */
export class AddChangeSets1790793683513 implements MigrationInterface {
  name = 'AddChangeSets1790793683513';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS "change_sets" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "source" character varying(40) NOT NULL, "label" character varying(255) NOT NULL, "summary" jsonb NOT NULL DEFAULT '{}'::jsonb, "changes" jsonb NOT NULL DEFAULT '[]'::jsonb, "reverted_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "pk_change_sets__id" PRIMARY KEY ("id"), CONSTRAINT "fk_change_sets__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "ix_change_sets__user_id_created_at" ON "change_sets" ("user_id", "created_at")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "change_sets"`);
  }
}
