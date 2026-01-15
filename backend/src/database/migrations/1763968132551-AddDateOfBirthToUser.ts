import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDateOfBirthToUser1763968132551 implements MigrationInterface {
  name = 'AddDateOfBirthToUser1763968132551';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "document_processing_requests" DROP CONSTRAINT "FK_doc_proc_req_userId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_requests" DROP CONSTRAINT "FK_doc_proc_req_originalRequestId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_responses" DROP CONSTRAINT "FK_doc_proc_resp_requestId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_conversations" DROP CONSTRAINT "FK_chat_conversations_user"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_messages" DROP CONSTRAINT "FK_chat_messages_conversation"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_doc_proc_req_userId_createdAt"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_doc_proc_req_provider_status"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_doc_proc_req_originalRequestId"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_doc_proc_resp_requestId"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_doc_proc_resp_provider_createdAt"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_doc_proc_resp_wasEdited"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_chat_conversations_user_id"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_chat_conversations_last_message_at"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_chat_messages_conversation_created"`);
    await queryRunner.query(`ALTER TABLE "chat_messages" DROP CONSTRAINT "CHK_chat_messages_role"`);
    await queryRunner.query(
      `CREATE TABLE "bank_statement_training_data" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "documentRequestId" uuid, "rawPdfText" text NOT NULL, "extractedTables" jsonb, "pdfMetadata" jsonb, "extractionMethod" text, "aiExtractedData" jsonb, "aiConfidence" double precision, "userCorrectedData" jsonb, "correctedFields" jsonb, "wasEdited" boolean NOT NULL DEFAULT false, "editedAt" TIMESTAMP, "bankName" character varying(255), "statementFormat" character varying(100), "statementStartDate" date, "statementEndDate" date, "accountNumber" character varying(255), "overallConfidence" double precision NOT NULL DEFAULT '0', "isValidForTraining" boolean NOT NULL DEFAULT false, "trainingWeight" double precision NOT NULL DEFAULT '1', "qualityLevel" character varying(50), "processingTimeMs" integer, "tokensUsed" integer, "processingCost" numeric(10,4), "userConsentedToTraining" boolean NOT NULL DEFAULT true, "dataAnonymized" boolean NOT NULL DEFAULT false, "transactionCount" integer, "correctTransactionCount" integer, "extractionAccuracy" double precision, "extractionErrors" text, "parserNotes" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_e194979aa06d67f795426a611d4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`ALTER TABLE "users" ADD "dateOfBirth" date`);
    await queryRunner.query(
      `ALTER TABLE "document_processing_responses" ADD "createdAt" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_responses" ADD "updatedAt" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(`ALTER TABLE "chat_messages" DROP COLUMN "role"`);
    await queryRunner.query(
      `CREATE TYPE "public"."chat_messages_role_enum" AS ENUM('user', 'assistant', 'system')`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_messages" ADD "role" "public"."chat_messages_role_enum" NOT NULL DEFAULT 'user'`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_179220b0e1e3e7482d3b15d27b" ON "document_processing_requests" ("provider", "status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_112624ea4e3982a9bebb97fb0b" ON "document_processing_requests" ("userId", "createdAt") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_37670a78f33fa540e31f775efb" ON "document_processing_responses" ("provider", "createdAt") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3c28e2b4fcd5adef13fefa3026" ON "document_processing_responses" ("requestId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_bdfd8165e694fe9d3ce4140c87" ON "chat_messages" ("conversation_id", "created_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_requests" ADD CONSTRAINT "FK_49112e7652f37170ac8c0559e74" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_requests" ADD CONSTRAINT "FK_b01ca03c891be2644ade976d259" FOREIGN KEY ("originalRequestId") REFERENCES "document_processing_requests"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_responses" ADD CONSTRAINT "FK_3c28e2b4fcd5adef13fefa3026b" FOREIGN KEY ("requestId") REFERENCES "document_processing_requests"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_conversations" ADD CONSTRAINT "FK_7f9e5689ad3d7f45172fc156fbf" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_messages" ADD CONSTRAINT "FK_3d623662d4ee1219b23cf61e649" FOREIGN KEY ("conversation_id") REFERENCES "chat_conversations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "bank_statement_training_data" ADD CONSTRAINT "FK_de3480442beea4c30a78981d9f4" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "bank_statement_training_data" ADD CONSTRAINT "FK_36a7ff0be3870fbaf1ebcb49c91" FOREIGN KEY ("documentRequestId") REFERENCES "document_processing_requests"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bank_statement_training_data" DROP CONSTRAINT "FK_36a7ff0be3870fbaf1ebcb49c91"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bank_statement_training_data" DROP CONSTRAINT "FK_de3480442beea4c30a78981d9f4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_messages" DROP CONSTRAINT "FK_3d623662d4ee1219b23cf61e649"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_conversations" DROP CONSTRAINT "FK_7f9e5689ad3d7f45172fc156fbf"`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_responses" DROP CONSTRAINT "FK_3c28e2b4fcd5adef13fefa3026b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_requests" DROP CONSTRAINT "FK_b01ca03c891be2644ade976d259"`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_requests" DROP CONSTRAINT "FK_49112e7652f37170ac8c0559e74"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_bdfd8165e694fe9d3ce4140c87"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_3c28e2b4fcd5adef13fefa3026"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_37670a78f33fa540e31f775efb"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_112624ea4e3982a9bebb97fb0b"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_179220b0e1e3e7482d3b15d27b"`);
    await queryRunner.query(`ALTER TABLE "chat_messages" DROP COLUMN "role"`);
    await queryRunner.query(`DROP TYPE "public"."chat_messages_role_enum"`);
    await queryRunner.query(
      `ALTER TABLE "chat_messages" ADD "role" character varying NOT NULL DEFAULT 'user'`,
    );
    await queryRunner.query(`ALTER TABLE "document_processing_responses" DROP COLUMN "updatedAt"`);
    await queryRunner.query(`ALTER TABLE "document_processing_responses" DROP COLUMN "createdAt"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "dateOfBirth"`);
    await queryRunner.query(`DROP TABLE "bank_statement_training_data"`);
    await queryRunner.query(
      `ALTER TABLE "chat_messages" ADD CONSTRAINT "CHK_chat_messages_role" CHECK (((role)::text = ANY ((ARRAY['user'::character varying, 'assistant'::character varying, 'system'::character varying])::text[])))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_chat_messages_conversation_created" ON "chat_messages" ("conversation_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_chat_conversations_last_message_at" ON "chat_conversations" ("last_message_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_chat_conversations_user_id" ON "chat_conversations" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_doc_proc_resp_wasEdited" ON "document_processing_responses" ("wasEdited") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_doc_proc_resp_provider_createdAt" ON "document_processing_responses" ("completedAt", "provider") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_doc_proc_resp_requestId" ON "document_processing_responses" ("requestId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_doc_proc_req_originalRequestId" ON "document_processing_requests" ("originalRequestId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_doc_proc_req_provider_status" ON "document_processing_requests" ("provider", "status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_doc_proc_req_userId_createdAt" ON "document_processing_requests" ("createdAt", "userId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_messages" ADD CONSTRAINT "FK_chat_messages_conversation" FOREIGN KEY ("conversation_id") REFERENCES "chat_conversations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_conversations" ADD CONSTRAINT "FK_chat_conversations_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_responses" ADD CONSTRAINT "FK_doc_proc_resp_requestId" FOREIGN KEY ("requestId") REFERENCES "document_processing_requests"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_requests" ADD CONSTRAINT "FK_doc_proc_req_originalRequestId" FOREIGN KEY ("originalRequestId") REFERENCES "document_processing_requests"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_requests" ADD CONSTRAINT "FK_doc_proc_req_userId" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }
}
