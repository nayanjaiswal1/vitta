import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateBankStatementTrainingDataSimple1763968200000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create bank_statement_training_data table
        await queryRunner.query(`
            CREATE TABLE "bank_statement_training_data" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "userId" uuid NOT NULL,
                "documentRequestId" uuid,
                "rawPdfText" text NOT NULL,
                "extractedTables" jsonb,
                "pdfMetadata" jsonb,
                "extractionMethod" text,
                "aiExtractedData" jsonb,
                "aiConfidence" double precision,
                "userCorrectedData" jsonb,
                "correctedFields" jsonb,
                "wasEdited" boolean NOT NULL DEFAULT false,
                "editedAt" TIMESTAMP,
                "bankName" character varying(255),
                "statementFormat" character varying(100),
                "statementStartDate" date,
                "statementEndDate" date,
                "accountNumber" character varying(255),
                "overallConfidence" double precision NOT NULL DEFAULT 0,
                "isValidForTraining" boolean NOT NULL DEFAULT false,
                "trainingWeight" double precision NOT NULL DEFAULT 1,
                "qualityLevel" character varying(50),
                "processingTimeMs" integer,
                "tokensUsed" integer,
                "processingCost" numeric(10,4),
                "userConsentedToTraining" boolean NOT NULL DEFAULT true,
                "dataAnonymized" boolean NOT NULL DEFAULT false,
                "transactionCount" integer,
                "correctTransactionCount" integer,
                "extractionAccuracy" double precision,
                "extractionErrors" text,
                "parserNotes" text,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_bank_statement_training_data" PRIMARY KEY ("id")
            )
        `);

        // Add foreign key to users table
        await queryRunner.query(`
            ALTER TABLE "bank_statement_training_data"
            ADD CONSTRAINT "FK_bank_statement_training_data_userId"
            FOREIGN KEY ("userId") REFERENCES "users"("id")
            ON DELETE CASCADE ON UPDATE NO ACTION
        `);

        // Add foreign key to document_processing_requests table (if exists)
        await queryRunner.query(`
            ALTER TABLE "bank_statement_training_data"
            ADD CONSTRAINT "FK_bank_statement_training_data_documentRequestId"
            FOREIGN KEY ("documentRequestId") REFERENCES "document_processing_requests"("id")
            ON DELETE SET NULL ON UPDATE NO ACTION
        `);

        // Create indexes for better query performance
        await queryRunner.query(`
            CREATE INDEX "IDX_bank_statement_training_data_userId"
            ON "bank_statement_training_data" ("userId", "createdAt")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_bank_statement_training_data_isValid"
            ON "bank_statement_training_data" ("isValidForTraining", "qualityLevel")
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop indexes
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_bank_statement_training_data_isValid"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_bank_statement_training_data_userId"`);

        // Drop foreign keys
        await queryRunner.query(`ALTER TABLE "bank_statement_training_data" DROP CONSTRAINT IF EXISTS "FK_bank_statement_training_data_documentRequestId"`);
        await queryRunner.query(`ALTER TABLE "bank_statement_training_data" DROP CONSTRAINT IF EXISTS "FK_bank_statement_training_data_userId"`);

        // Drop table
        await queryRunner.query(`DROP TABLE IF EXISTS "bank_statement_training_data"`);
    }
}
