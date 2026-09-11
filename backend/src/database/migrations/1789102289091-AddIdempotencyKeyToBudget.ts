import { MigrationInterface, QueryRunner } from "typeorm";

export class AddIdempotencyKeyToBudget1789102289091 implements MigrationInterface {
    name = 'AddIdempotencyKeyToBudget1789102289091'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "budgets" ADD "idempotency_key" character varying(120)`);
        await queryRunner.query(`CREATE UNIQUE INDEX "ix_budgets__user_id_idempotency_key__partial" ON "budgets" ("user_id", "idempotency_key") WHERE "idempotency_key" IS NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."ix_budgets__user_id_idempotency_key__partial"`);
        await queryRunner.query(`ALTER TABLE "budgets" DROP COLUMN "idempotency_key"`);
    }

}
