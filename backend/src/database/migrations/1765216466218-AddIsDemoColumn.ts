import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddIsDemoColumn1765216466218 implements MigrationInterface {
  name = 'AddIsDemoColumn1765216466218';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."invitations_status_enum" AS ENUM('pending', 'accepted', 'expired', 'cancelled')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."invitations_type_enum" AS ENUM('lend_borrow', 'group_expense', 'app_invite')`,
    );
    await queryRunner.query(
      `CREATE TABLE "invitations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "invitedBy" uuid NOT NULL, "email" character varying NOT NULL, "phone" character varying, "invitedName" character varying, "status" "public"."invitations_status_enum" NOT NULL DEFAULT 'pending', "type" "public"."invitations_type_enum" NOT NULL, "metadata" jsonb, "acceptedAt" TIMESTAMP, "acceptedUserId" uuid, "expiresAt" TIMESTAMP, "message" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_5dec98cfdfd562e4ad3648bbb07" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_2559844f02f1dd8f715a1d4742" ON "invitations" ("invitedBy", "status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_97ab59cb592c7cec109741b592" ON "invitations" ("email") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."user_connections_status_enum" AS ENUM('pending', 'accepted', 'rejected', 'blocked')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."user_connections_type_enum" AS ENUM('friend', 'lend_borrow', 'group_member')`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_connections" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "connectedUserId" uuid NOT NULL, "status" "public"."user_connections_status_enum" NOT NULL DEFAULT 'pending', "type" "public"."user_connections_type_enum" NOT NULL DEFAULT 'friend', "message" text, "acceptedAt" TIMESTAMP, "rejectedAt" TIMESTAMP, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_ba2d7906cf6c6251ec5835a6dbd" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_06afa5b303501e5afc5bfdacef" ON "user_connections" ("userId", "status") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ab3f60f8ddfae2ab96fc33dab8" ON "user_connections" ("userId", "connectedUserId") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."transaction_patterns_suggestedtype_enum" AS ENUM('income', 'expense', 'transfer', 'lend', 'borrow', 'group')`,
    );
    await queryRunner.query(
      `CREATE TABLE "transaction_patterns" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "description" text NOT NULL, "merchantName" character varying, "keywords" text, "suggestedType" "public"."transaction_patterns_suggestedtype_enum" NOT NULL, "suggestedCategoryId" character varying, "suggestedAccountId" character varying, "suggestedTagIds" text, "averageAmount" numeric(15,2), "lastAmount" numeric(15,2), "suggestedLocation" character varying, "suggestedNotes" text, "usageCount" integer NOT NULL DEFAULT '1', "lastUsedAt" TIMESTAMP NOT NULL, "firstUsedAt" TIMESTAMP NOT NULL, "confidence" integer NOT NULL DEFAULT '50', "isAutoLearned" boolean NOT NULL DEFAULT true, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_50bbae3345578fdea53ff9bc15e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_7741fd700f72bfa24a18b51470" ON "transaction_patterns" ("userId", "usageCount") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_766a09ce32c39b6a390ab8612c" ON "transaction_patterns" ("userId", "merchantName") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d2e9daf5298d19283626d4cd8e" ON "transaction_patterns" ("userId", "description") `,
    );
    await queryRunner.query(`ALTER TABLE "lend_borrow" ADD "linkedUserId" uuid`);
    await queryRunner.query(
      `ALTER TABLE "lend_borrow" ADD "isPlaceholder" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(`ALTER TABLE "lend_borrow" ADD "invitationId" uuid`);
    await queryRunner.query(`ALTER TABLE "users" ADD "isDemo" boolean NOT NULL DEFAULT false`);
    await queryRunner.query(
      `CREATE INDEX "IDX_13f3896393ae3bb57763707690" ON "lend_borrow" ("userId", "status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0db2d9cdd05572837eef765815" ON "lend_borrow" ("userId", "linkedUserId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "invitations" ADD CONSTRAINT "FK_b6c9f56adddc26272a8d8643f59" FOREIGN KEY ("invitedBy") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "invitations" ADD CONSTRAINT "FK_99eda4173251f598557dd892007" FOREIGN KEY ("acceptedUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "lend_borrow" ADD CONSTRAINT "FK_faee6bf7cb8c3c20858449fe66e" FOREIGN KEY ("linkedUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "lend_borrow" ADD CONSTRAINT "FK_8fba14d78f92541c42b88a265f6" FOREIGN KEY ("invitationId") REFERENCES "invitations"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_connections" ADD CONSTRAINT "FK_e15665f9faea00715e8bb49e715" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_connections" ADD CONSTRAINT "FK_559fcf08690c0669ff1d14094ca" FOREIGN KEY ("connectedUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_patterns" ADD CONSTRAINT "FK_d2fe7322db4a608eda84a6ae6b8" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "transaction_patterns" DROP CONSTRAINT "FK_d2fe7322db4a608eda84a6ae6b8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_connections" DROP CONSTRAINT "FK_559fcf08690c0669ff1d14094ca"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_connections" DROP CONSTRAINT "FK_e15665f9faea00715e8bb49e715"`,
    );
    await queryRunner.query(
      `ALTER TABLE "lend_borrow" DROP CONSTRAINT "FK_8fba14d78f92541c42b88a265f6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "lend_borrow" DROP CONSTRAINT "FK_faee6bf7cb8c3c20858449fe66e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invitations" DROP CONSTRAINT "FK_99eda4173251f598557dd892007"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invitations" DROP CONSTRAINT "FK_b6c9f56adddc26272a8d8643f59"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_0db2d9cdd05572837eef765815"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_13f3896393ae3bb57763707690"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "isDemo"`);
    await queryRunner.query(`ALTER TABLE "lend_borrow" DROP COLUMN "invitationId"`);
    await queryRunner.query(`ALTER TABLE "lend_borrow" DROP COLUMN "isPlaceholder"`);
    await queryRunner.query(`ALTER TABLE "lend_borrow" DROP COLUMN "linkedUserId"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_d2e9daf5298d19283626d4cd8e"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_766a09ce32c39b6a390ab8612c"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_7741fd700f72bfa24a18b51470"`);
    await queryRunner.query(`DROP TABLE "transaction_patterns"`);
    await queryRunner.query(`DROP TYPE "public"."transaction_patterns_suggestedtype_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_ab3f60f8ddfae2ab96fc33dab8"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_06afa5b303501e5afc5bfdacef"`);
    await queryRunner.query(`DROP TABLE "user_connections"`);
    await queryRunner.query(`DROP TYPE "public"."user_connections_type_enum"`);
    await queryRunner.query(`DROP TYPE "public"."user_connections_status_enum"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_97ab59cb592c7cec109741b592"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_2559844f02f1dd8f715a1d4742"`);
    await queryRunner.query(`DROP TABLE "invitations"`);
    await queryRunner.query(`DROP TYPE "public"."invitations_type_enum"`);
    await queryRunner.query(`DROP TYPE "public"."invitations_status_enum"`);
  }
}
