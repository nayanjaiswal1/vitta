import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddChatEntities1732246800000 implements MigrationInterface {
    name = 'AddChatEntities1732246800000';

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create chat_conversations table
        await queryRunner.query(`
      CREATE TABLE "chat_conversations" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "user_id" uuid NOT NULL,
        "title" character varying(255) NOT NULL DEFAULT 'New Conversation',
        "metadata" jsonb,
        "is_archived" boolean NOT NULL DEFAULT false,
        "last_message_at" TIMESTAMP,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_chat_conversations" PRIMARY KEY ("id")
      )
    `);

        // Create index on user_id for faster queries
        await queryRunner.query(`
      CREATE INDEX "IDX_chat_conversations_user_id" ON "chat_conversations" ("user_id")
    `);

        // Create index on last_message_at for sorting
        await queryRunner.query(`
      CREATE INDEX "IDX_chat_conversations_last_message_at" ON "chat_conversations" ("last_message_at")
    `);

        // Add foreign key constraint
        await queryRunner.query(`
      ALTER TABLE "chat_conversations"
      ADD CONSTRAINT "FK_chat_conversations_user"
      FOREIGN KEY ("user_id")
      REFERENCES "users"("id")
      ON DELETE CASCADE
    `);

        // Create chat_messages table
        await queryRunner.query(`
      CREATE TABLE "chat_messages" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "conversation_id" uuid NOT NULL,
        "role" character varying NOT NULL DEFAULT 'user',
        "content" text NOT NULL,
        "intent" character varying,
        "confidence" double precision,
        "parsed_data" jsonb,
        "action_result" jsonb,
        "metadata" jsonb,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_chat_messages" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_chat_messages_role" CHECK ("role" IN ('user', 'assistant', 'system'))
      )
    `);

        // Create composite index for faster message queries
        await queryRunner.query(`
      CREATE INDEX "IDX_chat_messages_conversation_created" 
      ON "chat_messages" ("conversation_id", "created_at")
    `);

        // Add foreign key constraint with cascade delete
        await queryRunner.query(`
      ALTER TABLE "chat_messages"
      ADD CONSTRAINT "FK_chat_messages_conversation"
      FOREIGN KEY ("conversation_id")
      REFERENCES "chat_conversations"("id")
      ON DELETE CASCADE
    `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop foreign key constraints
        await queryRunner.query(`
      ALTER TABLE "chat_messages"
      DROP CONSTRAINT "FK_chat_messages_conversation"
    `);

        await queryRunner.query(`
      ALTER TABLE "chat_conversations"
      DROP CONSTRAINT "FK_chat_conversations_user"
    `);

        // Drop indexes
        await queryRunner.query(`DROP INDEX "IDX_chat_messages_conversation_created"`);
        await queryRunner.query(`DROP INDEX "IDX_chat_conversations_last_message_at"`);
        await queryRunner.query(`DROP INDEX "IDX_chat_conversations_user_id"`);

        // Drop tables
        await queryRunner.query(`DROP TABLE "chat_messages"`);
        await queryRunner.query(`DROP TABLE "chat_conversations"`);
    }
}
