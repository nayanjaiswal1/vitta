import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Budget wizards stored names like "Rent - Sep 2026"; the month is already the budget's period,
 * so the suffix only repeated in every list and chart.
 */
export class StripBudgetNameMonth1791020000000 implements MigrationInterface {
  name = 'StripBudgetNameMonth1791020000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "budgets" SET "name" = regexp_replace("name", ' - [A-Z][a-z]{2} [0-9]{4}$', '') WHERE "name" ~ ' - [A-Z][a-z]{2} [0-9]{4}$'`,
    );
  }

  public async down(): Promise<void> {
    // The removed suffix can't be reconstructed reliably.
  }
}
