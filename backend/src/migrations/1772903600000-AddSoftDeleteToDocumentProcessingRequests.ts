import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSoftDeleteToDocumentProcessingRequests1772903600000 implements MigrationInterface {
  name = 'AddSoftDeleteToDocumentProcessingRequests1772903600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "document_processing_requests" ADD "isDeleted" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(`ALTER TABLE "document_processing_requests" ADD "deletedAt" TIMESTAMP`);
    await queryRunner.query(
      `CREATE INDEX "IDX_document_processing_requests_user_deleted_created" ON "document_processing_requests" ("userId", "isDeleted", "createdAt") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_document_processing_requests_user_deleted_created"`,
    );
    await queryRunner.query(`ALTER TABLE "document_processing_requests" DROP COLUMN "deletedAt"`);
    await queryRunner.query(`ALTER TABLE "document_processing_requests" DROP COLUMN "isDeleted"`);
  }
}
