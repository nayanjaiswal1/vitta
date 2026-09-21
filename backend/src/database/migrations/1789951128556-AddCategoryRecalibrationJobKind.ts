import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCategoryRecalibrationJobKind1789951128556 implements MigrationInterface {
  name = 'AddCategoryRecalibrationJobKind1789951128556';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."job_kind" ADD VALUE IF NOT EXISTS 'category_recalibration'`,
    );
  }

  public async down(): Promise<void> {
    // Postgres cannot drop a single value from an enum type in place — doing so requires
    // recreating the type and reassigning every dependent column. Since this migration only
    // adds a value (never removes or repurposes one), the safe/no-op path is to leave the
    // enum as-is; no job ever gets created with this kind once the value is unused.
  }
}
