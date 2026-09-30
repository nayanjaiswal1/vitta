import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * A refund/cashback is stored as an expense with a negative amount, so it nets out of spending
 * (category totals, budgets) instead of inflating income. Relaxes `amount >= 0` to allow that
 * for expenses only.
 */
export class AllowNegativeExpenseAmount1790783192983 implements MigrationInterface {
  name = 'AllowNegativeExpenseAmount1790783192983';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // The old check's generated name differs between the squashed schema and legacy (pre-squash)
    // databases, so find it by its definition rather than by name.
    await queryRunner.query(`
            DO $$
            DECLARE c record;
            BEGIN
                FOR c IN
                    SELECT conname FROM pg_constraint
                    WHERE conrelid = '"transactions"'::regclass AND contype = 'c'
                      AND pg_get_constraintdef(oid) ~ '^CHECK \\(\\(amount >= \\(0\\)::numeric\\)\\)$'
                LOOP
                    EXECUTE format('ALTER TABLE "transactions" DROP CONSTRAINT %I', c.conname);
                END LOOP;
            END $$`);
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "ck_transactions__r5tp37" CHECK ("amount" >= 0 OR "type" = 'expense')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Fails if refunds (negative expenses) exist — convert or delete them first.
    await queryRunner.query(`ALTER TABLE "transactions" DROP CONSTRAINT "ck_transactions__r5tp37"`);
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "ck_transactions__yms56h" CHECK ("amount" >= 0)`,
    );
  }
}
