import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1790765092314 implements MigrationInterface {
  name = 'InitialSchema1790765092314';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Databases created before the squash (e.g. production) already hold the legacy schema:
    // apply only the difference instead of recreating every table.
    const legacy = await queryRunner.query(
      `SELECT "name" FROM "typeorm_migrations" WHERE "name" IN ('FinalSchema1781294816727', 'AddCategoryRecalibrationJobKind1789951128556')`,
    );
    if (legacy.length) {
      if (legacy.length < 2) {
        throw new Error(
          'Legacy migrations are only partly applied — run them from commit 3c52138f before this one',
        );
      }
      await queryRunner.query(`ALTER TABLE "ledger_groups" ADD "splitwise_id" bigint`);
      await queryRunner.query(`ALTER TABLE "ledger_group_members" ADD "splitwise_id" bigint`);
      await queryRunner.query(`ALTER TABLE "ledger_entries" ADD "splitwise_id" bigint`);
      await queryRunner.query(
        `ALTER TYPE "public"."oauth_provider" ADD VALUE IF NOT EXISTS 'splitwise'`,
      );
      await queryRunner.query(
        `CREATE UNIQUE INDEX "uq_ledger_groups__splitwise_id" ON "ledger_groups" ("splitwise_id") WHERE "splitwise_id" IS NOT NULL`,
      );
      await queryRunner.query(
        `CREATE UNIQUE INDEX "uq_ledger_group_members__group_id_splitwise_id" ON "ledger_group_members" ("group_id", "splitwise_id") WHERE "splitwise_id" IS NOT NULL`,
      );
      await queryRunner.query(
        `CREATE UNIQUE INDEX "uq_ledger_entries__splitwise_id_paid_by" ON "ledger_entries" ("splitwise_id", "paid_by_member_id") WHERE "splitwise_id" IS NOT NULL`,
      );
      return;
    }

    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "citext"`);
    await queryRunner.query(
      `CREATE TYPE "public"."user_role" AS ENUM('user', 'admin', 'super_admin')`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "email" citext NOT NULL, "password_hash" character varying(200) NOT NULL, "first_name" character varying(100) NOT NULL, "last_name" character varying(100) NOT NULL, "date_of_birth" date, "photo_url" text, "phone" character varying(32), "phone_verified" boolean NOT NULL DEFAULT false, "role" "public"."user_role" NOT NULL DEFAULT 'user', "language" character varying(8) NOT NULL DEFAULT 'en', "region" character varying(8) NOT NULL DEFAULT 'US', "currency" character(3) NOT NULL DEFAULT 'USD', "is_active" boolean NOT NULL DEFAULT true, "is_demo" boolean NOT NULL DEFAULT false, "email_verified" boolean NOT NULL DEFAULT false, "email_verification_token_hash" character varying(64), "email_verification_expires_at" TIMESTAMP WITH TIME ZONE, "password_reset_token_hash" character varying(64), "password_reset_expires_at" TIMESTAMP WITH TIME ZONE, "two_factor_secret_encrypted" text, "two_factor_enabled" boolean NOT NULL DEFAULT false, "last_login_at" TIMESTAMP WITH TIME ZONE, "stripe_customer_id" character varying(64), "is_suspended" boolean NOT NULL DEFAULT false, "suspension_reason" text, "suspended_at" TIMESTAMP WITH TIME ZONE, "timezone" character varying(60) NOT NULL DEFAULT 'UTC', "theme" character varying(20) NOT NULL DEFAULT 'system', "analytics_enabled" boolean NOT NULL DEFAULT true, "preferences" jsonb NOT NULL DEFAULT '{}'::jsonb, "dashboard_widgets" jsonb NOT NULL DEFAULT '[]'::jsonb, CONSTRAINT "uq_users__email" UNIQUE ("email"), CONSTRAINT "uq_users__phone" UNIQUE ("phone"), CONSTRAINT "ck_users__53r49d" CHECK (length("password_hash") >= 60 AND length("password_hash") <= 200), CONSTRAINT "ck_users__8rf1qb" CHECK ("email" = lower("email")), CONSTRAINT "pk_users__id" PRIMARY KEY ("id")); COMMENT ON COLUMN "users"."dashboard_widgets" IS 'Ordered array of widget config objects'`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_settings" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "locale" character varying(10) NOT NULL DEFAULT 'en', "timezone" character varying(60) NOT NULL DEFAULT 'UTC', "currency" character varying(3) NOT NULL DEFAULT 'USD', "theme" character varying(20) NOT NULL DEFAULT 'system', "analytics_enabled" boolean NOT NULL DEFAULT true, "preferences" jsonb NOT NULL DEFAULT '{}'::jsonb, CONSTRAINT "uq_user_settings__user_id" UNIQUE ("user_id"), CONSTRAINT "REL_4ed056b9344e6f7d8d46ec4b30" UNIQUE ("user_id"), CONSTRAINT "pk_user_settings__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."subscription_tier" AS ENUM('free', 'basic', 'premium', 'enterprise')`,
    );
    await queryRunner.query(
      `CREATE TABLE "tier_feature_access" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "feature_flag_id" uuid NOT NULL, "tier" "public"."subscription_tier" NOT NULL, "is_enabled" boolean NOT NULL DEFAULT true, "restrictions" jsonb, CONSTRAINT "uq_tier_feature_access__feature_flag_id_tier" UNIQUE ("feature_flag_id", "tier"), CONSTRAINT "pk_tier_feature_access__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_tier_feature_access__tier" ON "tier_feature_access" ("tier") `,
    );
    await queryRunner.query(
      `CREATE TABLE "feature_flags" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "key" character varying(80) NOT NULL, "name" character varying(120) NOT NULL, "description" text, "category" character varying(60), "is_active" boolean NOT NULL DEFAULT true, "is_system" boolean NOT NULL DEFAULT false, "metadata" jsonb, CONSTRAINT "pk_feature_flags__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_feature_flags__category" ON "feature_flags" ("category") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "ix_feature_flags__key" ON "feature_flags" ("key") `,
    );
    await queryRunner.query(
      `CREATE TABLE "user_feature_overrides" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "feature_flag_id" uuid NOT NULL, "is_enabled" boolean NOT NULL, "reason" character varying(255), "granted_by_user_id" uuid, "expires_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "uq_user_feature_overrides__user_id_feature_flag_id" UNIQUE ("user_id", "feature_flag_id"), CONSTRAINT "pk_user_feature_overrides__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_user_feature_overrides__expires_at" ON "user_feature_overrides" ("expires_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_user_feature_overrides__user_id" ON "user_feature_overrides" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "user_dashboard_preferences" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "widgets" jsonb NOT NULL DEFAULT '[]'::jsonb, CONSTRAINT "uq_user_dashboard_preferences__user_id" UNIQUE ("user_id"), CONSTRAINT "REL_8334e8a6c5cf2c57cfa116497a" UNIQUE ("user_id"), CONSTRAINT "pk_user_dashboard_preferences__id" PRIMARY KEY ("id")); COMMENT ON COLUMN "user_dashboard_preferences"."widgets" IS 'Ordered array of widget config objects'`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."connection_status" AS ENUM('pending', 'accepted', 'blocked')`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_connections" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id_low" uuid NOT NULL, "user_id_high" uuid NOT NULL, "initiated_by_user_id" uuid NOT NULL, "status" "public"."connection_status" NOT NULL DEFAULT 'pending', "message" text, "accepted_at" TIMESTAMP WITH TIME ZONE, "blocked_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "uq_user_connections__user_pair" UNIQUE ("user_id_low", "user_id_high"), CONSTRAINT "ck_user_connections__yafwcy" CHECK ("user_id_low" < "user_id_high"), CONSTRAINT "pk_user_connections__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_user_connections__user_id_high_status" ON "user_connections" ("user_id_high", "status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_user_connections__user_id_low_status" ON "user_connections" ("user_id_low", "status") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."category_kind" AS ENUM('income', 'expense', 'both')`,
    );
    await queryRunner.query(
      `CREATE TABLE "categories" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "version" integer NOT NULL, "name" character varying(120) NOT NULL, "kind" "public"."category_kind" NOT NULL, "icon" character varying(64), "icon_url" text, "color" character varying(16), "is_default" boolean NOT NULL DEFAULT false, "is_active" boolean NOT NULL DEFAULT true, "is_archived" boolean NOT NULL DEFAULT false, "description" text, "usage_count" integer NOT NULL DEFAULT '0', "user_id" uuid, "parent_id" uuid, "path" character varying(2048), CONSTRAINT "uq_categories__user_id_parent_id_name" UNIQUE ("user_id", "parent_id", "name"), CONSTRAINT "pk_categories__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_categories__user_id_kind" ON "categories" ("user_id", "kind") `,
    );
    await queryRunner.query(
      `CREATE TABLE "user_category_preferences" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "category_id" uuid NOT NULL, "is_hidden" boolean NOT NULL DEFAULT false, "sort_order" integer, CONSTRAINT "pk_user_category_preferences__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_user_category_preferences__user_id_category_id" ON "user_category_preferences" ("user_id", "category_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "usage_tracking" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "period_year" smallint NOT NULL, "period_month" smallint NOT NULL, "transactions_count" integer NOT NULL DEFAULT '0', "accounts_count" integer NOT NULL DEFAULT '0', "budgets_count" integer NOT NULL DEFAULT '0', "groups_count" integer NOT NULL DEFAULT '0', "investments_count" integer NOT NULL DEFAULT '0', "reports_count" integer NOT NULL DEFAULT '0', "api_calls_count" integer NOT NULL DEFAULT '0', "exports_count" integer NOT NULL DEFAULT '0', "imports_count" integer NOT NULL DEFAULT '0', "storage_used_bytes" bigint NOT NULL DEFAULT '0', "ai_assistant_calls" integer NOT NULL DEFAULT '0', "advanced_analytics_views" integer NOT NULL DEFAULT '0', "insights_generated" integer NOT NULL DEFAULT '0', "last_updated_per_resource" jsonb, CONSTRAINT "uq_usage_tracking__user_id_period_year_period_month" UNIQUE ("user_id", "period_year", "period_month"), CONSTRAINT "ck_usage_tracking__fmc6v0" CHECK ("period_year" BETWEEN 2000 AND 2200), CONSTRAINT "ck_usage_tracking__gqfm5p" CHECK ("period_month" BETWEEN 1 AND 12), CONSTRAINT "pk_usage_tracking__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_usage_tracking__period_year_period_month" ON "usage_tracking" ("period_year", "period_month") `,
    );
    await queryRunner.query(
      `CREATE TABLE "two_factor_backup_codes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "code_hash" character varying(80) NOT NULL, "consumed_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "pk_two_factor_backup_codes__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_two_factor_backup_codes__user_id_consumed_at" ON "two_factor_backup_codes" ("user_id", "consumed_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."account_type" AS ENUM('bank', 'wallet', 'cash', 'card', 'investment', 'loan', 'other')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."account_reconciliation_status" AS ENUM('none', 'in_progress', 'reconciled')`,
    );
    await queryRunner.query(
      `CREATE TABLE "accounts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "version" integer NOT NULL, "user_id" uuid NOT NULL, "name" character varying(120) NOT NULL, "type" "public"."account_type" NOT NULL, "balance" numeric(19,4) NOT NULL DEFAULT '0', "currency" character(3) NOT NULL DEFAULT 'USD', "account_number_last4" character varying(64), "alternate_account_numbers" text array NOT NULL DEFAULT '{}'::text[], "bank_name" character varying(120), "alternate_bank_names" text array NOT NULL DEFAULT '{}'::text[], "ifsc_code" character varying(64), "swift_code" character varying(64), "iban" character varying(64), "routing_number" character varying(64), "icon" character varying(64), "color" character varying(16), "is_active" boolean NOT NULL DEFAULT true, "include_in_total" boolean NOT NULL DEFAULT true, "is_primary" boolean NOT NULL DEFAULT false, "description" text, "reconciliation_status" "public"."account_reconciliation_status" NOT NULL DEFAULT 'none', "last_reconciled_at" TIMESTAMP WITH TIME ZONE, "last_reconciled_balance" numeric(19,4), "statement_password_encrypted" text, "is_temporary" boolean NOT NULL DEFAULT false, "temp_account_source" character varying(255), "linked_to_account_id" uuid, "matching_keywords" text array NOT NULL DEFAULT '{}'::text[], "matching_confidence" smallint NOT NULL DEFAULT '100', "statement_metadata" jsonb, CONSTRAINT "uq_accounts__user_id_name" UNIQUE ("user_id", "name"), CONSTRAINT "ck_accounts__u51b9t" CHECK ("currency" = upper("currency") AND length("currency") = 3), CONSTRAINT "ck_accounts__a37v5k" CHECK ("matching_confidence" BETWEEN 0 AND 100), CONSTRAINT "pk_accounts__id" PRIMARY KEY ("id")); COMMENT ON COLUMN "accounts"."balance" IS 'Cached balance maintained by application layer'`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_accounts__user_id_is_active" ON "accounts" ("user_id", "is_active") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."document_processing_provider" AS ENUM('openai', 'gemini', 'ocr_space', 'anthropic', 'local')`,
    );
    await queryRunner.query(
      `CREATE TABLE "document_processing_responses" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "request_id" uuid NOT NULL, "provider" "public"."document_processing_provider" NOT NULL, "response_payload" jsonb NOT NULL, "extracted_data" jsonb NOT NULL, "document_summary" jsonb, "field_provenance" jsonb, "user_edited_data" jsonb, "was_edited" boolean NOT NULL DEFAULT false, "edited_fields" text array NOT NULL DEFAULT '{}'::text[], "edited_at" TIMESTAMP WITH TIME ZONE, "edited_by_user_id" uuid, "confidence" numeric(5,4), "processing_time_ms" integer, "tokens_used" integer, "processing_cost" numeric(19,4) NOT NULL DEFAULT '0', "review_required" boolean NOT NULL DEFAULT false, "error_message" text, "completed_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "ck_document_processing_responses__o72g4k" CHECK ("processing_cost" >= 0), CONSTRAINT "ck_document_processing_responses__egqkd7" CHECK ("confidence" IS NULL OR ("confidence" BETWEEN 0 AND 1)), CONSTRAINT "pk_document_processing_responses__id" PRIMARY KEY ("id")); COMMENT ON COLUMN "document_processing_responses"."processing_cost" IS 'AI processing cost in USD-equivalent'`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_document_processing_responses__provider_created_at" ON "document_processing_responses" ("provider", "created_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_document_processing_responses__request_id" ON "document_processing_responses" ("request_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."document_processing_status" AS ENUM('pending', 'processing', 'completed', 'failed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "document_processing_requests" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "user_id" uuid NOT NULL, "file_name" character varying(500) NOT NULL, "original_file_name" character varying(500) NOT NULL, "file_path" character varying(1024) NOT NULL, "file_size_bytes" bigint NOT NULL, "mime_type" character varying(120) NOT NULL, "file_hash" character varying(64), "provider" "public"."document_processing_provider" NOT NULL, "status" "public"."document_processing_status" NOT NULL DEFAULT 'pending', "account_id" uuid, "request_payload" jsonb, "original_request_id" uuid, "retry_count" smallint NOT NULL DEFAULT '0', "provider_history" text array NOT NULL DEFAULT '{}'::text[], "error_message" text, CONSTRAINT "pk_document_processing_requests__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_document_processing_requests__active" ON "document_processing_requests" ("user_id", "created_at") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_document_processing_requests__user_id_file_hash" ON "document_processing_requests" ("user_id", "file_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_document_processing_requests__provider_status" ON "document_processing_requests" ("provider", "status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_document_processing_requests__user_id_created_at" ON "document_processing_requests" ("user_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."household_role" AS ENUM('owner', 'co_admin', 'adult_member', 'teen', 'child', 'guest')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."household_member_status" AS ENUM('active', 'suspended', 'pending', 'removed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "household_members" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "household_id" uuid NOT NULL, "user_id" uuid NOT NULL, "role" "public"."household_role" NOT NULL, "status" "public"."household_member_status" NOT NULL DEFAULT 'active', "nickname" character varying(60), "permissions" text array NOT NULL DEFAULT '{}'::text[], "joined_at" TIMESTAMP WITH TIME ZONE NOT NULL, "guest_expires_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "uq_household_members__household_id_user_id" UNIQUE ("household_id", "user_id"), CONSTRAINT "ck_household_members__xanpzw" CHECK (("role" <> 'guest') OR ("guest_expires_at" IS NOT NULL)), CONSTRAINT "pk_household_members__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "ix_household_members__single_owner" ON "household_members" ("household_id") WHERE "role" = 'owner' AND "status" <> 'removed'`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_household_members__user_id" ON "household_members" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "households" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "name" character varying(120) NOT NULL, "description" text, "currency" character(3) NOT NULL DEFAULT 'USD', "timezone" character varying(50) NOT NULL DEFAULT 'UTC', "max_members" smallint NOT NULL DEFAULT '10', "is_active" boolean NOT NULL DEFAULT true, "owner_user_id" uuid NOT NULL, CONSTRAINT "ck_households__u51b9t" CHECK ("currency" = upper("currency") AND length("currency") = 3), CONSTRAINT "ck_households__q79bgb" CHECK ("max_members" BETWEEN 1 AND 50), CONSTRAINT "pk_households__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_households__owner_user_id" ON "households" ("owner_user_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."ledger_group_type" AS ENUM('one_to_one', 'group', 'trip', 'household')`,
    );
    await queryRunner.query(
      `CREATE TABLE "ledger_groups" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "name" character varying(200) NOT NULL, "description" text, "type" "public"."ledger_group_type" NOT NULL, "currency" character(3) NOT NULL DEFAULT 'USD', "icon" character varying(64), "color" character varying(16), "is_active" boolean NOT NULL DEFAULT true, "participant_count" smallint NOT NULL DEFAULT '2', "owner_user_id" uuid NOT NULL, "household_id" uuid, "splitwise_id" bigint, CONSTRAINT "ck_ledger_groups__7pa6kc" CHECK (("type" = 'one_to_one' AND "participant_count" = 2) OR ("type" <> 'one_to_one' AND "participant_count" >= 2)), CONSTRAINT "ck_ledger_groups__u51b9t" CHECK ("currency" = upper("currency") AND length("currency") = 3), CONSTRAINT "pk_ledger_groups__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_ledger_groups__splitwise_id" ON "ledger_groups" ("splitwise_id") WHERE "splitwise_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_ledger_groups__type_is_active" ON "ledger_groups" ("type", "is_active") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_ledger_groups__owner_user_id_type" ON "ledger_groups" ("owner_user_id", "type") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."ledger_member_role" AS ENUM('owner', 'admin', 'member')`,
    );
    await queryRunner.query(
      `CREATE TABLE "ledger_group_members" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "group_id" uuid NOT NULL, "user_id" uuid, "display_name" character varying(120), "external_email" citext, "external_phone" character varying(32), "role" "public"."ledger_member_role" NOT NULL DEFAULT 'member', "balance" numeric(19,4) NOT NULL DEFAULT '0', "is_active" boolean NOT NULL DEFAULT true, "left_at" TIMESTAMP WITH TIME ZONE, "splitwise_id" bigint, CONSTRAINT "pk_ledger_group_members__id" PRIMARY KEY ("id")); COMMENT ON COLUMN "ledger_group_members"."balance" IS 'Cached net balance; positive = owed to this member'`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_ledger_group_members__group_id_role" ON "ledger_group_members" ("group_id", "role") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_ledger_group_members__group_id_splitwise_id" ON "ledger_group_members" ("group_id", "splitwise_id") WHERE "splitwise_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_ledger_group_members__group_id_user_id" ON "ledger_group_members" ("group_id", "user_id") WHERE "user_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE "transaction_line_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "transaction_id" uuid NOT NULL, "category_id" uuid, "description" character varying(500) NOT NULL, "amount" numeric(19,4) NOT NULL, "quantity" numeric(10,4) NOT NULL DEFAULT '1', "sort_order" integer NOT NULL, CONSTRAINT "ck_transaction_line_items__yms56h" CHECK ("amount" >= 0), CONSTRAINT "pk_transaction_line_items__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_transaction_line_items__transaction_id_sort_order" ON "transaction_line_items" ("transaction_id", "sort_order") `,
    );
    await queryRunner.query(
      `CREATE TABLE "ledger_split_line_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "split_id" uuid NOT NULL, "line_item_id" uuid NOT NULL, "share_amount" numeric(19,4) NOT NULL, CONSTRAINT "ck_ledger_split_line_items__nbkyp3" CHECK ("share_amount" >= 0), CONSTRAINT "pk_ledger_split_line_items__id" PRIMARY KEY ("id")); COMMENT ON COLUMN "ledger_split_line_items"."share_amount" IS 'This member''s share of this line item'`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_ledger_split_line_items__split_id_line_item_id" ON "ledger_split_line_items" ("split_id", "line_item_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "ledger_entry_splits" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "entry_id" uuid NOT NULL, "member_id" uuid NOT NULL, "share_amount" numeric(19,4) NOT NULL, "share_units" numeric(10,4), CONSTRAINT "ck_ledger_entry_splits__nbkyp3" CHECK ("share_amount" >= 0), CONSTRAINT "pk_ledger_entry_splits__id" PRIMARY KEY ("id")); COMMENT ON COLUMN "ledger_entry_splits"."share_amount" IS 'This member’s share of the entry amount'`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_ledger_entry_splits__entry_id_member_id" ON "ledger_entry_splits" ("entry_id", "member_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "ledger_entry_attachments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "entry_id" uuid NOT NULL, "uploaded_by_user_id" uuid NOT NULL, "file_url" character varying(1024) NOT NULL, "file_name" character varying(255) NOT NULL, "mime_type" character varying(120) NOT NULL, "file_size_bytes" bigint NOT NULL, CONSTRAINT "pk_ledger_entry_attachments__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_ledger_entry_attachments__entry_id" ON "ledger_entry_attachments" ("entry_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."recurrence_period" AS ENUM('daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly', 'custom')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."recurrence_status" AS ENUM('active', 'paused', 'completed', 'cancelled')`,
    );
    await queryRunner.query(
      `CREATE TABLE "recurrence_rules" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "period" "public"."recurrence_period" NOT NULL, "interval" smallint NOT NULL DEFAULT '1', "days_of_week" smallint array, "day_of_month" smallint, "start_date" date NOT NULL, "end_date" date, "max_occurrences" integer, "occurrences_completed" integer NOT NULL DEFAULT '0', "last_run_at" TIMESTAMP WITH TIME ZONE, "next_run_at" TIMESTAMP WITH TIME ZONE, "status" "public"."recurrence_status" NOT NULL DEFAULT 'active', "template" jsonb NOT NULL, "template_kind" character varying(32) NOT NULL, CONSTRAINT "ck_recurrence_rules__okpc7y" CHECK ("interval" >= 1 AND ("max_occurrences" IS NULL OR "max_occurrences" >= 1) AND ("occurrences_completed" >= 0)), CONSTRAINT "pk_recurrence_rules__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_recurrence_rules__user_id_status_next_run_at" ON "recurrence_rules" ("user_id", "status", "next_run_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."ledger_entry_kind" AS ENUM('expense', 'settlement', 'transfer')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."ledger_split_type" AS ENUM('equal', 'exact', 'percentage', 'shares', 'full', 'itemized')`,
    );
    await queryRunner.query(
      `CREATE TABLE "ledger_entries" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "group_id" uuid NOT NULL, "kind" "public"."ledger_entry_kind" NOT NULL, "description" character varying(500) NOT NULL, "amount" numeric(19,4) NOT NULL, "currency" character(3) NOT NULL DEFAULT 'USD', "date" date NOT NULL, "paid_by_member_id" uuid NOT NULL, "split_type" "public"."ledger_split_type" NOT NULL, "category_id" uuid, "notes" text, "recurrence_rule_id" uuid, "settlement_for_entry_id" uuid, "transaction_id" uuid, "created_by_user_id" uuid NOT NULL, "updated_by_user_id" uuid, "splitwise_id" bigint, CONSTRAINT "ck_ledger_entries__u51b9t" CHECK ("currency" = upper("currency") AND length("currency") = 3), CONSTRAINT "ck_ledger_entries__jg4ane" CHECK ("amount" > 0), CONSTRAINT "pk_ledger_entries__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_ledger_entries__splitwise_id_paid_by" ON "ledger_entries" ("splitwise_id", "paid_by_member_id") WHERE "splitwise_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_ledger_entries__active" ON "ledger_entries" ("group_id", "date") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_ledger_entries__paid_by_member_id_date" ON "ledger_entries" ("paid_by_member_id", "date") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_ledger_entries__group_id_date" ON "ledger_entries" ("group_id", "date") `,
    );
    await queryRunner.query(
      `CREATE TABLE "transaction_attachments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "transaction_id" uuid NOT NULL, "uploaded_by_user_id" uuid NOT NULL, "file_url" character varying(1024) NOT NULL, "file_name" character varying(255) NOT NULL, "mime_type" character varying(120) NOT NULL, "file_size_bytes" bigint NOT NULL, "sha256" character varying(64), CONSTRAINT "pk_transaction_attachments__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_transaction_attachments__transaction_id" ON "transaction_attachments" ("transaction_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "tags" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "name" character varying(64) NOT NULL, "color" character varying(16), "is_default" boolean NOT NULL DEFAULT false, "description" text, "user_id" uuid, CONSTRAINT "uq_tags__user_id_name" UNIQUE ("user_id", "name"), CONSTRAINT "pk_tags__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "ix_tags__user_id" ON "tags" ("user_id") `);
    await queryRunner.query(
      `CREATE TABLE "transaction_tags" ("transaction_id" uuid NOT NULL, "tag_id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "pk_transaction_tags__transaction_id_tag_id" PRIMARY KEY ("transaction_id", "tag_id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."transaction_type" AS ENUM('income', 'expense', 'transfer')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."transaction_source" AS ENUM('manual', 'import_file', 'import_email', 'import_document', 'api', 'chat', 'recurring', 'ledger_settlement')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."transaction_status" AS ENUM('draft', 'pending_review', 'confirmed', 'settled', 'cancelled')`,
    );
    await queryRunner.query(
      `CREATE TABLE "transactions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "version" integer NOT NULL, "user_id" uuid NOT NULL, "account_id" uuid NOT NULL, "category_id" uuid, "description" character varying(500) NOT NULL, "amount" numeric(19,4) NOT NULL, "type" "public"."transaction_type" NOT NULL, "date" date NOT NULL, "currency" character(3) NOT NULL DEFAULT 'USD', "source_kind" "public"."transaction_source" NOT NULL DEFAULT 'manual', "source_ref" uuid, "notes" text, "location" character varying(255), "reference_number" character varying(120), "merchant_name" character varying(255), "ai_display_name" character varying(120), "ai_icon_key" character varying(64), "transfer_to_account_id" uuid, "transfer_pair_id" uuid, "merged_into_id" uuid, "merged_at" TIMESTAMP WITH TIME ZONE, "duplicate_exclusion_ids" uuid array NOT NULL DEFAULT '{}'::uuid[], "document_request_id" uuid, "recurrence_rule_id" uuid, "ledger_entry_id" uuid, "review_required" boolean NOT NULL DEFAULT false, "review_notes" text, "status" "public"."transaction_status" NOT NULL DEFAULT 'confirmed', "metadata" jsonb, "created_by_user_id" uuid NOT NULL, "updated_by_user_id" uuid, CONSTRAINT "ck_transactions__doz3bs" CHECK (("type" = 'transfer') = ("transfer_to_account_id" IS NOT NULL)), CONSTRAINT "ck_transactions__j2w7zp" CHECK ("transfer_to_account_id" IS NULL OR "type" = 'transfer'), CONSTRAINT "ck_transactions__u51b9t" CHECK ("currency" = upper("currency") AND length("currency") = 3), CONSTRAINT "ck_transactions__yms56h" CHECK ("amount" >= 0), CONSTRAINT "pk_transactions__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_transactions__account_active" ON "transactions" ("account_id", "date") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_transactions__user_active" ON "transactions" ("user_id", "date") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_transactions__source_kind_source_ref" ON "transactions" ("source_kind", "source_ref") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_transactions__user_id_category_id_date" ON "transactions" ("user_id", "category_id", "date") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_transactions__user_id_type_date" ON "transactions" ("user_id", "type", "date") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_transactions__account_id_date" ON "transactions" ("account_id", "date") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_transactions__user_id_date" ON "transactions" ("user_id", "date") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."privacy_rule_kind" AS ENUM('hide_amount', 'hide_description', 'hide_category', 'hide_completely')`,
    );
    await queryRunner.query(
      `CREATE TABLE "transaction_privacy_rules" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "household_id" uuid NOT NULL, "user_id" uuid NOT NULL, "kind" "public"."privacy_rule_kind" NOT NULL, "condition" jsonb NOT NULL DEFAULT '{}'::jsonb, "hidden_from" uuid array NOT NULL DEFAULT '{}'::uuid[], "priority" integer NOT NULL DEFAULT '0', "is_active" boolean NOT NULL DEFAULT true, CONSTRAINT "pk_transaction_privacy_rules__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_transaction_privacy_rules__household_id_user_id_is_active" ON "transaction_privacy_rules" ("household_id", "user_id", "is_active") `,
    );
    await queryRunner.query(
      `CREATE TABLE "transaction_patterns" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "user_id" uuid NOT NULL, "name" character varying(255) NOT NULL, "description" text, "keywords" text array NOT NULL DEFAULT '{}'::text[], "merchant_name" character varying(120), "merchant_pattern" character varying(120), "suggested_category_id" uuid, "suggested_type" character varying(20), "suggested_account_id" uuid, "suggested_tag_ids" uuid array NOT NULL DEFAULT '{}'::uuid[], "suggested_location" character varying(255), "suggested_notes" text, "average_amount" numeric(19,4), "last_amount" numeric(19,4), "match_count" integer NOT NULL DEFAULT '0', "confidence" numeric(5,2) NOT NULL DEFAULT '50', "is_auto_learned" boolean NOT NULL DEFAULT false, "is_active" boolean NOT NULL DEFAULT true, "last_used_at" TIMESTAMP WITH TIME ZONE, "first_used_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "pk_transaction_patterns__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_transaction_patterns__user_id_is_active" ON "transaction_patterns" ("user_id", "is_active") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_transaction_patterns__user_id" ON "transaction_patterns" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."subscription_status" AS ENUM('trialing', 'active', 'past_due', 'canceled', 'expired')`,
    );
    await queryRunner.query(`CREATE TYPE "public"."billing_cycle" AS ENUM('monthly', 'yearly')`);
    await queryRunner.query(
      `CREATE TABLE "subscriptions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "tier" "public"."subscription_tier" NOT NULL DEFAULT 'free', "status" "public"."subscription_status" NOT NULL DEFAULT 'active', "billing_cycle" "public"."billing_cycle", "price" numeric(19,4), "currency" character(3) NOT NULL DEFAULT 'USD', "stripe_subscription_id" character varying(64), "stripe_price_id" character varying(64), "current_period_start" TIMESTAMP WITH TIME ZONE, "current_period_end" TIMESTAMP WITH TIME ZONE, "trial_start" TIMESTAMP WITH TIME ZONE, "trial_end" TIMESTAMP WITH TIME ZONE, "canceled_at" TIMESTAMP WITH TIME ZONE, "cancel_at_period_end" boolean NOT NULL DEFAULT false, "metadata" jsonb, CONSTRAINT "ck_subscriptions__u51b9t" CHECK ("currency" = upper("currency") AND length("currency") = 3), CONSTRAINT "ck_subscriptions__c4gi8n" CHECK ("price" IS NULL OR "price" >= 0), CONSTRAINT "pk_subscriptions__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_subscriptions__user_active" ON "subscriptions" ("user_id") WHERE "status" IN ('trialing','active','past_due')`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_subscriptions__user_id_status" ON "subscriptions" ("user_id", "status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "subscription_plans" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "tier" "public"."subscription_tier" NOT NULL, "name" character varying(120) NOT NULL, "description" text, "monthly_price" numeric(19,4) NOT NULL, "yearly_price" numeric(19,4) NOT NULL, "currency" character(3) NOT NULL DEFAULT 'USD', "limits" jsonb, "features" text array NOT NULL DEFAULT '{}'::text[], "is_active" boolean NOT NULL DEFAULT true, "is_popular" boolean NOT NULL DEFAULT false, "sort_order" integer NOT NULL DEFAULT '0', "stripe_monthly_price_id" character varying(64), "stripe_yearly_price_id" character varying(64), CONSTRAINT "ck_subscription_plans__u51b9t" CHECK ("currency" = upper("currency") AND length("currency") = 3), CONSTRAINT "ck_subscription_plans__e96d8k" CHECK ("monthly_price" >= 0 AND "yearly_price" >= 0), CONSTRAINT "pk_subscription_plans__id" PRIMARY KEY ("id")); COMMENT ON COLUMN "subscription_plans"."monthly_price" IS 'Monthly retail price'; COMMENT ON COLUMN "subscription_plans"."yearly_price" IS 'Yearly retail price'`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "ix_subscription_plans__tier" ON "subscription_plans" ("tier") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."spending_limit_period" AS ENUM('daily', 'weekly', 'monthly', 'custom')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."spending_limit_kind" AS ENUM('hard', 'soft', 'alert_only')`,
    );
    await queryRunner.query(
      `CREATE TABLE "spending_limits" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "version" integer NOT NULL, "household_id" uuid NOT NULL, "amount" numeric(19,4) NOT NULL, "currency" character(3) NOT NULL DEFAULT 'USD', "period" "public"."spending_limit_period" NOT NULL, "kind" "public"."spending_limit_kind" NOT NULL DEFAULT 'soft', "reset_day" smallint, "notify_at_percents" smallint array NOT NULL DEFAULT '{50,80,100}'::smallint[], "created_by_user_id" uuid NOT NULL, "category_id" uuid, "account_id" uuid, "member_user_id" uuid, "start_date" date NOT NULL, "end_date" date, "is_active" boolean NOT NULL DEFAULT true, CONSTRAINT "ck_spending_limits__5och9" CHECK (("period" <> 'custom') OR ("period" = 'custom' AND "start_date" IS NOT NULL AND "end_date" IS NOT NULL)), CONSTRAINT "ck_spending_limits__jg4ane" CHECK ("amount" > 0), CONSTRAINT "pk_spending_limits__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_spending_limits__member_user_id_is_active" ON "spending_limits" ("member_user_id", "is_active") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_spending_limits__household_id_is_active" ON "spending_limits" ("household_id", "is_active") `,
    );
    await queryRunner.query(
      `CREATE TABLE "sessions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "refresh_token_hash" character varying(64) NOT NULL, "token_version" integer NOT NULL DEFAULT '1', "device_info" jsonb NOT NULL, "ip_address" inet, "location" character varying(255), "user_agent" character varying(1024), "last_active_at" TIMESTAMP WITH TIME ZONE NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "revoked_at" TIMESTAMP WITH TIME ZONE, "revoked_reason" character varying(64), CONSTRAINT "pk_sessions__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "ix_sessions__refresh_token_hash" ON "sessions" ("refresh_token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_sessions__user_id_revoked_at" ON "sessions" ("user_id", "revoked_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."report_kind" AS ENUM('custom', 'monthly_summary', 'tax_report', 'year_over_year', 'month_over_month', 'quarter_over_quarter', 'budget_vs_actual', 'category_spending', 'investment_performance', 'ledger_settlement', 'cash_flow', 'net_worth', 'profit_loss')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."report_format" AS ENUM('pdf', 'excel', 'csv', 'json')`,
    );
    await queryRunner.query(
      `CREATE TABLE "reports" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "user_id" uuid NOT NULL, "name" character varying(255) NOT NULL, "kind" "public"."report_kind" NOT NULL, "format" "public"."report_format" NOT NULL, "config" jsonb, "is_scheduled" boolean NOT NULL DEFAULT false, "recurrence_rule_id" uuid, CONSTRAINT "pk_reports__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_reports__user_id_created_at" ON "reports" ("user_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "report_shares" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "report_id" uuid NOT NULL, "shared_with_user_id" uuid NOT NULL, "can_edit" boolean NOT NULL DEFAULT false, CONSTRAINT "uq_report_shares__report_id_shared_with_user_id" UNIQUE ("report_id", "shared_with_user_id"), CONSTRAINT "pk_report_shares__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_report_shares__report_id" ON "report_shares" ("report_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."reminder_kind" AS ENUM('bill', 'repayment', 'goal', 'custom')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."reminder_status" AS ENUM('active', 'completed', 'cancelled')`,
    );
    await queryRunner.query(
      `CREATE TABLE "reminders" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "user_id" uuid NOT NULL, "title" character varying(255) NOT NULL, "description" text, "kind" "public"."reminder_kind" NOT NULL, "due_date" date NOT NULL, "recurrence_rule_id" uuid, "amount" numeric(19,4), "currency" character(3) NOT NULL DEFAULT 'USD', "status" "public"."reminder_status" NOT NULL DEFAULT 'active', "notification_enabled" boolean NOT NULL DEFAULT true, "notify_days_before" smallint NOT NULL DEFAULT '1', "category_id" uuid, "account_id" uuid, "ledger_entry_id" uuid, "last_notified_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "ck_reminders__jrbvgb" CHECK ("amount" IS NULL OR "amount" >= 0), CONSTRAINT "ck_reminders__i5ryf9" CHECK ("notify_days_before" >= 0 AND "notify_days_before" <= 365), CONSTRAINT "pk_reminders__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_reminders__user_id_status_due_date" ON "reminders" ("user_id", "status", "due_date") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."promo_code_kind" AS ENUM('percentage', 'fixed_amount', 'free_trial')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."promo_code_status" AS ENUM('active', 'expired', 'disabled', 'used_up')`,
    );
    await queryRunner.query(
      `CREATE TABLE "promo_codes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "code" character varying(64) NOT NULL, "kind" "public"."promo_code_kind" NOT NULL, "discount_value" numeric(19,4), "free_trial_days" integer, "description" text, "max_uses" integer, "current_uses" integer NOT NULL DEFAULT '0', "max_uses_per_user" integer, "valid_from" TIMESTAMP WITH TIME ZONE, "valid_until" TIMESTAMP WITH TIME ZONE, "minimum_purchase_amount" numeric(19,4), "applicable_tiers" "public"."subscription_tier" array NOT NULL DEFAULT '{}', "status" "public"."promo_code_status" NOT NULL DEFAULT 'active', "created_by_user_id" uuid, "metadata" jsonb, CONSTRAINT "ck_promo_codes__z93h1z" CHECK ("minimum_purchase_amount" IS NULL OR "minimum_purchase_amount" >= 0), CONSTRAINT "ck_promo_codes__ujmwud" CHECK ("discount_value" IS NULL OR "discount_value" >= 0), CONSTRAINT "ck_promo_codes__euorbr" CHECK ("free_trial_days" IS NULL OR "free_trial_days" >= 0), CONSTRAINT "ck_promo_codes__gd2n29" CHECK ("current_uses" >= 0), CONSTRAINT "ck_promo_codes__ymuwp8" CHECK ("max_uses_per_user" IS NULL OR "max_uses_per_user" > 0), CONSTRAINT "ck_promo_codes__ldnebq" CHECK ("max_uses" IS NULL OR "max_uses" > 0), CONSTRAINT "pk_promo_codes__id" PRIMARY KEY ("id")); COMMENT ON COLUMN "promo_codes"."minimum_purchase_amount" IS 'Minimum purchase amount in the promo currency'`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_promo_codes__status_valid_until" ON "promo_codes" ("status", "valid_until") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "ix_promo_codes__code" ON "promo_codes" ("code") `,
    );
    await queryRunner.query(
      `CREATE TABLE "promo_code_usages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "promo_code_id" uuid NOT NULL, "user_id" uuid NOT NULL, "discount_applied" numeric(19,4) NOT NULL, "original_amount" numeric(19,4) NOT NULL, "final_amount" numeric(19,4) NOT NULL, "currency" character(3) NOT NULL DEFAULT 'USD', "invoice_id" uuid, "metadata" jsonb, CONSTRAINT "ck_promo_code_usages__conu5p" CHECK ("discount_applied" >= 0 AND "original_amount" >= 0 AND "final_amount" >= 0), CONSTRAINT "pk_promo_code_usages__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_promo_code_usages__promo_code_id_user_id" ON "promo_code_usages" ("promo_code_id", "user_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."phone_verification_kind" AS ENUM('login', 'verification')`,
    );
    await queryRunner.query(
      `CREATE TABLE "phone_verifications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "phone" character varying(32) NOT NULL, "code_hash" character varying(80) NOT NULL, "kind" "public"."phone_verification_kind" NOT NULL, "attempts" integer NOT NULL DEFAULT '0', "verified" boolean NOT NULL DEFAULT false, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "user_id" uuid, CONSTRAINT "pk_phone_verifications__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_phone_verifications__expires_at" ON "phone_verifications" ("expires_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_phone_verifications__phone_kind" ON "phone_verifications" ("phone", "kind") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."oauth_provider" AS ENUM('google', 'microsoft', 'github', 'apple', 'splitwise')`,
    );
    await queryRunner.query(
      `CREATE TABLE "oauth_connections" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "provider" "public"."oauth_provider" NOT NULL, "email" citext NOT NULL, "provider_account_id" character varying(128), "access_token_encrypted" text, "refresh_token_encrypted" text, "token_expires_at" TIMESTAMP WITH TIME ZONE, "scopes" text array NOT NULL DEFAULT '{}'::text[], "is_active" boolean NOT NULL DEFAULT true, "last_synced_at" TIMESTAMP WITH TIME ZONE, "metadata" jsonb, CONSTRAINT "uq_oauth_connections__user_id_provider" UNIQUE ("user_id", "provider"), CONSTRAINT "pk_oauth_connections__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_oauth_connections__provider_account_id_provider" ON "oauth_connections" ("provider_account_id", "provider") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."notification_kind" AS ENUM('budget_alert', 'spending_limit_warning', 'spending_limit_exceeded', 'payment_reminder', 'due_repayment', 'recurring_transaction_created', 'ledger_expense_added', 'ledger_settlement_requested', 'ledger_settlement_completed', 'allowance_created', 'allowance_updated', 'allowance_paid', 'allowance_payment_failed', 'household_role_changed', 'household_invitation', 'removed_from_household', 'connection_request', 'connection_accepted', 'invitation_accepted', 'ai_insight', 'anomaly_detected', 'import_completed', 'email_sync_completed', 'system', 'subscription_renewed', 'subscription_expiring', 'account_suspended', 'account_restored')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."notification_status" AS ENUM('unread', 'read', 'dismissed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "notifications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "kind" "public"."notification_kind" NOT NULL, "status" "public"."notification_status" NOT NULL DEFAULT 'unread', "title" character varying(255) NOT NULL, "body" text, "data" jsonb, "read_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "pk_notifications__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_notifications__user_id_status" ON "notifications" ("user_id", "status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_notifications__user_id_created_at" ON "notifications" ("user_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "notification_preferences" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "kind" "public"."notification_kind" NOT NULL, "in_app" boolean NOT NULL DEFAULT true, "email" boolean NOT NULL DEFAULT true, "push" boolean NOT NULL DEFAULT false, CONSTRAINT "uq_notification_preferences__user_id_kind" UNIQUE ("user_id", "kind"), CONSTRAINT "pk_notification_preferences__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "mcp_oauth_clients" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "client_id" character varying(64) NOT NULL, "client_name" character varying(200) NOT NULL, "redirect_uris" text array NOT NULL, "scopes" text array NOT NULL DEFAULT '{}'::text[], CONSTRAINT "uq_mcp_oauth_clients__client_id" UNIQUE ("client_id"), CONSTRAINT "pk_mcp_oauth_clients__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "mcp_auth_codes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "code_hash" character varying(64) NOT NULL, "client_id" character varying(64) NOT NULL, "user_id" uuid NOT NULL, "redirect_uri" text NOT NULL, "code_challenge" character varying(128) NOT NULL, "scopes" text array NOT NULL DEFAULT '{}'::text[], "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "used_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "uq_mcp_auth_codes__code_hash" UNIQUE ("code_hash"), CONSTRAINT "pk_mcp_auth_codes__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_mcp_auth_codes__expires_at" ON "mcp_auth_codes" ("expires_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "ledger_comments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "group_id" uuid NOT NULL, "entry_id" uuid, "author_user_id" uuid NOT NULL, "parent_comment_id" uuid, "content" text NOT NULL, "is_edited" boolean NOT NULL DEFAULT false, CONSTRAINT "pk_ledger_comments__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_ledger_comments__entry_id" ON "ledger_comments" ("entry_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_ledger_comments__group_id_created_at" ON "ledger_comments" ("group_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."job_kind" AS ENUM('email_sync', 'transaction_import', 'document_processing', 'report_generation', 'insights_generation', 'budget_refresh', 'notification_digest', 'cache_cleanup', 'backup_verification', 'account_reconciliation', 'data_export', 'recurring_run', 'allowance_payout', 'category_recalibration')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."job_status" AS ENUM('waiting', 'active', 'delayed', 'paused', 'completed', 'failed', 'stuck', 'cancelled')`,
    );
    await queryRunner.query(`CREATE TYPE "public"."job_priority" AS ENUM('1', '2', '3', '4')`);
    await queryRunner.query(
      `CREATE TABLE "jobs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid, "kind" "public"."job_kind" NOT NULL, "status" "public"."job_status" NOT NULL DEFAULT 'waiting', "priority" "public"."job_priority" NOT NULL DEFAULT '2', "payload" jsonb, "attempts" integer NOT NULL DEFAULT '0', "max_attempts" integer NOT NULL DEFAULT '3', "scheduled_at" TIMESTAMP WITH TIME ZONE, "started_at" TIMESTAMP WITH TIME ZONE, "completed_at" TIMESTAMP WITH TIME ZONE, "error_message" text, "result" jsonb, CONSTRAINT "ck_jobs__81hb1v" CHECK ("max_attempts" > 0), CONSTRAINT "ck_jobs__gezw3v" CHECK ("attempts" >= 0), CONSTRAINT "pk_jobs__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "ix_jobs__user_id" ON "jobs" ("user_id") `);
    await queryRunner.query(
      `CREATE INDEX "ix_jobs__status_scheduled_at" ON "jobs" ("status", "scheduled_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."job_log_level" AS ENUM('debug', 'info', 'warn', 'error')`,
    );
    await queryRunner.query(
      `CREATE TABLE "job_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "job_id" uuid NOT NULL, "level" "public"."job_log_level" NOT NULL, "message" text NOT NULL, "data" jsonb, CONSTRAINT "pk_job_logs__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_job_logs__job_id_created_at" ON "job_logs" ("job_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "invoice_line_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "invoice_id" uuid NOT NULL, "description" character varying(500) NOT NULL, "quantity" integer NOT NULL DEFAULT '1', "unit_price" numeric(19,4) NOT NULL, "amount" numeric(19,4) NOT NULL, "sort_order" integer NOT NULL DEFAULT '0', CONSTRAINT "ck_invoice_line_items__dyffbf" CHECK ("quantity" > 0 AND "unit_price" >= 0 AND "amount" >= 0), CONSTRAINT "pk_invoice_line_items__id" PRIMARY KEY ("id")); COMMENT ON COLUMN "invoice_line_items"."unit_price" IS 'Unit price in invoice currency'`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_invoice_line_items__invoice_id_sort_order" ON "invoice_line_items" ("invoice_id", "sort_order") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."invoice_status" AS ENUM('draft', 'open', 'paid', 'void', 'uncollectible')`,
    );
    await queryRunner.query(
      `CREATE TABLE "invoices" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "invoice_number" character varying(64) NOT NULL, "stripe_invoice_id" character varying(64), "status" "public"."invoice_status" NOT NULL DEFAULT 'draft', "tier" "public"."subscription_tier" NOT NULL, "billing_cycle" "public"."billing_cycle" NOT NULL, "subtotal" numeric(19,4) NOT NULL, "tax" numeric(19,4) NOT NULL DEFAULT '0', "discount" numeric(19,4) NOT NULL DEFAULT '0', "total" numeric(19,4) NOT NULL, "currency" character(3) NOT NULL DEFAULT 'USD', "period_start" TIMESTAMP WITH TIME ZONE NOT NULL, "period_end" TIMESTAMP WITH TIME ZONE NOT NULL, "due_date" TIMESTAMP WITH TIME ZONE, "paid_at" TIMESTAMP WITH TIME ZONE, "payment_method" character varying(60), "receipt_url" character varying(1024), "pdf_url" character varying(1024), "metadata" jsonb, CONSTRAINT "ck_invoices__u51b9t" CHECK ("currency" = upper("currency") AND length("currency") = 3), CONSTRAINT "ck_invoices__lqe1f1" CHECK ("total" >= 0 AND "subtotal" >= 0 AND "tax" >= 0 AND "discount" >= 0), CONSTRAINT "pk_invoices__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "ix_invoices__invoice_number" ON "invoices" ("invoice_number") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "ix_invoices__stripe_invoice_id__partial" ON "invoices" ("stripe_invoice_id") WHERE "stripe_invoice_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_invoices__user_id_status" ON "invoices" ("user_id", "status") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."invitation_status" AS ENUM('pending', 'accepted', 'expired', 'revoked')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."invitation_kind" AS ENUM('app', 'ledger_group', 'household')`,
    );
    await queryRunner.query(
      `CREATE TABLE "invitations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "invited_by_user_id" uuid NOT NULL, "email" citext NOT NULL, "phone" character varying(32), "invited_name" character varying(120), "status" "public"."invitation_status" NOT NULL DEFAULT 'pending', "kind" "public"."invitation_kind" NOT NULL, "target_id" uuid, "token_hash" character varying(64) NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "accepted_at" TIMESTAMP WITH TIME ZONE, "accepted_by_user_id" uuid, "message" text, "metadata" jsonb, CONSTRAINT "pk_invitations__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_invitations__target_id" ON "invitations" ("target_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "ix_invitations__token_hash" ON "invitations" ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_invitations__invited_by_user_id_status" ON "invitations" ("invited_by_user_id", "status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_invitations__email_kind_status" ON "invitations" ("email", "kind", "status") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."investment_instrument" AS ENUM('stock', 'etf', 'mutual_fund', 'bond', 'crypto', 'fixed_deposit', 'real_estate', 'precious_metal', 'other')`,
    );
    await queryRunner.query(
      `CREATE TABLE "investment_lots" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "user_id" uuid NOT NULL, "account_id" uuid NOT NULL, "name" character varying(120) NOT NULL, "symbol" character varying(32), "instrument" "public"."investment_instrument" NOT NULL, "quantity" numeric(28,10) NOT NULL, "invested_amount" numeric(19,4) NOT NULL, "current_value" numeric(19,4) NOT NULL, "currency" character(3) NOT NULL DEFAULT 'USD', "purchase_date" date NOT NULL, "maturity_date" date, "broker" character varying(120), "external_account_ref" character varying(64), "price_updated_at" TIMESTAMP WITH TIME ZONE, "metadata" jsonb, "notes" text, CONSTRAINT "ck_investment_lots__iqxrrq" CHECK ("current_value" >= 0), CONSTRAINT "ck_investment_lots__ri8jpq" CHECK ("invested_amount" >= 0), CONSTRAINT "ck_investment_lots__hjcq7x" CHECK ("quantity" > 0), CONSTRAINT "pk_investment_lots__id" PRIMARY KEY ("id")); COMMENT ON COLUMN "investment_lots"."invested_amount" IS 'Total cost basis at purchase'; COMMENT ON COLUMN "investment_lots"."current_value" IS 'Last-known market value across the lot'`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_investment_lots__account_id" ON "investment_lots" ("account_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_investment_lots__user_id_instrument" ON "investment_lots" ("user_id", "instrument") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."import_source_kind" AS ENUM('csv', 'excel', 'pdf', 'email', 'api', 'ofx')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."import_status" AS ENUM('pending', 'processing', 'completed', 'partially_completed', 'failed')`,
    );
    await queryRunner.query(
      `CREATE TABLE "import_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "file_name" character varying(500) NOT NULL, "source_kind" "public"."import_source_kind" NOT NULL, "file_size_bytes" bigint, "file_path" character varying(1024), "status" "public"."import_status" NOT NULL DEFAULT 'pending', "total_records" integer NOT NULL DEFAULT '0', "successful_records" integer NOT NULL DEFAULT '0', "failed_records" integer NOT NULL DEFAULT '0', "duplicate_records" integer NOT NULL DEFAULT '0', "errors" jsonb, "metadata" jsonb, "started_at" TIMESTAMP WITH TIME ZONE, "completed_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "pk_import_logs__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "ix_import_logs__status" ON "import_logs" ("status") `);
    await queryRunner.query(
      `CREATE INDEX "ix_import_logs__user_id_created_at" ON "import_logs" ("user_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "household_account_shares" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "household_id" uuid NOT NULL, "account_id" uuid NOT NULL, "is_shared" boolean NOT NULL DEFAULT false, "visible_to" uuid array NOT NULL DEFAULT '{}'::uuid[], "hidden_from" uuid array NOT NULL DEFAULT '{}'::uuid[], CONSTRAINT "uq_household_account_shares__household_id_account_id" UNIQUE ("household_id", "account_id"), CONSTRAINT "pk_household_account_shares__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."generated_report_status" AS ENUM('pending', 'generating', 'completed', 'failed', 'expired')`,
    );
    await queryRunner.query(
      `CREATE TABLE "generated_reports" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "report_id" uuid, "format" "public"."report_format" NOT NULL, "status" "public"."generated_report_status" NOT NULL DEFAULT 'pending', "file_path" character varying(1024), "file_size_bytes" bigint, "error_message" text, "completed_at" TIMESTAMP WITH TIME ZONE, "expires_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "pk_generated_reports__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_generated_reports__report_id" ON "generated_reports" ("report_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_generated_reports__user_id_created_at" ON "generated_reports" ("user_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."email_provider" AS ENUM('gmail', 'outlook', 'yahoo', 'imap', 'other')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."email_connection_status" AS ENUM('connected', 'disconnected', 'syncing', 'error', 'expired')`,
    );
    await queryRunner.query(
      `CREATE TABLE "email_connections" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "user_id" uuid NOT NULL, "email" citext NOT NULL, "provider" "public"."email_provider" NOT NULL, "imap_password_encrypted" text, "access_token_encrypted" text, "refresh_token_encrypted" text, "token_expires_at" TIMESTAMP WITH TIME ZONE, "imap_host" character varying(255), "imap_port" integer, "use_tls" boolean NOT NULL DEFAULT true, "status" "public"."email_connection_status" NOT NULL DEFAULT 'disconnected', "error_message" character varying(500), "last_sync_at" TIMESTAMP WITH TIME ZONE, "last_sync_history_id" character varying(255), "transactions_extracted" bigint NOT NULL DEFAULT '0', "orders_extracted" bigint NOT NULL DEFAULT '0', "auto_sync" boolean NOT NULL DEFAULT true, "preferences" jsonb, CONSTRAINT "uq_email_connections__user_id_email" UNIQUE ("user_id", "email"), CONSTRAINT "ck_email_connections__kxzl8o" CHECK (("imap_port" IS NULL) OR ("imap_port" BETWEEN 1 AND 65535)), CONSTRAINT "pk_email_connections__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_email_connections__user_id_status" ON "email_connections" ("user_id", "status") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."email_parsing_status" AS ENUM('pending', 'processing', 'success', 'failed', 'skipped', 'manually_edited')`,
    );
    await queryRunner.query(
      `CREATE TABLE "email_messages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "connection_id" uuid NOT NULL, "message_id" character varying(200) NOT NULL, "thread_id" character varying(200), "from_address" character varying(500) NOT NULL, "to_address" character varying(500), "subject" character varying(1000) NOT NULL, "email_date" TIMESTAMP WITH TIME ZONE NOT NULL, "text_content" text, "html_content" text, "headers" jsonb, "parsing_status" "public"."email_parsing_status" NOT NULL DEFAULT 'pending', "parsed_at" TIMESTAMP WITH TIME ZONE, "parse_attempts" integer NOT NULL DEFAULT '0', "parsing_error" text, "labels" text array NOT NULL DEFAULT '{}'::text[], "is_starred" boolean NOT NULL DEFAULT false, "is_archived" boolean NOT NULL DEFAULT false, "attachment_count" integer, "body_size_bytes" integer, CONSTRAINT "uq_email_messages__connection_id_message_id" UNIQUE ("connection_id", "message_id"), CONSTRAINT "pk_email_messages__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_email_messages__thread_id" ON "email_messages" ("thread_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_email_messages__connection_id_parsing_status" ON "email_messages" ("connection_id", "parsing_status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_email_messages__user_id_email_date" ON "email_messages" ("user_id", "email_date") `,
    );
    await queryRunner.query(
      `CREATE TABLE "email_extracted_transactions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "email_message_id" uuid NOT NULL, "amount" numeric(19,4) NOT NULL, "currency" character(3) NOT NULL DEFAULT 'USD', "transaction_date" date NOT NULL, "description" character varying(500) NOT NULL, "merchant_name" character varying(255), "type" "public"."transaction_type" NOT NULL, "confidence" numeric(5,4) NOT NULL, "committed_transaction_id" uuid, "ai_provider" character varying(40) NOT NULL, "ai_model" character varying(80), "raw_data" jsonb, "user_edits" jsonb, CONSTRAINT "ck_email_extracted_transactions__bmw3be" CHECK ("confidence" BETWEEN 0 AND 1), CONSTRAINT "ck_email_extracted_transactions__yms56h" CHECK ("amount" >= 0), CONSTRAINT "pk_email_extracted_transactions__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_email_extracted_transactions__committed_transaction_id" ON "email_extracted_transactions" ("committed_transaction_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_email_extracted_transactions__email_message_id" ON "email_extracted_transactions" ("email_message_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."document_review_status" AS ENUM('pending', 'resolved')`,
    );
    await queryRunner.query(
      `CREATE TABLE "document_processing_reviews" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "request_id" uuid NOT NULL, "response_id" uuid NOT NULL, "user_id" uuid NOT NULL, "status" "public"."document_review_status" NOT NULL DEFAULT 'pending', "reason" text NOT NULL, "priority" character varying(32), "resolution_notes" text, "resolved_by_user_id" uuid, "resolved_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "pk_document_processing_reviews__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_document_processing_reviews__user_id_status" ON "document_processing_reviews" ("user_id", "status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_document_processing_reviews__response_id" ON "document_processing_reviews" ("response_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_document_processing_reviews__request_id" ON "document_processing_reviews" ("request_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "deleted_users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "original_user_id" uuid NOT NULL, "reason" character varying(255), "encrypted_metadata" text, "deleted_at" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "pk_deleted_users__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "ix_deleted_users__original_user_id" ON "deleted_users" ("original_user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "chat_conversations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "user_id" uuid NOT NULL, "title" character varying(255), "context_snapshot" jsonb, "last_message_at" TIMESTAMP WITH TIME ZONE, "is_archived" boolean NOT NULL DEFAULT false, CONSTRAINT "pk_chat_conversations__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_chat_conversations__user_id_created_at" ON "chat_conversations" ("user_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."chat_message_role" AS ENUM('user', 'assistant', 'system', 'tool')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."ai_provider" AS ENUM('openai', 'anthropic', 'ollama', 'gemini', 'none')`,
    );
    await queryRunner.query(
      `CREATE TABLE "chat_messages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "conversation_id" uuid NOT NULL, "role" "public"."chat_message_role" NOT NULL, "content" text NOT NULL, "provider" "public"."ai_provider", "model_used" character varying(120), "tokens_used" integer, "tool_calls" jsonb, "metadata" jsonb, CONSTRAINT "pk_chat_messages__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_chat_messages__conversation_id_created_at" ON "chat_messages" ("conversation_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."budget_scope" AS ENUM('overall', 'category', 'tag', 'account', 'group')`,
    );
    await queryRunner.query(`CREATE TABLE "budgets" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "user_id" uuid NOT NULL, "name" character varying(120) NOT NULL, "amount" numeric(19,4) NOT NULL, "currency" character(3) NOT NULL DEFAULT 'USD', "period" "public"."recurrence_period" NOT NULL, "scope" "public"."budget_scope" NOT NULL, "start_date" date NOT NULL, "end_date" date, "category_id" uuid, "tag_id" uuid, "account_id" uuid, "ledger_group_id" uuid, "is_active" boolean NOT NULL DEFAULT true, "alert_enabled" boolean NOT NULL DEFAULT false, "alert_threshold_percent" smallint NOT NULL DEFAULT '80', "ai_generated" boolean NOT NULL DEFAULT false, "auto_rollover" boolean NOT NULL DEFAULT true, "notes" text, "idempotency_key" character varying(120), CONSTRAINT "ck_budgets__7n1bq1" CHECK (("scope" = 'category' AND "category_id" IS NOT NULL) OR
   ("scope" = 'tag' AND "tag_id" IS NOT NULL) OR
   ("scope" = 'account' AND "account_id" IS NOT NULL) OR
   ("scope" = 'group' AND "ledger_group_id" IS NOT NULL) OR
   ("scope" = 'overall' AND "category_id" IS NULL AND "tag_id" IS NULL AND "account_id" IS NULL AND "ledger_group_id" IS NULL)), CONSTRAINT "ck_budgets__5hj9os" CHECK ("end_date" IS NULL OR "end_date" >= "start_date"), CONSTRAINT "ck_budgets__2lg6yx" CHECK ("alert_threshold_percent" BETWEEN 0 AND 200), CONSTRAINT "ck_budgets__yms56h" CHECK ("amount" >= 0), CONSTRAINT "pk_budgets__id" PRIMARY KEY ("id"))`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "ix_budgets__user_id_idempotency_key__partial" ON "budgets" ("user_id", "idempotency_key") WHERE "idempotency_key" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_budgets__user_id_is_active_start_date" ON "budgets" ("user_id", "is_active", "start_date") `,
    );
    await queryRunner.query(
      `CREATE TABLE "bank_statement_training_data" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "document_request_id" uuid, "raw_pdf_text_encrypted" text NOT NULL, "extracted_tables" jsonb, "pdf_metadata" jsonb, "extraction_method" character varying(40), "ai_extracted_data_encrypted" text, "ai_confidence" numeric(5,4), "user_corrected_data_encrypted" text, "corrected_fields" text array NOT NULL DEFAULT '{}'::text[], "was_edited" boolean NOT NULL DEFAULT false, "edited_at" TIMESTAMP WITH TIME ZONE, "bank_name" character varying(120), "statement_format" character varying(80), "statement_start_date" date, "statement_end_date" date, "account_number_encrypted" text, "extended_metadata_encrypted" text, "overall_confidence" numeric(5,4) NOT NULL DEFAULT '0', "is_valid_for_training" boolean NOT NULL DEFAULT false, "training_weight" numeric(5,2) NOT NULL DEFAULT '1', "quality_level" character varying(20), "processing_time_ms" integer, "tokens_used" integer, "processing_cost" numeric(19,4) NOT NULL DEFAULT '0', "user_consented_to_training" boolean NOT NULL DEFAULT true, "data_anonymized" boolean NOT NULL DEFAULT false, "transaction_count" integer, "correct_transaction_count" integer, "extraction_accuracy" numeric(5,4), "extraction_errors" jsonb, "parser_notes" text, CONSTRAINT "ck_bank_statement_training_data__o72g4k" CHECK ("processing_cost" >= 0), CONSTRAINT "ck_bank_statement_training_data__1udlwo" CHECK ("training_weight" >= 0), CONSTRAINT "ck_bank_statement_training_data__i5zg8f" CHECK ("extraction_accuracy" IS NULL OR ("extraction_accuracy" BETWEEN 0 AND 1)), CONSTRAINT "ck_bank_statement_training_data__pbemv8" CHECK ("overall_confidence" BETWEEN 0 AND 1), CONSTRAINT "ck_bank_statement_training_data__vwx9ov" CHECK ("ai_confidence" IS NULL OR ("ai_confidence" BETWEEN 0 AND 1)), CONSTRAINT "pk_bank_statement_training_data__id" PRIMARY KEY ("id")); COMMENT ON COLUMN "bank_statement_training_data"."extended_metadata_encrypted" IS 'Encrypted JSON containing PII (account holder name, address, tax ID, etc.)'; COMMENT ON COLUMN "bank_statement_training_data"."processing_cost" IS 'Processing cost in USD-equivalent'`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_bank_statement_training_data__document_request_id" ON "bank_statement_training_data" ("document_request_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_bank_statement_training_data__user_id_created_at" ON "bank_statement_training_data" ("user_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."audit_entity_kind" AS ENUM('user', 'session', 'account', 'transaction', 'category', 'tag', 'budget', 'investment_lot', 'reminder', 'ledger_group', 'ledger_entry', 'household', 'household_member', 'allowance', 'spending_limit', 'privacy_rule', 'subscription', 'invoice', 'api_token', 'oauth_connection', 'email_connection', 'document_processing_request', 'report', 'reconciliation', 'ai_config', 'feature_flag', 'user_feature_override')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."audit_action" AS ENUM('create', 'update', 'delete', 'restore', 'login', 'logout', 'login_failed', 'password_changed', 'password_reset_requested', 'two_factor_enabled', 'two_factor_disabled', 'export', 'import', 'role_changed', 'ownership_transferred', 'invitation_sent', 'invitation_accepted', 'invitation_revoked', 'member_removed', 'member_suspended', 'member_restored', 'settled', 'reconciled', 'reviewed', 'encryption_key_rotated', 'mcp_tool_called')`,
    );
    await queryRunner.query(
      `CREATE TABLE "audit_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid, "entity_kind" "public"."audit_entity_kind" NOT NULL, "entity_id" uuid NOT NULL, "action" "public"."audit_action" NOT NULL, "old_value" jsonb, "new_value" jsonb, "ip_address" inet, "user_agent" text, "metadata" jsonb, CONSTRAINT "pk_audit_logs__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_audit_logs__user_id_created_at" ON "audit_logs" ("user_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_audit_logs__entity_kind_entity_id_created_at" ON "audit_logs" ("entity_kind", "entity_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."api_token_scope" AS ENUM('read', 'write', 'admin')`,
    );
    await queryRunner.query(
      `CREATE TABLE "api_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "name" character varying(200) NOT NULL, "token_prefix" character varying(16) NOT NULL, "token_hash" character varying(64) NOT NULL, "scopes" "public"."api_token_scope" array NOT NULL DEFAULT '{read}', "expires_at" TIMESTAMP WITH TIME ZONE, "revoked_at" TIMESTAMP WITH TIME ZONE, "last_used_at" TIMESTAMP WITH TIME ZONE, "last_used_ip" inet, CONSTRAINT "uq_api_tokens__token_hash" UNIQUE ("token_hash"), CONSTRAINT "pk_api_tokens__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_api_tokens__user_id_revoked_at" ON "api_tokens" ("user_id", "revoked_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."allowance_frequency" AS ENUM('daily', 'weekly', 'biweekly', 'monthly')`,
    );
    await queryRunner.query(
      `CREATE TABLE "allowances" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "household_id" uuid NOT NULL, "member_user_id" uuid NOT NULL, "amount" numeric(19,4) NOT NULL, "currency" character(3) NOT NULL DEFAULT 'USD', "frequency" "public"."allowance_frequency" NOT NULL, "next_payment_date" date NOT NULL, "last_payment_date" date, "is_active" boolean NOT NULL DEFAULT true, "start_date" date NOT NULL, "end_date" date, "payout_account_id" uuid, "auto_create" boolean NOT NULL DEFAULT true, "description" text, "created_by_user_id" uuid NOT NULL, CONSTRAINT "ck_allowances__jg4ane" CHECK ("amount" > 0), CONSTRAINT "pk_allowances__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_allowances__next_payment_date" ON "allowances" ("next_payment_date") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_allowances__member_user_id_is_active" ON "allowances" ("member_user_id", "is_active") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_allowances__household_id_is_active" ON "allowances" ("household_id", "is_active") `,
    );
    await queryRunner.query(
      `CREATE TABLE "ai_configs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "provider" "public"."ai_provider" NOT NULL, "api_key_encrypted" text NOT NULL, "model_override" character varying(120), "api_endpoint" character varying(512), "timeout" integer, "model_parameters" jsonb, "features" text array NOT NULL DEFAULT '{}'::text[], "is_active" boolean NOT NULL DEFAULT true, "error_message" text, "last_used_at" TIMESTAMP WITH TIME ZONE, "extra_config" jsonb, CONSTRAINT "uq_ai_configs__user_id_provider" UNIQUE ("user_id", "provider"), CONSTRAINT "pk_ai_configs__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "ix_ai_configs__user_id" ON "ai_configs" ("user_id") `);
    await queryRunner.query(
      `CREATE TYPE "public"."ai_categorization_feedback_kind" AS ENUM('accept', 'reject', 'correct')`,
    );
    await queryRunner.query(
      `CREATE TABLE "ai_categorization_feedback" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "transaction_id" uuid NOT NULL, "suggested_category_id" uuid, "accepted_category_id" uuid, "kind" "public"."ai_categorization_feedback_kind" NOT NULL, "confidence" numeric(5,4), "notes" text, CONSTRAINT "pk_ai_categorization_feedback__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_ai_categorization_feedback__transaction_id" ON "ai_categorization_feedback" ("transaction_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_ai_categorization_feedback__user_id_created_at" ON "ai_categorization_feedback" ("user_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."addon_kind" AS ENUM('extra_storage', 'extra_transactions', 'extra_api_calls', 'extra_users', 'extra_reports', 'priority_support', 'custom_feature')`,
    );
    await queryRunner.query(
      `CREATE TABLE "addon_catalog" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "slug" character varying(80) NOT NULL, "name" character varying(120) NOT NULL, "description" text, "kind" "public"."addon_kind" NOT NULL, "price" numeric(19,4) NOT NULL, "currency" character(3) NOT NULL DEFAULT 'USD', "quantity" integer, "unit" character varying(40), "is_recurring" boolean NOT NULL DEFAULT true, "billing_cycle" "public"."billing_cycle", "validity_days" integer, "is_active" boolean NOT NULL DEFAULT true, "sort_order" integer NOT NULL DEFAULT '0', "stripe_price_id" character varying(64), "metadata" jsonb, CONSTRAINT "ck_addon_catalog__u51b9t" CHECK ("currency" = upper("currency") AND length("currency") = 3), CONSTRAINT "ck_addon_catalog__2k6nw4" CHECK ("price" >= 0), CONSTRAINT "pk_addon_catalog__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "ix_addon_catalog__slug" ON "addon_catalog" ("slug") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."addon_status" AS ENUM('active', 'expired', 'canceled')`,
    );
    await queryRunner.query(
      `CREATE TABLE "addons" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "catalog_id" uuid, "name" character varying(120) NOT NULL, "kind" "public"."addon_kind" NOT NULL, "status" "public"."addon_status" NOT NULL DEFAULT 'active', "price" numeric(19,4) NOT NULL, "currency" character(3) NOT NULL DEFAULT 'USD', "is_recurring" boolean NOT NULL DEFAULT false, "quantity" integer, "unit" character varying(40), "stripe_subscription_item_id" character varying(64), "valid_from" TIMESTAMP WITH TIME ZONE, "valid_until" TIMESTAMP WITH TIME ZONE, "purchased_at" TIMESTAMP WITH TIME ZONE, "canceled_at" TIMESTAMP WITH TIME ZONE, "metadata" jsonb, CONSTRAINT "ck_addons__u51b9t" CHECK ("currency" = upper("currency") AND length("currency") = 3), CONSTRAINT "ck_addons__2k6nw4" CHECK ("price" >= 0), CONSTRAINT "pk_addons__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_addons__user_id_status" ON "addons" ("user_id", "status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "account_balance_snapshots" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "account_id" uuid NOT NULL, "snapshot_date" date NOT NULL, "balance" numeric(19,4) NOT NULL, "is_manual_entry" boolean NOT NULL DEFAULT true, "notes" text, "recorded_by_user_id" uuid, CONSTRAINT "uq_account_balance_snapshots__account_id_snapshot_date" UNIQUE ("account_id", "snapshot_date"), CONSTRAINT "pk_account_balance_snapshots__id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_account_balance_snapshots__account_id_snapshot_date" ON "account_balance_snapshots" ("account_id", "snapshot_date") `,
    );
    await queryRunner.query(
      `ALTER TABLE "user_settings" ADD CONSTRAINT "fk_user_settings__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "tier_feature_access" ADD CONSTRAINT "fk_tier_feature_access__feature_flag_id" FOREIGN KEY ("feature_flag_id") REFERENCES "feature_flags"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_feature_overrides" ADD CONSTRAINT "fk_user_feature_overrides__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_feature_overrides" ADD CONSTRAINT "fk_user_feature_overrides__feature_flag_id" FOREIGN KEY ("feature_flag_id") REFERENCES "feature_flags"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_feature_overrides" ADD CONSTRAINT "fk_user_feature_overrides__granted_by_user_id" FOREIGN KEY ("granted_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_dashboard_preferences" ADD CONSTRAINT "fk_user_dashboard_preferences__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_connections" ADD CONSTRAINT "fk_user_connections__user_id_low" FOREIGN KEY ("user_id_low") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_connections" ADD CONSTRAINT "fk_user_connections__user_id_high" FOREIGN KEY ("user_id_high") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "categories" ADD CONSTRAINT "fk_categories__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "categories" ADD CONSTRAINT "fk_categories__parent_id" FOREIGN KEY ("parent_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_category_preferences" ADD CONSTRAINT "fk_user_category_preferences__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_category_preferences" ADD CONSTRAINT "fk_user_category_preferences__category_id" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "usage_tracking" ADD CONSTRAINT "fk_usage_tracking__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "two_factor_backup_codes" ADD CONSTRAINT "fk_two_factor_backup_codes__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD CONSTRAINT "fk_accounts__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD CONSTRAINT "fk_accounts__linked_to_account_id" FOREIGN KEY ("linked_to_account_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_responses" ADD CONSTRAINT "fk_document_processing_responses__request_id" FOREIGN KEY ("request_id") REFERENCES "document_processing_requests"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_responses" ADD CONSTRAINT "fk_document_processing_responses__edited_by_user_id" FOREIGN KEY ("edited_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_requests" ADD CONSTRAINT "fk_document_processing_requests__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_requests" ADD CONSTRAINT "fk_document_processing_requests__account_id" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_requests" ADD CONSTRAINT "fk_document_processing_requests__original_request_id" FOREIGN KEY ("original_request_id") REFERENCES "document_processing_requests"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "household_members" ADD CONSTRAINT "fk_household_members__household_id" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "household_members" ADD CONSTRAINT "fk_household_members__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "households" ADD CONSTRAINT "fk_households__owner_user_id" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_groups" ADD CONSTRAINT "fk_ledger_groups__owner_user_id" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_groups" ADD CONSTRAINT "fk_ledger_groups__household_id" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_group_members" ADD CONSTRAINT "fk_ledger_group_members__group_id" FOREIGN KEY ("group_id") REFERENCES "ledger_groups"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_group_members" ADD CONSTRAINT "fk_ledger_group_members__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_line_items" ADD CONSTRAINT "fk_transaction_line_items__transaction_id" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_line_items" ADD CONSTRAINT "fk_transaction_line_items__category_id" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_split_line_items" ADD CONSTRAINT "fk_ledger_split_line_items__split_id" FOREIGN KEY ("split_id") REFERENCES "ledger_entry_splits"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_split_line_items" ADD CONSTRAINT "fk_ledger_split_line_items__line_item_id" FOREIGN KEY ("line_item_id") REFERENCES "transaction_line_items"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entry_splits" ADD CONSTRAINT "fk_ledger_entry_splits__entry_id" FOREIGN KEY ("entry_id") REFERENCES "ledger_entries"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entry_splits" ADD CONSTRAINT "fk_ledger_entry_splits__member_id" FOREIGN KEY ("member_id") REFERENCES "ledger_group_members"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entry_attachments" ADD CONSTRAINT "fk_ledger_entry_attachments__entry_id" FOREIGN KEY ("entry_id") REFERENCES "ledger_entries"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entry_attachments" ADD CONSTRAINT "fk_ledger_entry_attachments__uploaded_by_user_id" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "recurrence_rules" ADD CONSTRAINT "fk_recurrence_rules__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entries" ADD CONSTRAINT "fk_ledger_entries__group_id" FOREIGN KEY ("group_id") REFERENCES "ledger_groups"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entries" ADD CONSTRAINT "fk_ledger_entries__paid_by_member_id" FOREIGN KEY ("paid_by_member_id") REFERENCES "ledger_group_members"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entries" ADD CONSTRAINT "fk_ledger_entries__category_id" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entries" ADD CONSTRAINT "fk_ledger_entries__recurrence_rule_id" FOREIGN KEY ("recurrence_rule_id") REFERENCES "recurrence_rules"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entries" ADD CONSTRAINT "fk_ledger_entries__settlement_for_entry_id" FOREIGN KEY ("settlement_for_entry_id") REFERENCES "ledger_entries"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entries" ADD CONSTRAINT "fk_ledger_entries__transaction_id" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entries" ADD CONSTRAINT "fk_ledger_entries__created_by_user_id" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entries" ADD CONSTRAINT "fk_ledger_entries__updated_by_user_id" FOREIGN KEY ("updated_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_attachments" ADD CONSTRAINT "fk_transaction_attachments__transaction_id" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_attachments" ADD CONSTRAINT "fk_transaction_attachments__uploaded_by_user_id" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "tags" ADD CONSTRAINT "fk_tags__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_tags" ADD CONSTRAINT "fk_transaction_tags__transaction_id" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_tags" ADD CONSTRAINT "fk_transaction_tags__tag_id" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "fk_transactions__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "fk_transactions__account_id" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "fk_transactions__category_id" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "fk_transactions__transfer_to_account_id" FOREIGN KEY ("transfer_to_account_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "fk_transactions__transfer_pair_id" FOREIGN KEY ("transfer_pair_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "fk_transactions__merged_into_id" FOREIGN KEY ("merged_into_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "fk_transactions__document_request_id" FOREIGN KEY ("document_request_id") REFERENCES "document_processing_requests"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "fk_transactions__recurrence_rule_id" FOREIGN KEY ("recurrence_rule_id") REFERENCES "recurrence_rules"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "fk_transactions__ledger_entry_id" FOREIGN KEY ("ledger_entry_id") REFERENCES "ledger_entries"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "fk_transactions__created_by_user_id" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "fk_transactions__updated_by_user_id" FOREIGN KEY ("updated_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_privacy_rules" ADD CONSTRAINT "fk_transaction_privacy_rules__household_id" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_privacy_rules" ADD CONSTRAINT "fk_transaction_privacy_rules__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_patterns" ADD CONSTRAINT "fk_transaction_patterns__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_patterns" ADD CONSTRAINT "fk_transaction_patterns__suggested_category_id" FOREIGN KEY ("suggested_category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" ADD CONSTRAINT "fk_subscriptions__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "spending_limits" ADD CONSTRAINT "fk_spending_limits__household_id" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "spending_limits" ADD CONSTRAINT "fk_spending_limits__created_by_user_id" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "spending_limits" ADD CONSTRAINT "fk_spending_limits__category_id" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "spending_limits" ADD CONSTRAINT "fk_spending_limits__account_id" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "spending_limits" ADD CONSTRAINT "fk_spending_limits__member_user_id" FOREIGN KEY ("member_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD CONSTRAINT "fk_sessions__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reports" ADD CONSTRAINT "fk_reports__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "report_shares" ADD CONSTRAINT "fk_report_shares__report_id" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "report_shares" ADD CONSTRAINT "fk_report_shares__shared_with_user_id" FOREIGN KEY ("shared_with_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reminders" ADD CONSTRAINT "fk_reminders__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reminders" ADD CONSTRAINT "fk_reminders__recurrence_rule_id" FOREIGN KEY ("recurrence_rule_id") REFERENCES "recurrence_rules"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reminders" ADD CONSTRAINT "fk_reminders__category_id" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reminders" ADD CONSTRAINT "fk_reminders__account_id" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "promo_codes" ADD CONSTRAINT "fk_promo_codes__created_by_user_id" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "promo_code_usages" ADD CONSTRAINT "fk_promo_code_usages__promo_code_id" FOREIGN KEY ("promo_code_id") REFERENCES "promo_codes"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "promo_code_usages" ADD CONSTRAINT "fk_promo_code_usages__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "phone_verifications" ADD CONSTRAINT "fk_phone_verifications__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "oauth_connections" ADD CONSTRAINT "fk_oauth_connections__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notifications" ADD CONSTRAINT "fk_notifications__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification_preferences" ADD CONSTRAINT "fk_notification_preferences__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "mcp_auth_codes" ADD CONSTRAINT "fk_mcp_auth_codes__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_comments" ADD CONSTRAINT "fk_ledger_comments__group_id" FOREIGN KEY ("group_id") REFERENCES "ledger_groups"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_comments" ADD CONSTRAINT "fk_ledger_comments__entry_id" FOREIGN KEY ("entry_id") REFERENCES "ledger_entries"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_comments" ADD CONSTRAINT "fk_ledger_comments__author_user_id" FOREIGN KEY ("author_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_comments" ADD CONSTRAINT "fk_ledger_comments__parent_comment_id" FOREIGN KEY ("parent_comment_id") REFERENCES "ledger_comments"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "job_logs" ADD CONSTRAINT "fk_job_logs__job_id" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoice_line_items" ADD CONSTRAINT "fk_invoice_line_items__invoice_id" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "invoices" ADD CONSTRAINT "fk_invoices__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "invitations" ADD CONSTRAINT "fk_invitations__invited_by_user_id" FOREIGN KEY ("invited_by_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "invitations" ADD CONSTRAINT "fk_invitations__accepted_by_user_id" FOREIGN KEY ("accepted_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "investment_lots" ADD CONSTRAINT "fk_investment_lots__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "investment_lots" ADD CONSTRAINT "fk_investment_lots__account_id" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "import_logs" ADD CONSTRAINT "fk_import_logs__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "household_account_shares" ADD CONSTRAINT "fk_household_account_shares__household_id" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "household_account_shares" ADD CONSTRAINT "fk_household_account_shares__account_id" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "generated_reports" ADD CONSTRAINT "fk_generated_reports__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "generated_reports" ADD CONSTRAINT "fk_generated_reports__report_id" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "email_connections" ADD CONSTRAINT "fk_email_connections__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "email_messages" ADD CONSTRAINT "fk_email_messages__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "email_messages" ADD CONSTRAINT "fk_email_messages__connection_id" FOREIGN KEY ("connection_id") REFERENCES "email_connections"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "email_extracted_transactions" ADD CONSTRAINT "fk_email_extracted_transactions__email_message_id" FOREIGN KEY ("email_message_id") REFERENCES "email_messages"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "email_extracted_transactions" ADD CONSTRAINT "fk_email_extracted_transactions__committed_transaction_id" FOREIGN KEY ("committed_transaction_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_reviews" ADD CONSTRAINT "fk_document_processing_reviews__request_id" FOREIGN KEY ("request_id") REFERENCES "document_processing_requests"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_reviews" ADD CONSTRAINT "fk_document_processing_reviews__response_id" FOREIGN KEY ("response_id") REFERENCES "document_processing_responses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_reviews" ADD CONSTRAINT "fk_document_processing_reviews__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_reviews" ADD CONSTRAINT "fk_document_processing_reviews__resolved_by_user_id" FOREIGN KEY ("resolved_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_conversations" ADD CONSTRAINT "fk_chat_conversations__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_messages" ADD CONSTRAINT "fk_chat_messages__conversation_id" FOREIGN KEY ("conversation_id") REFERENCES "chat_conversations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "budgets" ADD CONSTRAINT "fk_budgets__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "budgets" ADD CONSTRAINT "fk_budgets__category_id" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "budgets" ADD CONSTRAINT "fk_budgets__tag_id" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "budgets" ADD CONSTRAINT "fk_budgets__account_id" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "budgets" ADD CONSTRAINT "fk_budgets__ledger_group_id" FOREIGN KEY ("ledger_group_id") REFERENCES "ledger_groups"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "bank_statement_training_data" ADD CONSTRAINT "fk_bank_statement_training_data__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "bank_statement_training_data" ADD CONSTRAINT "fk_bank_statement_training_data__document_request_id" FOREIGN KEY ("document_request_id") REFERENCES "document_processing_requests"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "api_tokens" ADD CONSTRAINT "fk_api_tokens__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "allowances" ADD CONSTRAINT "fk_allowances__household_id" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "allowances" ADD CONSTRAINT "fk_allowances__member_user_id" FOREIGN KEY ("member_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "allowances" ADD CONSTRAINT "fk_allowances__payout_account_id" FOREIGN KEY ("payout_account_id") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "allowances" ADD CONSTRAINT "fk_allowances__created_by_user_id" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ai_configs" ADD CONSTRAINT "fk_ai_configs__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ai_categorization_feedback" ADD CONSTRAINT "fk_ai_categorization_feedback__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ai_categorization_feedback" ADD CONSTRAINT "fk_ai_categorization_feedback__transaction_id" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ai_categorization_feedback" ADD CONSTRAINT "fk_ai_categorization_feedback__suggested_category_id" FOREIGN KEY ("suggested_category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ai_categorization_feedback" ADD CONSTRAINT "fk_ai_categorization_feedback__accepted_category_id" FOREIGN KEY ("accepted_category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "addons" ADD CONSTRAINT "fk_addons__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "addons" ADD CONSTRAINT "fk_addons__catalog_id" FOREIGN KEY ("catalog_id") REFERENCES "addon_catalog"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "account_balance_snapshots" ADD CONSTRAINT "fk_account_balance_snapshots__account_id" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "account_balance_snapshots" DROP CONSTRAINT "fk_account_balance_snapshots__account_id"`,
    );
    await queryRunner.query(`ALTER TABLE "addons" DROP CONSTRAINT "fk_addons__catalog_id"`);
    await queryRunner.query(`ALTER TABLE "addons" DROP CONSTRAINT "fk_addons__user_id"`);
    await queryRunner.query(
      `ALTER TABLE "ai_categorization_feedback" DROP CONSTRAINT "fk_ai_categorization_feedback__accepted_category_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ai_categorization_feedback" DROP CONSTRAINT "fk_ai_categorization_feedback__suggested_category_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ai_categorization_feedback" DROP CONSTRAINT "fk_ai_categorization_feedback__transaction_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ai_categorization_feedback" DROP CONSTRAINT "fk_ai_categorization_feedback__user_id"`,
    );
    await queryRunner.query(`ALTER TABLE "ai_configs" DROP CONSTRAINT "fk_ai_configs__user_id"`);
    await queryRunner.query(
      `ALTER TABLE "allowances" DROP CONSTRAINT "fk_allowances__created_by_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "allowances" DROP CONSTRAINT "fk_allowances__payout_account_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "allowances" DROP CONSTRAINT "fk_allowances__member_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "allowances" DROP CONSTRAINT "fk_allowances__household_id"`,
    );
    await queryRunner.query(`ALTER TABLE "api_tokens" DROP CONSTRAINT "fk_api_tokens__user_id"`);
    await queryRunner.query(
      `ALTER TABLE "bank_statement_training_data" DROP CONSTRAINT "fk_bank_statement_training_data__document_request_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bank_statement_training_data" DROP CONSTRAINT "fk_bank_statement_training_data__user_id"`,
    );
    await queryRunner.query(`ALTER TABLE "budgets" DROP CONSTRAINT "fk_budgets__ledger_group_id"`);
    await queryRunner.query(`ALTER TABLE "budgets" DROP CONSTRAINT "fk_budgets__account_id"`);
    await queryRunner.query(`ALTER TABLE "budgets" DROP CONSTRAINT "fk_budgets__tag_id"`);
    await queryRunner.query(`ALTER TABLE "budgets" DROP CONSTRAINT "fk_budgets__category_id"`);
    await queryRunner.query(`ALTER TABLE "budgets" DROP CONSTRAINT "fk_budgets__user_id"`);
    await queryRunner.query(
      `ALTER TABLE "chat_messages" DROP CONSTRAINT "fk_chat_messages__conversation_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_conversations" DROP CONSTRAINT "fk_chat_conversations__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_reviews" DROP CONSTRAINT "fk_document_processing_reviews__resolved_by_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_reviews" DROP CONSTRAINT "fk_document_processing_reviews__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_reviews" DROP CONSTRAINT "fk_document_processing_reviews__response_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_reviews" DROP CONSTRAINT "fk_document_processing_reviews__request_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "email_extracted_transactions" DROP CONSTRAINT "fk_email_extracted_transactions__committed_transaction_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "email_extracted_transactions" DROP CONSTRAINT "fk_email_extracted_transactions__email_message_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "email_messages" DROP CONSTRAINT "fk_email_messages__connection_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "email_messages" DROP CONSTRAINT "fk_email_messages__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "email_connections" DROP CONSTRAINT "fk_email_connections__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "generated_reports" DROP CONSTRAINT "fk_generated_reports__report_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "generated_reports" DROP CONSTRAINT "fk_generated_reports__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "household_account_shares" DROP CONSTRAINT "fk_household_account_shares__account_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "household_account_shares" DROP CONSTRAINT "fk_household_account_shares__household_id"`,
    );
    await queryRunner.query(`ALTER TABLE "import_logs" DROP CONSTRAINT "fk_import_logs__user_id"`);
    await queryRunner.query(
      `ALTER TABLE "investment_lots" DROP CONSTRAINT "fk_investment_lots__account_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "investment_lots" DROP CONSTRAINT "fk_investment_lots__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invitations" DROP CONSTRAINT "fk_invitations__accepted_by_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "invitations" DROP CONSTRAINT "fk_invitations__invited_by_user_id"`,
    );
    await queryRunner.query(`ALTER TABLE "invoices" DROP CONSTRAINT "fk_invoices__user_id"`);
    await queryRunner.query(
      `ALTER TABLE "invoice_line_items" DROP CONSTRAINT "fk_invoice_line_items__invoice_id"`,
    );
    await queryRunner.query(`ALTER TABLE "job_logs" DROP CONSTRAINT "fk_job_logs__job_id"`);
    await queryRunner.query(
      `ALTER TABLE "ledger_comments" DROP CONSTRAINT "fk_ledger_comments__parent_comment_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_comments" DROP CONSTRAINT "fk_ledger_comments__author_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_comments" DROP CONSTRAINT "fk_ledger_comments__entry_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_comments" DROP CONSTRAINT "fk_ledger_comments__group_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "mcp_auth_codes" DROP CONSTRAINT "fk_mcp_auth_codes__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification_preferences" DROP CONSTRAINT "fk_notification_preferences__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "notifications" DROP CONSTRAINT "fk_notifications__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "oauth_connections" DROP CONSTRAINT "fk_oauth_connections__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "phone_verifications" DROP CONSTRAINT "fk_phone_verifications__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "promo_code_usages" DROP CONSTRAINT "fk_promo_code_usages__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "promo_code_usages" DROP CONSTRAINT "fk_promo_code_usages__promo_code_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "promo_codes" DROP CONSTRAINT "fk_promo_codes__created_by_user_id"`,
    );
    await queryRunner.query(`ALTER TABLE "reminders" DROP CONSTRAINT "fk_reminders__account_id"`);
    await queryRunner.query(`ALTER TABLE "reminders" DROP CONSTRAINT "fk_reminders__category_id"`);
    await queryRunner.query(
      `ALTER TABLE "reminders" DROP CONSTRAINT "fk_reminders__recurrence_rule_id"`,
    );
    await queryRunner.query(`ALTER TABLE "reminders" DROP CONSTRAINT "fk_reminders__user_id"`);
    await queryRunner.query(
      `ALTER TABLE "report_shares" DROP CONSTRAINT "fk_report_shares__shared_with_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "report_shares" DROP CONSTRAINT "fk_report_shares__report_id"`,
    );
    await queryRunner.query(`ALTER TABLE "reports" DROP CONSTRAINT "fk_reports__user_id"`);
    await queryRunner.query(`ALTER TABLE "sessions" DROP CONSTRAINT "fk_sessions__user_id"`);
    await queryRunner.query(
      `ALTER TABLE "spending_limits" DROP CONSTRAINT "fk_spending_limits__member_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "spending_limits" DROP CONSTRAINT "fk_spending_limits__account_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "spending_limits" DROP CONSTRAINT "fk_spending_limits__category_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "spending_limits" DROP CONSTRAINT "fk_spending_limits__created_by_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "spending_limits" DROP CONSTRAINT "fk_spending_limits__household_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" DROP CONSTRAINT "fk_subscriptions__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_patterns" DROP CONSTRAINT "fk_transaction_patterns__suggested_category_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_patterns" DROP CONSTRAINT "fk_transaction_patterns__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_privacy_rules" DROP CONSTRAINT "fk_transaction_privacy_rules__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_privacy_rules" DROP CONSTRAINT "fk_transaction_privacy_rules__household_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "fk_transactions__updated_by_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "fk_transactions__created_by_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "fk_transactions__ledger_entry_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "fk_transactions__recurrence_rule_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "fk_transactions__document_request_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "fk_transactions__merged_into_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "fk_transactions__transfer_pair_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "fk_transactions__transfer_to_account_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "fk_transactions__category_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "fk_transactions__account_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "fk_transactions__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_tags" DROP CONSTRAINT "fk_transaction_tags__tag_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_tags" DROP CONSTRAINT "fk_transaction_tags__transaction_id"`,
    );
    await queryRunner.query(`ALTER TABLE "tags" DROP CONSTRAINT "fk_tags__user_id"`);
    await queryRunner.query(
      `ALTER TABLE "transaction_attachments" DROP CONSTRAINT "fk_transaction_attachments__uploaded_by_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_attachments" DROP CONSTRAINT "fk_transaction_attachments__transaction_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entries" DROP CONSTRAINT "fk_ledger_entries__updated_by_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entries" DROP CONSTRAINT "fk_ledger_entries__created_by_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entries" DROP CONSTRAINT "fk_ledger_entries__transaction_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entries" DROP CONSTRAINT "fk_ledger_entries__settlement_for_entry_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entries" DROP CONSTRAINT "fk_ledger_entries__recurrence_rule_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entries" DROP CONSTRAINT "fk_ledger_entries__category_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entries" DROP CONSTRAINT "fk_ledger_entries__paid_by_member_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entries" DROP CONSTRAINT "fk_ledger_entries__group_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "recurrence_rules" DROP CONSTRAINT "fk_recurrence_rules__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entry_attachments" DROP CONSTRAINT "fk_ledger_entry_attachments__uploaded_by_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entry_attachments" DROP CONSTRAINT "fk_ledger_entry_attachments__entry_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entry_splits" DROP CONSTRAINT "fk_ledger_entry_splits__member_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_entry_splits" DROP CONSTRAINT "fk_ledger_entry_splits__entry_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_split_line_items" DROP CONSTRAINT "fk_ledger_split_line_items__line_item_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_split_line_items" DROP CONSTRAINT "fk_ledger_split_line_items__split_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_line_items" DROP CONSTRAINT "fk_transaction_line_items__category_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transaction_line_items" DROP CONSTRAINT "fk_transaction_line_items__transaction_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_group_members" DROP CONSTRAINT "fk_ledger_group_members__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_group_members" DROP CONSTRAINT "fk_ledger_group_members__group_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_groups" DROP CONSTRAINT "fk_ledger_groups__household_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ledger_groups" DROP CONSTRAINT "fk_ledger_groups__owner_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "households" DROP CONSTRAINT "fk_households__owner_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "household_members" DROP CONSTRAINT "fk_household_members__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "household_members" DROP CONSTRAINT "fk_household_members__household_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_requests" DROP CONSTRAINT "fk_document_processing_requests__original_request_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_requests" DROP CONSTRAINT "fk_document_processing_requests__account_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_requests" DROP CONSTRAINT "fk_document_processing_requests__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_responses" DROP CONSTRAINT "fk_document_processing_responses__edited_by_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "document_processing_responses" DROP CONSTRAINT "fk_document_processing_responses__request_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP CONSTRAINT "fk_accounts__linked_to_account_id"`,
    );
    await queryRunner.query(`ALTER TABLE "accounts" DROP CONSTRAINT "fk_accounts__user_id"`);
    await queryRunner.query(
      `ALTER TABLE "two_factor_backup_codes" DROP CONSTRAINT "fk_two_factor_backup_codes__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "usage_tracking" DROP CONSTRAINT "fk_usage_tracking__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_category_preferences" DROP CONSTRAINT "fk_user_category_preferences__category_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_category_preferences" DROP CONSTRAINT "fk_user_category_preferences__user_id"`,
    );
    await queryRunner.query(`ALTER TABLE "categories" DROP CONSTRAINT "fk_categories__parent_id"`);
    await queryRunner.query(`ALTER TABLE "categories" DROP CONSTRAINT "fk_categories__user_id"`);
    await queryRunner.query(
      `ALTER TABLE "user_connections" DROP CONSTRAINT "fk_user_connections__user_id_high"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_connections" DROP CONSTRAINT "fk_user_connections__user_id_low"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_dashboard_preferences" DROP CONSTRAINT "fk_user_dashboard_preferences__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_feature_overrides" DROP CONSTRAINT "fk_user_feature_overrides__granted_by_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_feature_overrides" DROP CONSTRAINT "fk_user_feature_overrides__feature_flag_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_feature_overrides" DROP CONSTRAINT "fk_user_feature_overrides__user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "tier_feature_access" DROP CONSTRAINT "fk_tier_feature_access__feature_flag_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_settings" DROP CONSTRAINT "fk_user_settings__user_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."ix_account_balance_snapshots__account_id_snapshot_date"`,
    );
    await queryRunner.query(`DROP TABLE "account_balance_snapshots"`);
    await queryRunner.query(`DROP INDEX "public"."ix_addons__user_id_status"`);
    await queryRunner.query(`DROP TABLE "addons"`);
    await queryRunner.query(`DROP TYPE "public"."addon_status"`);
    await queryRunner.query(`DROP INDEX "public"."ix_addon_catalog__slug"`);
    await queryRunner.query(`DROP TABLE "addon_catalog"`);
    await queryRunner.query(`DROP TYPE "public"."addon_kind"`);
    await queryRunner.query(
      `DROP INDEX "public"."ix_ai_categorization_feedback__user_id_created_at"`,
    );
    await queryRunner.query(`DROP INDEX "public"."ix_ai_categorization_feedback__transaction_id"`);
    await queryRunner.query(`DROP TABLE "ai_categorization_feedback"`);
    await queryRunner.query(`DROP TYPE "public"."ai_categorization_feedback_kind"`);
    await queryRunner.query(`DROP INDEX "public"."ix_ai_configs__user_id"`);
    await queryRunner.query(`DROP TABLE "ai_configs"`);
    await queryRunner.query(`DROP INDEX "public"."ix_allowances__household_id_is_active"`);
    await queryRunner.query(`DROP INDEX "public"."ix_allowances__member_user_id_is_active"`);
    await queryRunner.query(`DROP INDEX "public"."ix_allowances__next_payment_date"`);
    await queryRunner.query(`DROP TABLE "allowances"`);
    await queryRunner.query(`DROP TYPE "public"."allowance_frequency"`);
    await queryRunner.query(`DROP INDEX "public"."ix_api_tokens__user_id_revoked_at"`);
    await queryRunner.query(`DROP TABLE "api_tokens"`);
    await queryRunner.query(`DROP TYPE "public"."api_token_scope"`);
    await queryRunner.query(
      `DROP INDEX "public"."ix_audit_logs__entity_kind_entity_id_created_at"`,
    );
    await queryRunner.query(`DROP INDEX "public"."ix_audit_logs__user_id_created_at"`);
    await queryRunner.query(`DROP TABLE "audit_logs"`);
    await queryRunner.query(`DROP TYPE "public"."audit_action"`);
    await queryRunner.query(`DROP TYPE "public"."audit_entity_kind"`);
    await queryRunner.query(
      `DROP INDEX "public"."ix_bank_statement_training_data__user_id_created_at"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."ix_bank_statement_training_data__document_request_id"`,
    );
    await queryRunner.query(`DROP TABLE "bank_statement_training_data"`);
    await queryRunner.query(`DROP INDEX "public"."ix_budgets__user_id_is_active_start_date"`);
    await queryRunner.query(`DROP INDEX "public"."ix_budgets__user_id_idempotency_key__partial"`);
    await queryRunner.query(`DROP TABLE "budgets"`);
    await queryRunner.query(`DROP TYPE "public"."budget_scope"`);
    await queryRunner.query(`DROP INDEX "public"."ix_chat_messages__conversation_id_created_at"`);
    await queryRunner.query(`DROP TABLE "chat_messages"`);
    await queryRunner.query(`DROP TYPE "public"."ai_provider"`);
    await queryRunner.query(`DROP TYPE "public"."chat_message_role"`);
    await queryRunner.query(`DROP INDEX "public"."ix_chat_conversations__user_id_created_at"`);
    await queryRunner.query(`DROP TABLE "chat_conversations"`);
    await queryRunner.query(`DROP INDEX "public"."ix_deleted_users__original_user_id"`);
    await queryRunner.query(`DROP TABLE "deleted_users"`);
    await queryRunner.query(`DROP INDEX "public"."ix_document_processing_reviews__request_id"`);
    await queryRunner.query(`DROP INDEX "public"."ix_document_processing_reviews__response_id"`);
    await queryRunner.query(`DROP INDEX "public"."ix_document_processing_reviews__user_id_status"`);
    await queryRunner.query(`DROP TABLE "document_processing_reviews"`);
    await queryRunner.query(`DROP TYPE "public"."document_review_status"`);
    await queryRunner.query(
      `DROP INDEX "public"."ix_email_extracted_transactions__email_message_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."ix_email_extracted_transactions__committed_transaction_id"`,
    );
    await queryRunner.query(`DROP TABLE "email_extracted_transactions"`);
    await queryRunner.query(`DROP INDEX "public"."ix_email_messages__user_id_email_date"`);
    await queryRunner.query(
      `DROP INDEX "public"."ix_email_messages__connection_id_parsing_status"`,
    );
    await queryRunner.query(`DROP INDEX "public"."ix_email_messages__thread_id"`);
    await queryRunner.query(`DROP TABLE "email_messages"`);
    await queryRunner.query(`DROP TYPE "public"."email_parsing_status"`);
    await queryRunner.query(`DROP INDEX "public"."ix_email_connections__user_id_status"`);
    await queryRunner.query(`DROP TABLE "email_connections"`);
    await queryRunner.query(`DROP TYPE "public"."email_connection_status"`);
    await queryRunner.query(`DROP TYPE "public"."email_provider"`);
    await queryRunner.query(`DROP INDEX "public"."ix_generated_reports__user_id_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."ix_generated_reports__report_id"`);
    await queryRunner.query(`DROP TABLE "generated_reports"`);
    await queryRunner.query(`DROP TYPE "public"."generated_report_status"`);
    await queryRunner.query(`DROP TABLE "household_account_shares"`);
    await queryRunner.query(`DROP INDEX "public"."ix_import_logs__user_id_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."ix_import_logs__status"`);
    await queryRunner.query(`DROP TABLE "import_logs"`);
    await queryRunner.query(`DROP TYPE "public"."import_status"`);
    await queryRunner.query(`DROP TYPE "public"."import_source_kind"`);
    await queryRunner.query(`DROP INDEX "public"."ix_investment_lots__user_id_instrument"`);
    await queryRunner.query(`DROP INDEX "public"."ix_investment_lots__account_id"`);
    await queryRunner.query(`DROP TABLE "investment_lots"`);
    await queryRunner.query(`DROP TYPE "public"."investment_instrument"`);
    await queryRunner.query(`DROP INDEX "public"."ix_invitations__email_kind_status"`);
    await queryRunner.query(`DROP INDEX "public"."ix_invitations__invited_by_user_id_status"`);
    await queryRunner.query(`DROP INDEX "public"."ix_invitations__token_hash"`);
    await queryRunner.query(`DROP INDEX "public"."ix_invitations__target_id"`);
    await queryRunner.query(`DROP TABLE "invitations"`);
    await queryRunner.query(`DROP TYPE "public"."invitation_kind"`);
    await queryRunner.query(`DROP TYPE "public"."invitation_status"`);
    await queryRunner.query(`DROP INDEX "public"."ix_invoices__user_id_status"`);
    await queryRunner.query(`DROP INDEX "public"."ix_invoices__stripe_invoice_id__partial"`);
    await queryRunner.query(`DROP INDEX "public"."ix_invoices__invoice_number"`);
    await queryRunner.query(`DROP TABLE "invoices"`);
    await queryRunner.query(`DROP TYPE "public"."invoice_status"`);
    await queryRunner.query(`DROP INDEX "public"."ix_invoice_line_items__invoice_id_sort_order"`);
    await queryRunner.query(`DROP TABLE "invoice_line_items"`);
    await queryRunner.query(`DROP INDEX "public"."ix_job_logs__job_id_created_at"`);
    await queryRunner.query(`DROP TABLE "job_logs"`);
    await queryRunner.query(`DROP TYPE "public"."job_log_level"`);
    await queryRunner.query(`DROP INDEX "public"."ix_jobs__status_scheduled_at"`);
    await queryRunner.query(`DROP INDEX "public"."ix_jobs__user_id"`);
    await queryRunner.query(`DROP TABLE "jobs"`);
    await queryRunner.query(`DROP TYPE "public"."job_priority"`);
    await queryRunner.query(`DROP TYPE "public"."job_status"`);
    await queryRunner.query(`DROP TYPE "public"."job_kind"`);
    await queryRunner.query(`DROP INDEX "public"."ix_ledger_comments__group_id_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."ix_ledger_comments__entry_id"`);
    await queryRunner.query(`DROP TABLE "ledger_comments"`);
    await queryRunner.query(`DROP INDEX "public"."ix_mcp_auth_codes__expires_at"`);
    await queryRunner.query(`DROP TABLE "mcp_auth_codes"`);
    await queryRunner.query(`DROP TABLE "mcp_oauth_clients"`);
    await queryRunner.query(`DROP TABLE "notification_preferences"`);
    await queryRunner.query(`DROP INDEX "public"."ix_notifications__user_id_created_at"`);
    await queryRunner.query(`DROP INDEX "public"."ix_notifications__user_id_status"`);
    await queryRunner.query(`DROP TABLE "notifications"`);
    await queryRunner.query(`DROP TYPE "public"."notification_status"`);
    await queryRunner.query(`DROP TYPE "public"."notification_kind"`);
    await queryRunner.query(
      `DROP INDEX "public"."ix_oauth_connections__provider_account_id_provider"`,
    );
    await queryRunner.query(`DROP TABLE "oauth_connections"`);
    await queryRunner.query(`DROP TYPE "public"."oauth_provider"`);
    await queryRunner.query(`DROP INDEX "public"."ix_phone_verifications__phone_kind"`);
    await queryRunner.query(`DROP INDEX "public"."ix_phone_verifications__expires_at"`);
    await queryRunner.query(`DROP TABLE "phone_verifications"`);
    await queryRunner.query(`DROP TYPE "public"."phone_verification_kind"`);
    await queryRunner.query(`DROP INDEX "public"."ix_promo_code_usages__promo_code_id_user_id"`);
    await queryRunner.query(`DROP TABLE "promo_code_usages"`);
    await queryRunner.query(`DROP INDEX "public"."ix_promo_codes__code"`);
    await queryRunner.query(`DROP INDEX "public"."ix_promo_codes__status_valid_until"`);
    await queryRunner.query(`DROP TABLE "promo_codes"`);
    await queryRunner.query(`DROP TYPE "public"."promo_code_status"`);
    await queryRunner.query(`DROP TYPE "public"."promo_code_kind"`);
    await queryRunner.query(`DROP INDEX "public"."ix_reminders__user_id_status_due_date"`);
    await queryRunner.query(`DROP TABLE "reminders"`);
    await queryRunner.query(`DROP TYPE "public"."reminder_status"`);
    await queryRunner.query(`DROP TYPE "public"."reminder_kind"`);
    await queryRunner.query(`DROP INDEX "public"."ix_report_shares__report_id"`);
    await queryRunner.query(`DROP TABLE "report_shares"`);
    await queryRunner.query(`DROP INDEX "public"."ix_reports__user_id_created_at"`);
    await queryRunner.query(`DROP TABLE "reports"`);
    await queryRunner.query(`DROP TYPE "public"."report_format"`);
    await queryRunner.query(`DROP TYPE "public"."report_kind"`);
    await queryRunner.query(`DROP INDEX "public"."ix_sessions__user_id_revoked_at"`);
    await queryRunner.query(`DROP INDEX "public"."ix_sessions__refresh_token_hash"`);
    await queryRunner.query(`DROP TABLE "sessions"`);
    await queryRunner.query(`DROP INDEX "public"."ix_spending_limits__household_id_is_active"`);
    await queryRunner.query(`DROP INDEX "public"."ix_spending_limits__member_user_id_is_active"`);
    await queryRunner.query(`DROP TABLE "spending_limits"`);
    await queryRunner.query(`DROP TYPE "public"."spending_limit_kind"`);
    await queryRunner.query(`DROP TYPE "public"."spending_limit_period"`);
    await queryRunner.query(`DROP INDEX "public"."ix_subscription_plans__tier"`);
    await queryRunner.query(`DROP TABLE "subscription_plans"`);
    await queryRunner.query(`DROP INDEX "public"."ix_subscriptions__user_id_status"`);
    await queryRunner.query(`DROP INDEX "public"."uq_subscriptions__user_active"`);
    await queryRunner.query(`DROP TABLE "subscriptions"`);
    await queryRunner.query(`DROP TYPE "public"."billing_cycle"`);
    await queryRunner.query(`DROP TYPE "public"."subscription_status"`);
    await queryRunner.query(`DROP INDEX "public"."ix_transaction_patterns__user_id"`);
    await queryRunner.query(`DROP INDEX "public"."ix_transaction_patterns__user_id_is_active"`);
    await queryRunner.query(`DROP TABLE "transaction_patterns"`);
    await queryRunner.query(
      `DROP INDEX "public"."ix_transaction_privacy_rules__household_id_user_id_is_active"`,
    );
    await queryRunner.query(`DROP TABLE "transaction_privacy_rules"`);
    await queryRunner.query(`DROP TYPE "public"."privacy_rule_kind"`);
    await queryRunner.query(`DROP INDEX "public"."ix_transactions__user_id_date"`);
    await queryRunner.query(`DROP INDEX "public"."ix_transactions__account_id_date"`);
    await queryRunner.query(`DROP INDEX "public"."ix_transactions__user_id_type_date"`);
    await queryRunner.query(`DROP INDEX "public"."ix_transactions__user_id_category_id_date"`);
    await queryRunner.query(`DROP INDEX "public"."ix_transactions__source_kind_source_ref"`);
    await queryRunner.query(`DROP INDEX "public"."ix_transactions__user_active"`);
    await queryRunner.query(`DROP INDEX "public"."ix_transactions__account_active"`);
    await queryRunner.query(`DROP TABLE "transactions"`);
    await queryRunner.query(`DROP TYPE "public"."transaction_status"`);
    await queryRunner.query(`DROP TYPE "public"."transaction_source"`);
    await queryRunner.query(`DROP TYPE "public"."transaction_type"`);
    await queryRunner.query(`DROP TABLE "transaction_tags"`);
    await queryRunner.query(`DROP INDEX "public"."ix_tags__user_id"`);
    await queryRunner.query(`DROP TABLE "tags"`);
    await queryRunner.query(`DROP INDEX "public"."ix_transaction_attachments__transaction_id"`);
    await queryRunner.query(`DROP TABLE "transaction_attachments"`);
    await queryRunner.query(`DROP INDEX "public"."ix_ledger_entries__group_id_date"`);
    await queryRunner.query(`DROP INDEX "public"."ix_ledger_entries__paid_by_member_id_date"`);
    await queryRunner.query(`DROP INDEX "public"."ix_ledger_entries__active"`);
    await queryRunner.query(`DROP INDEX "public"."uq_ledger_entries__splitwise_id_paid_by"`);
    await queryRunner.query(`DROP TABLE "ledger_entries"`);
    await queryRunner.query(`DROP TYPE "public"."ledger_split_type"`);
    await queryRunner.query(`DROP TYPE "public"."ledger_entry_kind"`);
    await queryRunner.query(
      `DROP INDEX "public"."ix_recurrence_rules__user_id_status_next_run_at"`,
    );
    await queryRunner.query(`DROP TABLE "recurrence_rules"`);
    await queryRunner.query(`DROP TYPE "public"."recurrence_status"`);
    await queryRunner.query(`DROP TYPE "public"."recurrence_period"`);
    await queryRunner.query(`DROP INDEX "public"."ix_ledger_entry_attachments__entry_id"`);
    await queryRunner.query(`DROP TABLE "ledger_entry_attachments"`);
    await queryRunner.query(`DROP INDEX "public"."uq_ledger_entry_splits__entry_id_member_id"`);
    await queryRunner.query(`DROP TABLE "ledger_entry_splits"`);
    await queryRunner.query(
      `DROP INDEX "public"."uq_ledger_split_line_items__split_id_line_item_id"`,
    );
    await queryRunner.query(`DROP TABLE "ledger_split_line_items"`);
    await queryRunner.query(
      `DROP INDEX "public"."ix_transaction_line_items__transaction_id_sort_order"`,
    );
    await queryRunner.query(`DROP TABLE "transaction_line_items"`);
    await queryRunner.query(`DROP INDEX "public"."uq_ledger_group_members__group_id_user_id"`);
    await queryRunner.query(`DROP INDEX "public"."uq_ledger_group_members__group_id_splitwise_id"`);
    await queryRunner.query(`DROP INDEX "public"."ix_ledger_group_members__group_id_role"`);
    await queryRunner.query(`DROP TABLE "ledger_group_members"`);
    await queryRunner.query(`DROP TYPE "public"."ledger_member_role"`);
    await queryRunner.query(`DROP INDEX "public"."ix_ledger_groups__owner_user_id_type"`);
    await queryRunner.query(`DROP INDEX "public"."ix_ledger_groups__type_is_active"`);
    await queryRunner.query(`DROP INDEX "public"."uq_ledger_groups__splitwise_id"`);
    await queryRunner.query(`DROP TABLE "ledger_groups"`);
    await queryRunner.query(`DROP TYPE "public"."ledger_group_type"`);
    await queryRunner.query(`DROP INDEX "public"."ix_households__owner_user_id"`);
    await queryRunner.query(`DROP TABLE "households"`);
    await queryRunner.query(`DROP INDEX "public"."ix_household_members__user_id"`);
    await queryRunner.query(`DROP INDEX "public"."ix_household_members__single_owner"`);
    await queryRunner.query(`DROP TABLE "household_members"`);
    await queryRunner.query(`DROP TYPE "public"."household_member_status"`);
    await queryRunner.query(`DROP TYPE "public"."household_role"`);
    await queryRunner.query(
      `DROP INDEX "public"."ix_document_processing_requests__user_id_created_at"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."ix_document_processing_requests__provider_status"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."ix_document_processing_requests__user_id_file_hash"`,
    );
    await queryRunner.query(`DROP INDEX "public"."ix_document_processing_requests__active"`);
    await queryRunner.query(`DROP TABLE "document_processing_requests"`);
    await queryRunner.query(`DROP TYPE "public"."document_processing_status"`);
    await queryRunner.query(`DROP INDEX "public"."ix_document_processing_responses__request_id"`);
    await queryRunner.query(
      `DROP INDEX "public"."ix_document_processing_responses__provider_created_at"`,
    );
    await queryRunner.query(`DROP TABLE "document_processing_responses"`);
    await queryRunner.query(`DROP TYPE "public"."document_processing_provider"`);
    await queryRunner.query(`DROP INDEX "public"."ix_accounts__user_id_is_active"`);
    await queryRunner.query(`DROP TABLE "accounts"`);
    await queryRunner.query(`DROP TYPE "public"."account_reconciliation_status"`);
    await queryRunner.query(`DROP TYPE "public"."account_type"`);
    await queryRunner.query(
      `DROP INDEX "public"."ix_two_factor_backup_codes__user_id_consumed_at"`,
    );
    await queryRunner.query(`DROP TABLE "two_factor_backup_codes"`);
    await queryRunner.query(`DROP INDEX "public"."ix_usage_tracking__period_year_period_month"`);
    await queryRunner.query(`DROP TABLE "usage_tracking"`);
    await queryRunner.query(
      `DROP INDEX "public"."uq_user_category_preferences__user_id_category_id"`,
    );
    await queryRunner.query(`DROP TABLE "user_category_preferences"`);
    await queryRunner.query(`DROP INDEX "public"."ix_categories__user_id_kind"`);
    await queryRunner.query(`DROP TABLE "categories"`);
    await queryRunner.query(`DROP TYPE "public"."category_kind"`);
    await queryRunner.query(`DROP INDEX "public"."ix_user_connections__user_id_low_status"`);
    await queryRunner.query(`DROP INDEX "public"."ix_user_connections__user_id_high_status"`);
    await queryRunner.query(`DROP TABLE "user_connections"`);
    await queryRunner.query(`DROP TYPE "public"."connection_status"`);
    await queryRunner.query(`DROP TABLE "user_dashboard_preferences"`);
    await queryRunner.query(`DROP INDEX "public"."ix_user_feature_overrides__user_id"`);
    await queryRunner.query(`DROP INDEX "public"."ix_user_feature_overrides__expires_at"`);
    await queryRunner.query(`DROP TABLE "user_feature_overrides"`);
    await queryRunner.query(`DROP INDEX "public"."ix_feature_flags__key"`);
    await queryRunner.query(`DROP INDEX "public"."ix_feature_flags__category"`);
    await queryRunner.query(`DROP TABLE "feature_flags"`);
    await queryRunner.query(`DROP INDEX "public"."ix_tier_feature_access__tier"`);
    await queryRunner.query(`DROP TABLE "tier_feature_access"`);
    await queryRunner.query(`DROP TYPE "public"."subscription_tier"`);
    await queryRunner.query(`DROP TABLE "user_settings"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."user_role"`);
    await queryRunner.query(`DROP EXTENSION IF EXISTS "citext"`);
    await queryRunner.query(`DROP EXTENSION IF EXISTS "uuid-ossp"`);
  }
}
