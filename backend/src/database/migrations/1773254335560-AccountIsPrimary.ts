import { MigrationInterface, QueryRunner } from 'typeorm';

export class AccountIsPrimary1773254335560 implements MigrationInterface {
  name = 'AccountIsPrimary1773254335560';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_phone_verifications_phone_type"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_phone_verifications_expires"`);
    await queryRunner.query(`CREATE TYPE "public"."expenses_status_enum" AS ENUM('confirmed')`);
    await queryRunner.query(
      `CREATE TABLE "expenses" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "transactionId" uuid NOT NULL, "accountId" uuid NOT NULL, "documentRequestId" uuid NOT NULL, "documentResponseId" uuid, "merchantName" character varying, "invoiceNumber" character varying, "description" character varying, "lineItemIndex" integer, "amount" numeric(15,2) NOT NULL, "currency" character varying NOT NULL DEFAULT 'USD', "expenseDate" date NOT NULL, "status" "public"."expenses_status_enum" NOT NULL DEFAULT 'confirmed', "metadata" jsonb, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_94c3ceb17e3140abc9282c20610" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f1728b7ae26a61b0e695217ff1" ON "expenses" ("transactionId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a6f4f012781091a7f5d7332522" ON "expenses" ("userId", "documentRequestId") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."document_processing_reviews_status_enum" AS ENUM('pending', 'resolved')`,
    );
    await queryRunner.query(
      `CREATE TABLE "document_processing_reviews" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "requestId" uuid NOT NULL, "responseId" uuid NOT NULL, "userId" character varying NOT NULL, "status" "public"."document_processing_reviews_status_enum" NOT NULL DEFAULT 'pending', "reason" text NOT NULL, "priority" character varying, "resolutionNotes" character varying, "resolvedByUserId" character varying, "resolvedAt" TIMESTAMP, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_903159ae89220819d2fba5695e7" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f1a276b1596eab4d355fd37dc0" ON "document_processing_reviews" ("userId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9b181066502523ba388e35ad3b" ON "document_processing_reviews" ("responseId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b630cb82de9c73c4b78b6d18a1" ON "document_processing_reviews" ("requestId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_responses" ADD "documentSummary" jsonb`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_responses" ADD "fieldProvenance" jsonb`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_responses" ADD "reviewRequired" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_requests" ADD "fileHash" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_requests" ADD "isDeleted" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(`ALTER TABLE "document_processing_requests" ADD "deletedAt" TIMESTAMP`);
    await queryRunner.query(
      `ALTER TYPE "public"."transaction_status" RENAME TO "transaction_status_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."transactions_status_enum" AS ENUM('draft', 'pending_review', 'confirmed', 'settled', 'cancelled')`,
    );
    await queryRunner.query(`ALTER TABLE "transactions" ALTER COLUMN "status" DROP DEFAULT`);
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "status" TYPE "public"."transactions_status_enum" USING "status"::"text"::"public"."transactions_status_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "status" SET DEFAULT 'confirmed'`,
    );
    await queryRunner.query(`DROP TYPE "public"."transaction_status_old"`);
    await queryRunner.query(
      `ALTER TYPE "public"."transaction_scope" RENAME TO "transaction_scope_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."transactions_scope_enum" AS ENUM('personal', 'shared', 'group', 'family', 'lend', 'borrow')`,
    );
    await queryRunner.query(`ALTER TABLE "transactions" ALTER COLUMN "scope" DROP DEFAULT`);
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "scope" TYPE "public"."transactions_scope_enum" USING "scope"::"text"::"public"."transactions_scope_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "scope" SET DEFAULT 'personal'`,
    );
    await queryRunner.query(`DROP TYPE "public"."transaction_scope_old"`);
    await queryRunner.query(
      `ALTER TYPE "public"."transaction_direction" RENAME TO "transaction_direction_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."transactions_direction_enum" AS ENUM('income', 'expense', 'transfer')`,
    );
    await queryRunner.query(`ALTER TABLE "transactions" ALTER COLUMN "direction" DROP DEFAULT`);
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "direction" TYPE "public"."transactions_direction_enum" USING "direction"::"text"::"public"."transactions_direction_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "direction" SET DEFAULT 'expense'`,
    );
    await queryRunner.query(`DROP TYPE "public"."transaction_direction_old"`);
    await queryRunner.query(`ALTER TYPE "public"."payment_mode" RENAME TO "payment_mode_old"`);
    await queryRunner.query(
      `CREATE TYPE "public"."transactions_paymentmode_enum" AS ENUM('cash', 'card', 'bank_transfer', 'check', 'digital_wallet', 'other')`,
    );
    await queryRunner.query(`ALTER TABLE "transactions" ALTER COLUMN "paymentMode" DROP DEFAULT`);
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "paymentMode" TYPE "public"."transactions_paymentmode_enum" USING "paymentMode"::"text"::"public"."transactions_paymentmode_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "paymentMode" SET DEFAULT 'other'`,
    );
    await queryRunner.query(`DROP TYPE "public"."payment_mode_old"`);
    await queryRunner.query(
      `ALTER TABLE "phone_verifications" ADD CONSTRAINT "PK_11ef2c1c5ed828b9636472db666" PRIMARY KEY ("id")`,
    );
    await queryRunner.query(`ALTER TABLE "phone_verifications" DROP COLUMN "type"`);
    await queryRunner.query(
      `CREATE TYPE "public"."phone_verifications_type_enum" AS ENUM('login', 'verification')`,
    );
    await queryRunner.query(
      `ALTER TABLE "phone_verifications" ADD "type" "public"."phone_verifications_type_enum" NOT NULL`,
    );
    await queryRunner.query(`ALTER TABLE "phone_verifications" DROP COLUMN "userId"`);
    await queryRunner.query(`ALTER TABLE "phone_verifications" ADD "userId" character varying`);
    await queryRunner.query(
      `CREATE INDEX "IDX_ef69e45d23cab6bf77e7540c92" ON "document_processing_requests" ("userId", "isDeleted", "createdAt") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_1527adad92a0b7c348a78daa09" ON "document_processing_requests" ("userId", "fileHash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3d6406111172bc6b6d411fc83e" ON "phone_verifications" ("expiresAt") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c593f6d8ddce9cdba848299a16" ON "phone_verifications" ("phone", "type") `,
    );
    await queryRunner.query(
      `ALTER TABLE "expenses" ADD CONSTRAINT "FK_3d211de716f0f14ea7a8a4b1f2c" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "expenses" ADD CONSTRAINT "FK_f1728b7ae26a61b0e695217ff16" FOREIGN KEY ("transactionId") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "expenses" ADD CONSTRAINT "FK_0877e9901d5296c2e7c7f59b018" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "expenses" ADD CONSTRAINT "FK_2941972b54dc1129a0fcb67a4f5" FOREIGN KEY ("documentRequestId") REFERENCES "document_processing_requests"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "expenses" ADD CONSTRAINT "FK_0ccbf339c52f7f4a99286829e45" FOREIGN KEY ("documentResponseId") REFERENCES "document_processing_responses"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_reviews" ADD CONSTRAINT "FK_b630cb82de9c73c4b78b6d18a12" FOREIGN KEY ("requestId") REFERENCES "document_processing_requests"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_reviews" ADD CONSTRAINT "FK_9b181066502523ba388e35ad3bc" FOREIGN KEY ("responseId") REFERENCES "document_processing_responses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "document_processing_reviews" DROP CONSTRAINT "FK_9b181066502523ba388e35ad3bc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_reviews" DROP CONSTRAINT "FK_b630cb82de9c73c4b78b6d18a12"`,
    );
    await queryRunner.query(
      `ALTER TABLE "expenses" DROP CONSTRAINT "FK_0ccbf339c52f7f4a99286829e45"`,
    );
    await queryRunner.query(
      `ALTER TABLE "expenses" DROP CONSTRAINT "FK_2941972b54dc1129a0fcb67a4f5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "expenses" DROP CONSTRAINT "FK_0877e9901d5296c2e7c7f59b018"`,
    );
    await queryRunner.query(
      `ALTER TABLE "expenses" DROP CONSTRAINT "FK_f1728b7ae26a61b0e695217ff16"`,
    );
    await queryRunner.query(
      `ALTER TABLE "expenses" DROP CONSTRAINT "FK_3d211de716f0f14ea7a8a4b1f2c"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_c593f6d8ddce9cdba848299a16"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_3d6406111172bc6b6d411fc83e"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_1527adad92a0b7c348a78daa09"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_ef69e45d23cab6bf77e7540c92"`);
    await queryRunner.query(`ALTER TABLE "phone_verifications" DROP COLUMN "userId"`);
    await queryRunner.query(`ALTER TABLE "phone_verifications" ADD "userId" uuid`);
    await queryRunner.query(`ALTER TABLE "phone_verifications" DROP COLUMN "type"`);
    await queryRunner.query(`DROP TYPE "public"."phone_verifications_type_enum"`);
    await queryRunner.query(
      `ALTER TABLE "phone_verifications" ADD "type" character varying NOT NULL DEFAULT 'verification'`,
    );
    await queryRunner.query(
      `ALTER TABLE "phone_verifications" DROP CONSTRAINT "PK_11ef2c1c5ed828b9636472db666"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."payment_mode_old" AS ENUM('cash', 'card', 'bank_transfer', 'check', 'digital_wallet', 'other')`,
    );
    await queryRunner.query(`ALTER TABLE "transactions" ALTER COLUMN "paymentMode" DROP DEFAULT`);
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "paymentMode" TYPE "public"."payment_mode_old" USING "paymentMode"::"text"::"public"."payment_mode_old"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "paymentMode" SET DEFAULT 'other'`,
    );
    await queryRunner.query(`DROP TYPE "public"."transactions_paymentmode_enum"`);
    await queryRunner.query(`ALTER TYPE "public"."payment_mode_old" RENAME TO "payment_mode"`);
    await queryRunner.query(
      `CREATE TYPE "public"."transaction_direction_old" AS ENUM('income', 'expense', 'transfer')`,
    );
    await queryRunner.query(`ALTER TABLE "transactions" ALTER COLUMN "direction" DROP DEFAULT`);
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "direction" TYPE "public"."transaction_direction_old" USING "direction"::"text"::"public"."transaction_direction_old"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "direction" SET DEFAULT 'expense'`,
    );
    await queryRunner.query(`DROP TYPE "public"."transactions_direction_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."transaction_direction_old" RENAME TO "transaction_direction"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."transaction_scope_old" AS ENUM('personal', 'shared', 'group', 'family', 'lend', 'borrow')`,
    );
    await queryRunner.query(`ALTER TABLE "transactions" ALTER COLUMN "scope" DROP DEFAULT`);
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "scope" TYPE "public"."transaction_scope_old" USING "scope"::"text"::"public"."transaction_scope_old"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "scope" SET DEFAULT 'personal'`,
    );
    await queryRunner.query(`DROP TYPE "public"."transactions_scope_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."transaction_scope_old" RENAME TO "transaction_scope"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."transaction_status_old" AS ENUM('draft', 'pending_review', 'confirmed', 'settled', 'cancelled')`,
    );
    await queryRunner.query(`ALTER TABLE "transactions" ALTER COLUMN "status" DROP DEFAULT`);
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "status" TYPE "public"."transaction_status_old" USING "status"::"text"::"public"."transaction_status_old"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ALTER COLUMN "status" SET DEFAULT 'confirmed'`,
    );
    await queryRunner.query(`DROP TYPE "public"."transactions_status_enum"`);
    await queryRunner.query(
      `ALTER TYPE "public"."transaction_status_old" RENAME TO "transaction_status"`,
    );
    await queryRunner.query(`ALTER TABLE "document_processing_requests" DROP COLUMN "deletedAt"`);
    await queryRunner.query(`ALTER TABLE "document_processing_requests" DROP COLUMN "isDeleted"`);
    await queryRunner.query(`ALTER TABLE "document_processing_requests" DROP COLUMN "fileHash"`);
    await queryRunner.query(
      `ALTER TABLE "document_processing_responses" DROP COLUMN "reviewRequired"`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_responses" DROP COLUMN "fieldProvenance"`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_responses" DROP COLUMN "documentSummary"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_b630cb82de9c73c4b78b6d18a1"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_9b181066502523ba388e35ad3b"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_f1a276b1596eab4d355fd37dc0"`);
    await queryRunner.query(`DROP TABLE "document_processing_reviews"`);
    await queryRunner.query(`DROP TYPE "public"."document_processing_reviews_status_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_a6f4f012781091a7f5d7332522"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_f1728b7ae26a61b0e695217ff1"`);
    await queryRunner.query(`DROP TABLE "expenses"`);
    await queryRunner.query(`DROP TYPE "public"."expenses_status_enum"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_phone_verifications_expires" ON "phone_verifications" ("expiresAt") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_phone_verifications_phone_type" ON "phone_verifications" ("phone", "type") `,
    );
  }
}
