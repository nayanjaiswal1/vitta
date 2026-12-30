import { BeforeInsert, BeforeUpdate, Check, Column, Entity, Index } from 'typeorm';
import { SoftDeletableEntity } from '../common/base.entity';
import { encryptedTransformer, hashedTokenTransformer } from '../common/transformers';
import { UserRole } from './enums';

export interface UserWidgetConfig {
  id: string;
  kind: string;
  position: number;
  config?: Record<string, unknown>;
}

@Entity({ name: 'users' })
@Index('ix_users__email_lower', { synchronize: false })
@Check(`"email" = lower("email")`)
@Check(`length("password_hash") >= 60 AND length("password_hash") <= 200`)
export class User extends SoftDeletableEntity {
  @Column({ type: 'citext', unique: true })
  email!: string;

  @Column({ type: 'varchar', length: 200, name: 'password_hash', select: false })
  passwordHash!: string;

  @Column({ type: 'varchar', length: 100, name: 'first_name' })
  firstName!: string;

  @Column({ type: 'varchar', length: 100, name: 'last_name' })
  lastName!: string;

  @Column({ type: 'date', nullable: true, name: 'date_of_birth' })
  dateOfBirth!: Date | null;

  @Column({ type: 'text', nullable: true })
  photoUrl!: string | null;

  @Column({ type: 'varchar', length: 32, nullable: true, unique: true })
  phone!: string | null;

  @Column({ type: 'boolean', default: false, name: 'phone_verified' })
  phoneVerified!: boolean;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.USER,
    enumName: 'user_role',
  })
  role!: UserRole;

  @Column({ type: 'varchar', length: 8, default: 'en' })
  language!: string;

  @Column({ type: 'varchar', length: 8, default: 'US' })
  region!: string;

  @Column({ type: 'char', length: 3, default: 'USD' })
  currency!: string;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;

  @Column({ type: 'boolean', default: false, name: 'is_demo' })
  isDemo!: boolean;

  @Column({ type: 'boolean', default: false, name: 'email_verified' })
  emailVerified!: boolean;

  @Column({
    type: 'varchar',
    length: 64,
    nullable: true,
    name: 'email_verification_token_hash',
    transformer: hashedTokenTransformer,
  })
  emailVerificationToken!: string | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'email_verification_expires_at' })
  emailVerificationExpiresAt!: Date | null;

  @Column({
    type: 'varchar',
    length: 64,
    nullable: true,
    name: 'password_reset_token_hash',
    transformer: hashedTokenTransformer,
  })
  passwordResetToken!: string | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'password_reset_expires_at' })
  passwordResetExpiresAt!: Date | null;

  @Column({
    type: 'text',
    nullable: true,
    name: 'two_factor_secret_encrypted',
    transformer: encryptedTransformer,
    select: false,
  })
  twoFactorSecret!: string | null;

  @Column({ type: 'boolean', default: false, name: 'two_factor_enabled' })
  twoFactorEnabled!: boolean;

  @Column({ type: 'timestamptz', nullable: true, name: 'last_login_at' })
  lastLoginAt!: Date | null;

  @Column({ type: 'varchar', length: 64, nullable: true, name: 'stripe_customer_id' })
  stripeCustomerId!: string | null;

  @Column({ type: 'boolean', default: false, name: 'is_suspended' })
  isSuspended!: boolean;

  @Column({ type: 'text', nullable: true, name: 'suspension_reason' })
  suspensionReason!: string | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'suspended_at' })
  suspendedAt!: Date | null;

  // ---- merged from user_settings ----
  @Column({ type: 'varchar', length: 60, default: 'UTC' })
  timezone!: string;

  @Column({ type: 'varchar', length: 20, default: 'system' })
  theme!: string;

  @Column({ type: 'boolean', default: true, name: 'analytics_enabled' })
  analyticsEnabled!: boolean;

  @Column({ type: 'jsonb', default: () => "'{}'::jsonb" })
  preferences!: Record<string, unknown>;

  // ---- merged from user_dashboard_preferences ----
  @Column({
    type: 'jsonb',
    default: () => "'[]'::jsonb",
    name: 'dashboard_widgets',
    comment: 'Ordered array of widget config objects',
  })
  dashboardWidgets!: UserWidgetConfig[];

  @BeforeInsert()
  @BeforeUpdate()
  normalize(): void {
    if (this.email) {
      this.email = this.email.toLowerCase().trim();
    }
    if (this.currency) {
      this.currency = this.currency.toUpperCase();
    }
  }

  /** Runs whenever a user is put in a response, however it was loaded: credentials never go out. */
  toJSON() {
    const {
      passwordHash: _passwordHash,
      twoFactorSecret: _twoFactorSecret,
      emailVerificationToken: _emailVerificationToken,
      emailVerificationExpiresAt: _emailVerificationExpiresAt,
      passwordResetToken: _passwordResetToken,
      passwordResetExpiresAt: _passwordResetExpiresAt,
      stripeCustomerId: _stripeCustomerId,
      ...safe
    } = this;
    return safe;
  }
}
