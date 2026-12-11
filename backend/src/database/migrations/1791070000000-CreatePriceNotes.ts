import { MigrationInterface, QueryRunner } from 'typeorm';

/** Prices the user noted without buying, compared next to real purchases. */
export class CreatePriceNotes1791070000000 implements MigrationInterface {
  name = 'CreatePriceNotes1791070000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS "price_notes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "product" character varying(200) NOT NULL, "price" numeric(19,4) NOT NULL, "quantity" numeric(10,4) NOT NULL DEFAULT 1, "unit" character varying(40), "merchant" character varying(255), "location" character varying(255), "icon" character varying(40), "category" character varying(100), "noted_on" date NOT NULL, CONSTRAINT "ck_price_notes__2k6nw4" CHECK ("price" >= 0), CONSTRAINT "pk_price_notes__id" PRIMARY KEY ("id"), CONSTRAINT "fk_price_notes__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "ix_price_notes__user_id_noted_on" ON "price_notes" ("user_id", "noted_on")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "price_notes"`);
  }
}
