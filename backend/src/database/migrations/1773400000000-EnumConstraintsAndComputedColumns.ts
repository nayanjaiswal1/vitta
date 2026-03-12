import { MigrationInterface, QueryRunner } from 'typeorm';

// Disable transaction wrapping for this migration since it uses CREATE INDEX CONCURRENTLY
export class EnumConstraintsAndComputedColumns1773400000000 implements MigrationInterface {
  name = 'EnumConstraintsAndComputedColumns1773400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ============================================================
    // TASK 1: Add Enum CHECK Constraints (INTY-03)
    // ============================================================

    // 1.2 Add CHECK constraint on transaction.type
    await queryRunner.query(`
      ALTER TABLE "transactions" 
      DROP CONSTRAINT IF EXISTS "chk_transactions_type_valid"
    `);
    await queryRunner.query(`
      ALTER TABLE "transactions" 
      ADD CONSTRAINT "chk_transactions_type_valid" 
      CHECK (type IN ('income', 'expense', 'transfer', 'lend', 'borrow', 'group'))
    `);

    // 1.3 Add CHECK constraint on transaction.direction
    await queryRunner.query(`
      ALTER TABLE "transactions" 
      DROP CONSTRAINT IF EXISTS "chk_transactions_direction_valid"
    `);
    await queryRunner.query(`
      ALTER TABLE "transactions" 
      ADD CONSTRAINT "chk_transactions_direction_valid" 
      CHECK (direction IN ('income', 'expense', 'transfer'))
    `);

    // 1.4 Add CHECK constraint on account.type
    await queryRunner.query(`
      ALTER TABLE "accounts" 
      DROP CONSTRAINT IF EXISTS "chk_accounts_type_valid"
    `);
    await queryRunner.query(`
      ALTER TABLE "accounts" 
      ADD CONSTRAINT "chk_accounts_type_valid" 
      CHECK (type IN ('bank', 'wallet', 'cash', 'card', 'investment', 'other'))
    `);

    // 1.5 Add CHECK constraint on subscription.status
    await queryRunner.query(`
      ALTER TABLE "subscriptions" 
      DROP CONSTRAINT IF EXISTS "chk_subscriptions_status_valid"
    `);
    await queryRunner.query(`
      ALTER TABLE "subscriptions" 
      ADD CONSTRAINT "chk_subscriptions_status_valid" 
      CHECK (status IN ('active', 'canceled', 'expired', 'past_due', 'trialing'))
    `);

    // 1.6 Add CHECK constraint on budget.period
    await queryRunner.query(`
      ALTER TABLE "budgets" 
      DROP CONSTRAINT IF EXISTS "chk_budgets_period_valid"
    `);
    await queryRunner.query(`
      ALTER TABLE "budgets" 
      ADD CONSTRAINT "chk_budgets_period_valid" 
      CHECK (period IN ('weekly', 'monthly', 'quarterly', 'yearly', 'custom'))
    `);

    // ============================================================
    // TASK 2: Verify/Add Computed Columns (INTY-04)
    // ============================================================

    // 2.3 Add category.path column (hierarchy path for quick lookups)
    // This stores the full path from root to current category (e.g., "Food/Groceries/Supermarket")
    await queryRunner.query(`
      ALTER TABLE "categories" 
      ADD COLUMN IF NOT EXISTS "path" TEXT
    `);

    // Create trigger function to maintain category.path
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION update_category_path()
      RETURNS TRIGGER AS $$
      BEGIN
        IF NEW."parentId" IS NULL THEN
          NEW."path" = NEW.name;
        ELSE
          SELECT COALESCE(p.path || '/' || NEW.name, NEW.name)
          INTO NEW."path"
          FROM "categories" p
          WHERE p.id = NEW."parentId";
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);

    // Create trigger to update path on category insert/update
    await queryRunner.query(`
      DROP TRIGGER IF EXISTS "trg_category_path_update" ON "categories"
    `);
    await queryRunner.query(`
      CREATE TRIGGER "trg_category_path_update"
      BEFORE INSERT OR UPDATE OF name, "parentId" ON "categories"
      FOR EACH ROW
      EXECUTE FUNCTION update_category_path()
    `);

    // 2.2 Add computed account.balance with trigger
    // First, add a computed column for balance (as a materialized view approach)
    // We'll add a generated column using a trigger
    await queryRunner.query(`
      ALTER TABLE "accounts" 
      ADD COLUMN IF NOT EXISTS "computedBalance" DECIMAL(15,2)
    `);

    // Create function to compute account balance from transactions
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION compute_account_balance(p_accountId UUID)
      RETURNS DECIMAL(15,2) AS $$
      DECLARE
        balance DECIMAL(15,2) := 0;
      BEGIN
        SELECT COALESCE(SUM(
          CASE 
            WHEN t.direction = 'income' THEN t.amount
            WHEN t.direction = 'expense' THEN -t.amount
            ELSE 0
          END
        ), 0)
        INTO balance
        FROM "transactions" t
        WHERE t."accountId" = p_accountId
          AND t."isDeleted" = false;

        RETURN balance;
      END;
      $$ LANGUAGE plpgsql
    `);

    // Create trigger function to maintain computed balance
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION maintain_account_balance()
      RETURNS TRIGGER AS $$
      BEGIN
        IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
          NEW."computedBalance" = compute_account_balance(NEW.id);
        ELSIF TG_OP = 'DELETE' THEN
          -- Update the account that had the transaction
          UPDATE "accounts" 
          SET "computedBalance" = compute_account_balance(OLD.id)
          WHERE id = OLD."accountId";
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);

    // Create trigger on transaction changes
    await queryRunner.query(`
      DROP TRIGGER IF EXISTS "trg_account_balance_update" ON "transactions"
    `);
    await queryRunner.query(`
      CREATE TRIGGER "trg_account_balance_update"
      AFTER INSERT OR UPDATE OR DELETE ON "transactions"
      FOR EACH ROW
      EXECUTE FUNCTION maintain_account_balance()
    `);

    // Initialize existing account balances
    await queryRunner.query(`
      UPDATE "accounts" a
      SET "computedBalance" = compute_account_balance(a.id)
    `);

    // Also update the main balance column to match (for backward compatibility)
    // Note: This is optional - existing data may need migration
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop triggers
    await queryRunner.query(`DROP TRIGGER IF EXISTS "trg_category_path_update" ON "categories"`);
    await queryRunner.query(
      `DROP TRIGGER IF EXISTS "trg_account_balance_update" ON "transactions"`,
    );

    // Drop functions
    await queryRunner.query(`DROP FUNCTION IF EXISTS update_category_path()`);
    await queryRunner.query(`DROP FUNCTION IF EXISTS maintain_account_balance()`);
    await queryRunner.query(`DROP FUNCTION IF EXISTS compute_account_balance(UUID)`);

    // Drop computed columns
    await queryRunner.query(`ALTER TABLE "accounts" DROP COLUMN IF EXISTS "computedBalance"`);
    await queryRunner.query(`ALTER TABLE "categories" DROP COLUMN IF EXISTS "path"`);

    // Drop CHECK constraints
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT IF EXISTS "chk_transactions_type_valid"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT IF EXISTS "chk_transactions_direction_valid"`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP CONSTRAINT IF EXISTS "chk_accounts_type_valid"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" DROP CONSTRAINT IF EXISTS "chk_subscriptions_status_valid"`,
    );
    await queryRunner.query(
      `ALTER TABLE "budgets" DROP CONSTRAINT IF EXISTS "chk_budgets_period_valid"`,
    );
  }
}
