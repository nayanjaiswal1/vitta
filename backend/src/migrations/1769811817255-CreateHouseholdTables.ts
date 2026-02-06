import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateHouseholdTables1769811817255 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create households table
    await queryRunner.query(`
            CREATE TABLE households (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                name VARCHAR(100) NOT NULL,
                description TEXT,
                currency VARCHAR(3) NOT NULL DEFAULT 'USD',
                timezone VARCHAR(50) NOT NULL DEFAULT 'UTC',
                max_members INTEGER NOT NULL DEFAULT 10 CHECK (max_members BETWEEN 1 AND 50),
                is_active BOOLEAN NOT NULL DEFAULT true,
                created_at TIMESTAMP NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
                deleted_at TIMESTAMP
            );
        `);

    // Create household_memberships table
    await queryRunner.query(`
            CREATE TABLE household_memberships (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
                user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                role VARCHAR(20) NOT NULL CHECK (role IN ('OWNER', 'CO_ADMIN', 'ADULT_MEMBER', 'TEEN', 'CHILD', 'GUEST')),
                status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'PENDING', 'REMOVED')),
                nickname VARCHAR(50),
                permissions JSONB NOT NULL DEFAULT '[]',
                joined_at TIMESTAMP NOT NULL DEFAULT NOW(),
                guest_expires_at TIMESTAMP,
                created_at TIMESTAMP NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
                UNIQUE(household_id, user_id),
                CONSTRAINT check_guest_expiry CHECK (
                    (role != 'GUEST') OR (role = 'GUEST' AND guest_expires_at IS NOT NULL)
                )
            );
        `);

    // Create unique index to ensure only one OWNER per household
    await queryRunner.query(`
            CREATE UNIQUE INDEX idx_household_single_owner
            ON household_memberships (household_id)
            WHERE role = 'OWNER' AND status != 'REMOVED';
        `);

    // Create household_accounts table
    await queryRunner.query(`
            CREATE TABLE household_accounts (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
                account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                is_shared BOOLEAN NOT NULL DEFAULT false,
                visible_to UUID[] NOT NULL DEFAULT '{}',
                hidden_from UUID[] NOT NULL DEFAULT '{}',
                created_at TIMESTAMP NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
                UNIQUE(household_id, account_id)
            );
        `);

    // Create GIN index for array operations
    await queryRunner.query(`
            CREATE INDEX idx_household_accounts_visible_to ON household_accounts USING GIN (visible_to);
        `);
    await queryRunner.query(`
            CREATE INDEX idx_household_accounts_hidden_from ON household_accounts USING GIN (hidden_from);
        `);

    // Create transaction_privacy_rules table
    await queryRunner.query(`
            CREATE TABLE transaction_privacy_rules (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
                user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                rule_type VARCHAR(20) NOT NULL CHECK (rule_type IN ('HIDE_AMOUNT', 'HIDE_DESCRIPTION', 'HIDE_CATEGORY', 'HIDE_COMPLETELY')),
                condition JSONB NOT NULL DEFAULT '{}',
                hidden_from UUID[] NOT NULL DEFAULT '{}',
                priority INTEGER NOT NULL DEFAULT 0,
                is_active BOOLEAN NOT NULL DEFAULT true,
                created_at TIMESTAMP NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMP NOT NULL DEFAULT NOW()
            );
        `);

    // Create GIN index for array operations
    await queryRunner.query(`
            CREATE INDEX idx_privacy_rules_hidden_from ON transaction_privacy_rules USING GIN (hidden_from);
        `);

    // Create spending_limits table
    await queryRunner.query(`
            CREATE TABLE spending_limits (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
                amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
                period VARCHAR(20) NOT NULL CHECK (period IN ('DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM')),
                type VARCHAR(20) NOT NULL DEFAULT 'SOFT' CHECK (type IN ('HARD', 'SOFT', 'ALERT_ONLY')),
                reset_day INTEGER,
                notify_at INTEGER[] NOT NULL DEFAULT '{50, 80, 100}',
                created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
                account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
                member_id UUID REFERENCES users(id) ON DELETE SET NULL,
                start_date TIMESTAMP NOT NULL,
                end_date TIMESTAMP,
                is_active BOOLEAN NOT NULL DEFAULT true,
                version INTEGER NOT NULL DEFAULT 1,
                created_at TIMESTAMP NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
                CONSTRAINT check_custom_dates CHECK (
                    (period != 'CUSTOM') OR (period = 'CUSTOM' AND start_date IS NOT NULL AND end_date IS NOT NULL)
                )
            );
        `);

    // Create allowances table
    await queryRunner.query(`
            CREATE TABLE allowances (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
                member_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
                frequency VARCHAR(20) NOT NULL CHECK (frequency IN ('DAILY', 'WEEKLY', 'BIWEEKLY', 'MONTHLY')),
                next_payment_date TIMESTAMP NOT NULL,
                last_payment_date TIMESTAMP,
                is_active BOOLEAN NOT NULL DEFAULT true,
                start_date TIMESTAMP NOT NULL,
                end_date TIMESTAMP,
                payout_account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
                auto_create BOOLEAN NOT NULL DEFAULT true,
                description TEXT,
                created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                created_at TIMESTAMP NOT NULL DEFAULT NOW()
            );
        `);

    // Create household_invitations table
    await queryRunner.query(`
            CREATE TABLE household_invitations (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
                email VARCHAR(255) NOT NULL,
                role VARCHAR(20) NOT NULL CHECK (role IN ('OWNER', 'CO_ADMIN', 'ADULT_MEMBER', 'TEEN', 'CHILD', 'GUEST')),
                invited_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                token VARCHAR(64) NOT NULL UNIQUE,
                status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED')),
                expires_at TIMESTAMP NOT NULL,
                accepted_at TIMESTAMP,
                created_at TIMESTAMP NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMP NOT NULL DEFAULT NOW()
            );
        `);

    // Create indexes for performance
    await queryRunner.query(`
            CREATE INDEX idx_household_memberships_household_id ON household_memberships(household_id);
        `);
    await queryRunner.query(`
            CREATE INDEX idx_household_memberships_user_id ON household_memberships(user_id);
        `);
    await queryRunner.query(`
            CREATE INDEX idx_household_accounts_household_id ON household_accounts(household_id);
        `);
    await queryRunner.query(`
            CREATE INDEX idx_household_accounts_account_id ON household_accounts(account_id);
        `);
    await queryRunner.query(`
            CREATE INDEX idx_privacy_rules_household_id ON transaction_privacy_rules(household_id);
        `);
    await queryRunner.query(`
            CREATE INDEX idx_privacy_rules_user_id ON transaction_privacy_rules(user_id);
        `);
    await queryRunner.query(`
            CREATE INDEX idx_spending_limits_household_id ON spending_limits(household_id);
        `);
    await queryRunner.query(`
            CREATE INDEX idx_allowances_household_id ON allowances(household_id);
        `);
    await queryRunner.query(`
            CREATE INDEX idx_allowances_member_id ON allowances(member_id);
        `);
    await queryRunner.query(`
            CREATE INDEX idx_allowances_next_payment_date ON allowances(next_payment_date);
        `);
    await queryRunner.query(`
            CREATE INDEX idx_invitations_household_id ON household_invitations(household_id);
        `);
    await queryRunner.query(`
            CREATE INDEX idx_invitations_token ON household_invitations(token);
        `);
    await queryRunner.query(`
            CREATE INDEX idx_invitations_email ON household_invitations(email);
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop tables in reverse order
    await queryRunner.query(`DROP TABLE IF EXISTS household_invitations CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS allowances CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS spending_limits CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS transaction_privacy_rules CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS household_accounts CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS household_memberships CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS households CASCADE;`);
  }
}
