import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddExpensesTable1772900000000 implements MigrationInterface {
  name = 'AddExpensesTable1772900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE "public"."expenses_status_enum" AS ENUM('confirmed')`);
    await queryRunner.query(`
      CREATE TABLE "expenses" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "transactionId" uuid NOT NULL,
        "accountId" uuid NOT NULL,
        "documentRequestId" uuid NOT NULL,
        "documentResponseId" uuid,
        "merchantName" character varying,
        "invoiceNumber" character varying,
        "description" character varying,
        "lineItemIndex" integer,
        "amount" numeric(15,2) NOT NULL,
        "currency" character varying NOT NULL DEFAULT 'USD',
        "expenseDate" date NOT NULL,
        "status" "public"."expenses_status_enum" NOT NULL DEFAULT 'confirmed',
        "metadata" jsonb,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_expenses_id" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_expenses_user_document" ON "expenses" ("userId", "documentRequestId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_expenses_transaction" ON "expenses" ("transactionId")`,
    );
    await queryRunner.query(`
      ALTER TABLE "expenses"
      ADD CONSTRAINT "FK_expenses_user"
      FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "expenses"
      ADD CONSTRAINT "FK_expenses_transaction"
      FOREIGN KEY ("transactionId") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "expenses"
      ADD CONSTRAINT "FK_expenses_account"
      FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "expenses"
      ADD CONSTRAINT "FK_expenses_document_request"
      FOREIGN KEY ("documentRequestId") REFERENCES "document_processing_requests"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "expenses"
      ADD CONSTRAINT "FK_expenses_document_response"
      FOREIGN KEY ("documentResponseId") REFERENCES "document_processing_responses"("id") ON DELETE SET NULL ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "expenses" DROP CONSTRAINT "FK_expenses_document_response"`,
    );
    await queryRunner.query(
      `ALTER TABLE "expenses" DROP CONSTRAINT "FK_expenses_document_request"`,
    );
    await queryRunner.query(`ALTER TABLE "expenses" DROP CONSTRAINT "FK_expenses_account"`);
    await queryRunner.query(`ALTER TABLE "expenses" DROP CONSTRAINT "FK_expenses_transaction"`);
    await queryRunner.query(`ALTER TABLE "expenses" DROP CONSTRAINT "FK_expenses_user"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_expenses_transaction"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_expenses_user_document"`);
    await queryRunner.query(`DROP TABLE "expenses"`);
    await queryRunner.query(`DROP TYPE "public"."expenses_status_enum"`);
  }
}
