import type { StringValue } from 'ms';
import { statementMeta } from '@database/entities/transaction.entity';
import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { Repository, DataSource, LessThan } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { JsonWebTokenError } from 'jsonwebtoken';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import * as speakeasy from 'speakeasy';
import * as QRCode from 'qrcode';
import { Cron, CronExpression } from '@nestjs/schedule';
import { v4 as uuidv4 } from 'uuid';

// AUTH_CONSTANTS imported from local fallback
const AUTH_CONSTANTS = {
  PASSWORD_SALT_ROUNDS: 10,
  VERIFICATION_TOKEN_BYTES: 32,
  TOKEN_EXPIRY: {
    EMAIL_VERIFICATION_MS: 24 * 60 * 60 * 1000,
  },
  DEMO: {
    MAX_CREATE_ATTEMPTS: 3,
    EMAIL_DOMAIN: 'demo.fms.app',
  },
};

// ponytail: 30s covers a reload or a second tab; a stolen previous token is only usable this long.
const REFRESH_REUSE_GRACE_MS = 30_000;

import {
  User,
  Account,
  Transaction,
  Category,
  CategoryKind,
  AccountType,
  UserRole,
  SubscriptionTier,
  Budget,
  RecurrencePeriod,
  BudgetScope,
  ReminderKind,
  UserSetting,
  InvestmentLot,
  InvestmentInstrument,
  Tag,
  Reminder,
  Notification,
  NotificationKind,
  NotificationStatus,
  OAuthConnection,
  OAuthProvider,
  PhoneVerification,
  PhoneVerificationKind,
  TwoFactorBackupCode,
} from '@database/entities';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Login2FADto } from './dto/login-2fa.dto';
import { Verify2FADto } from './dto/verify-2fa.dto';
import { PasswordResetRequestDto } from './dto/password-reset-request.dto';
import { PasswordResetDto } from './dto/password-reset.dto';
import axios from 'axios';
import { Response } from 'express';
import { randomBytes, createHash } from 'crypto';
import { SessionsService } from '@modules/sessions/sessions.service';
import { MailService } from '@modules/mail/mail.service';
import { SmsService } from '@modules/sms/sms.service';
import { getTierFeatures, FeatureFlag } from '@common/config/subscription-config';
import {
  SendPhoneVerificationDto,
  VerifyPhoneCodeDto,
  PhoneLoginDto,
  PhoneRegisterDto,
} from './dto/phone.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectDataSource()
    private dataSource: DataSource,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Account)
    private accountRepository: Repository<Account>,
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(Budget)
    private budgetRepository: Repository<Budget>,
    @InjectRepository(InvestmentLot)
    private investmentRepository: Repository<InvestmentLot>,
    @InjectRepository(Tag)
    private tagRepository: Repository<Tag>,
    @InjectRepository(Reminder)
    private reminderRepository: Repository<Reminder>,
    @InjectRepository(Notification)
    private notificationRepository: Repository<Notification>,
    @InjectRepository(OAuthConnection)
    private oauthConnectionRepository: Repository<OAuthConnection>,
    @InjectRepository(PhoneVerification)
    private phoneVerificationRepository: Repository<PhoneVerification>,
    @InjectRepository(TwoFactorBackupCode)
    private twoFactorBackupCodeRepository: Repository<TwoFactorBackupCode>,
    private jwtService: JwtService,
    private configService: ConfigService,
    private sessionsService: SessionsService,
    private mailService: MailService,
    private smsService: SmsService,
  ) {}

  /**
   * Helper method to cleanup all data for a demo user
   */
  private async cleanupDemoUserData(
    userId: string,
    email: string,
    reason: string,
  ): Promise<boolean> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Delete all user-related data (order matters due to foreign keys)
      await queryRunner.manager.delete(Notification, { userId });
      await queryRunner.manager.delete(Reminder, { userId });
      await queryRunner.manager.delete(Tag, { userId });
      await queryRunner.manager.delete(InvestmentLot, { userId });
      await queryRunner.manager.delete(Budget, { userId });
      await queryRunner.manager.delete(Transaction, { userId });
      await queryRunner.manager.delete(Account, { userId });
      await queryRunner.manager.delete(Category, { userId });

      // Delete user
      await queryRunner.manager.delete(User, { id: userId });

      await queryRunner.commitTransaction();
      this.logger.log(`Cleaned up demo user ${email} (${reason})`);
      return true;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error(`Failed to cleanup demo user ${userId}`, error);
      return false;
    } finally {
      await queryRunner.release();
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async cleanupExpiredDemoUsers() {
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);

    const expiredDemoUsers = await this.userRepository.find({
      where: {
        isDemo: true,
        lastLoginAt: LessThan(twoHoursAgo),
      },
      select: { id: true, email: true },
    });

    for (const user of expiredDemoUsers) {
      try {
        await this.cleanupDemoUserData(user.id, user.email, 'expired');
      } catch (error) {
        this.logger.error(`Failed to cleanup demo user ${user.id}`, error);
      }
    }

    if (expiredDemoUsers.length > 0) {
      this.logger.log(`Cleaned up ${expiredDemoUsers.length} expired demo users`);
    }
  }

  async register(registerDto: RegisterDto, userAgent?: string, ipAddress?: string) {
    const existingUser = await this.userRepository.findOne({
      where: { email: registerDto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(
      registerDto.password,
      AUTH_CONSTANTS.PASSWORD_SALT_ROUNDS,
    );

    // Generate email verification token (32 random bytes = 256 bits of entropy)
    const verificationToken = randomBytes(AUTH_CONSTANTS.VERIFICATION_TOKEN_BYTES).toString('hex');
    const hashedVerificationToken = createHash('sha256').update(verificationToken).digest('hex');

    const user = this.userRepository.create({
      email: registerDto.email,
      passwordHash: hashedPassword,
      firstName: registerDto.firstName,
      lastName: registerDto.lastName,
      emailVerified: false,
      emailVerificationToken: hashedVerificationToken,
      emailVerificationExpiresAt: new Date(
        Date.now() + AUTH_CONSTANTS.TOKEN_EXPIRY.EMAIL_VERIFICATION_MS,
      ),
    });

    await this.userRepository.save(user);

    // Send verification email
    try {
      await this.mailService.sendVerificationEmail(user.email, verificationToken, user.firstName);
    } catch (error) {
      // Log error but don't fail the registration (user can resend verification later)
      this.logger.error(
        'Failed to send verification email',
        error instanceof Error ? error.stack : error,
      );
    }

    const tokens = await this.generateTokens(user, userAgent, ipAddress);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
      message: 'Registration successful! Please check your email to verify your account.',
    };
  }

  async login(loginDto: LoginDto, userAgent?: string, ipAddress?: string) {
    // passwordHash is { select: false } on the entity, so explicitly add it.
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email: loginDto.email })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is inactive');
    }

    const isPasswordValid = await bcrypt.compare(loginDto.password, user.passwordHash);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if email is verified
    if (!user.emailVerified) {
      throw new UnauthorizedException(
        'Please verify your email address before logging in. Check your inbox for the verification link.',
      );
    }

    // Check if 2FA is enabled
    if (user.twoFactorEnabled) {
      return {
        requires2FA: true,
        message: 'Please provide your 2FA code',
      };
    }

    user.lastLoginAt = new Date();
    await this.userRepository.save(user);

    const tokens = await this.generateTokens(user, userAgent, ipAddress);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async demoLogin(userAgent?: string, ipAddress?: string) {
    let demoUser: User;
    let attempts = 0;
    const MAX_ATTEMPTS = AUTH_CONSTANTS.DEMO.MAX_CREATE_ATTEMPTS;

    do {
      const uniqueId = uuidv4().substring(0, 8);
      const demoEmail = `demo_${uniqueId}@${AUTH_CONSTANTS.DEMO.EMAIL_DOMAIN}`;

      const existing = await this.userRepository.findOne({
        where: { email: demoEmail },
      });

      if (!existing) {
        demoUser = this.userRepository.create({
          email: demoEmail,
          passwordHash: await bcrypt.hash('demo123', AUTH_CONSTANTS.PASSWORD_SALT_ROUNDS),
          firstName: 'Demo',
          lastName: 'User',
          isDemo: true,
          emailVerified: true,
          role: UserRole.USER,
          currency: 'USD',
          language: 'en',
          region: 'US',
          // TODO: join Subscription table for subscriptionTier
          lastLoginAt: new Date(),
        });

        await this.userRepository.save(demoUser);
        break;
      }

      attempts++;
      if (attempts >= MAX_ATTEMPTS) {
        throw new InternalServerErrorException(
          'Failed to create demo user after multiple attempts',
        );
      }
    } while (true);

    // Seed data for this specific user
    try {
      await this.seedDemoData(demoUser);
    } catch (error) {
      this.logger.error(`Failed to seed demo data for user ${demoUser.id}`, error);
      // We continue even if seeding fails, so they can at least log in
    }

    const tokens = await this.generateTokens(demoUser, userAgent, ipAddress);

    return {
      user: this.sanitizeUser(demoUser),
      ...tokens,
    };
  }

  private async seedDemoData(user: User) {
    const today = new Date();

    // 1. Create comprehensive categories
    const categoriesData: { name: string; kind: CategoryKind; icon: string; color: string }[] = [
      // Income categories
      { name: 'Salary', kind: CategoryKind.INCOME, icon: 'wallet', color: '#10B981' },
      { name: 'Freelance', kind: CategoryKind.INCOME, icon: 'briefcase', color: '#059669' },
      {
        name: 'InvestmentLot Income',
        kind: CategoryKind.INCOME,
        icon: 'trending-up',
        color: '#34D399',
      },
      { name: 'Refund', kind: CategoryKind.INCOME, icon: 'rotate-ccw', color: '#6EE7B7' },

      // Housing & Utilities
      { name: 'Rent/Mortgage', kind: CategoryKind.EXPENSE, icon: 'home', color: '#F59E0B' },
      { name: 'Utilities', kind: CategoryKind.EXPENSE, icon: 'zap', color: '#FBBF24' },
      { name: 'Internet & Phone', kind: CategoryKind.EXPENSE, icon: 'wifi', color: '#FCD34D' },

      // Food & Dining
      { name: 'Groceries', kind: CategoryKind.EXPENSE, icon: 'shopping-cart', color: '#EF4444' },
      { name: 'Restaurants', kind: CategoryKind.EXPENSE, icon: 'utensils', color: '#F87171' },
      { name: 'Coffee & Snacks', kind: CategoryKind.EXPENSE, icon: 'coffee', color: '#FCA5A5' },

      // Transportation
      { name: 'Gas & Fuel', kind: CategoryKind.EXPENSE, icon: 'fuel', color: '#3B82F6' },
      { name: 'Public Transit', kind: CategoryKind.EXPENSE, icon: 'bus', color: '#60A5FA' },
      { name: 'Ride Share', kind: CategoryKind.EXPENSE, icon: 'car', color: '#93C5FD' },

      // Shopping & Entertainment
      { name: 'Clothing', kind: CategoryKind.EXPENSE, icon: 'shopping-bag', color: '#8B5CF6' },
      { name: 'Electronics', kind: CategoryKind.EXPENSE, icon: 'smartphone', color: '#A78BFA' },
      { name: 'Entertainment', kind: CategoryKind.EXPENSE, icon: 'film', color: '#C4B5FD' },
      { name: 'Subscriptions', kind: CategoryKind.EXPENSE, icon: 'repeat', color: '#DDD6FE' },

      // Health & Wellness
      { name: 'Healthcare', kind: CategoryKind.EXPENSE, icon: 'heart-pulse', color: '#EC4899' },
      { name: 'Fitness', kind: CategoryKind.EXPENSE, icon: 'dumbbell', color: '#F472B6' },
      { name: 'Pharmacy', kind: CategoryKind.EXPENSE, icon: 'pill', color: '#F9A8D4' },

      // Other
      { name: 'Education', kind: CategoryKind.EXPENSE, icon: 'graduation-cap', color: '#14B8A6' },
      { name: 'Gifts', kind: CategoryKind.EXPENSE, icon: 'gift', color: '#F97316' },
      {
        name: 'Miscellaneous',
        kind: CategoryKind.EXPENSE,
        icon: 'more-horizontal',
        color: '#64748B',
      },
    ];

    const categories = [];
    for (const catData of categoriesData) {
      const category = this.categoryRepository.create({
        ...catData,
        userId: user.id,
      });
      categories.push(await this.categoryRepository.save(category));
    }

    // Get category references
    const getCat = (name: string) => categories.find((c) => c.name === name);

    // 2. Create multiple accounts with different types
    const accountsData: {
      name: string;
      type: AccountType;
      balance: number;
      currency: string;
      color: string;
      icon: string;
      isActive: boolean;
    }[] = [
      {
        name: 'Main Checking',
        type: AccountType.BANK,
        balance: 8450.75,
        currency: 'USD',
        color: '#3B82F6',
        icon: 'landmark',
        isActive: true,
      },
      {
        name: 'Savings Account',
        type: AccountType.BANK,
        balance: 15000.0,
        currency: 'USD',
        color: '#10B981',
        icon: 'piggy-bank',
        isActive: true,
      },
      {
        name: 'Credit Card',
        type: AccountType.CARD,
        balance: -1245.5,
        currency: 'USD',
        color: '#EF4444',
        icon: 'credit-card',
        isActive: true,
      },
      {
        name: 'Cash Wallet',
        type: AccountType.CASH,
        balance: 350.0,
        currency: 'USD',
        color: '#F59E0B',
        icon: 'wallet',
        isActive: true,
      },
      {
        name: 'InvestmentLot Portfolio',
        type: AccountType.INVESTMENT,
        balance: 42500.0,
        currency: 'USD',
        color: '#8B5CF6',
        icon: 'trending-up',
        isActive: true,
      },
    ];

    const accounts = [];
    for (const accData of accountsData) {
      const account = this.accountRepository.create({
        ...accData,
        userId: user.id,
      });
      accounts.push(await this.accountRepository.save(account));
    }

    const checkingAccount = accounts[0];
    const creditCard = accounts[2];
    const cashWallet = accounts[3];

    // 3. Create rich transaction history (last 3 months)
    const transactionsData = [];

    // Current month transactions
    transactionsData.push(
      // Income
      {
        description: 'Monthly Salary - Tech Corp',
        amount: 6500.0,
        type: 'income',
        date: new Date(today.getFullYear(), today.getMonth(), 1),
        category: getCat('Salary'),
        account: checkingAccount,
      },
      {
        description: 'Freelance Project Payment',
        amount: 1200.0,
        type: 'income',
        date: new Date(today.getFullYear(), today.getMonth(), 15),
        category: getCat('Freelance'),
        account: checkingAccount,
      },

      // Housing
      {
        description: 'Rent Payment - Oak Apartments',
        amount: -1850.0,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 1),
        category: getCat('Rent/Mortgage'),
        account: checkingAccount,
      },
      {
        description: 'Electric Bill',
        amount: -125.45,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 5),
        category: getCat('Utilities'),
        account: checkingAccount,
      },
      {
        description: 'Internet & Cable',
        amount: -89.99,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 10),
        category: getCat('Internet & Phone'),
        account: creditCard,
      },

      // Food & Dining
      {
        description: 'Whole Foods Market',
        amount: -156.32,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 3),
        category: getCat('Groceries'),
        account: creditCard,
      },
      {
        description: 'Trader Joes',
        amount: -87.45,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 10),
        category: getCat('Groceries'),
        account: creditCard,
      },
      {
        description: 'The Italian Bistro',
        amount: -65.0,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 7),
        category: getCat('Restaurants'),
        account: creditCard,
      },
      {
        description: 'Starbucks',
        amount: -12.5,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 8),
        category: getCat('Coffee & Snacks'),
        account: cashWallet,
      },
      {
        description: 'Chipotle',
        amount: -14.25,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 12),
        category: getCat('Restaurants'),
        account: creditCard,
      },

      // Transportation
      {
        description: 'Shell Gas Station',
        amount: -55.0,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 4),
        category: getCat('Gas & Fuel'),
        account: creditCard,
      },
      {
        description: 'Uber Ride',
        amount: -24.5,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 6),
        category: getCat('Ride Share'),
        account: creditCard,
      },
      {
        description: 'Metro Card Reload',
        amount: -50.0,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 1),
        category: getCat('Public Transit'),
        account: checkingAccount,
      },

      // Shopping & Entertainment
      {
        description: 'Amazon Purchase',
        amount: -89.99,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 9),
        category: getCat('Electronics'),
        account: creditCard,
      },
      {
        description: 'Netflix Subscription',
        amount: -15.99,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 1),
        category: getCat('Subscriptions'),
        account: creditCard,
      },
      {
        description: 'Spotify Premium',
        amount: -9.99,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 1),
        category: getCat('Subscriptions'),
        account: creditCard,
      },
      {
        description: 'Movie Tickets',
        amount: -32.0,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 14),
        category: getCat('Entertainment'),
        account: creditCard,
      },

      // Health
      {
        description: 'Gym Membership',
        amount: -45.0,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 1),
        category: getCat('Fitness'),
        account: checkingAccount,
      },
      {
        description: 'CVS Pharmacy',
        amount: -28.5,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 11),
        category: getCat('Pharmacy'),
        account: creditCard,
      },
    );

    // Five earlier months so trend and category charts have a real shape. The wobble is
    // deterministic (no Math.random) so every demo user sees the same believable curve.
    const MONTHS_BACK = 5;
    for (let back = 1; back <= MONTHS_BACK; back++) {
      const d = (day: number) => new Date(today.getFullYear(), today.getMonth() - back, day);
      const wobble = (base: number, step: number) =>
        -Math.round((base + ((back * step) % (base * 0.3)) - base * 0.1) * 100) / 100;
      transactionsData.push(
        {
          description: 'Monthly Salary - Tech Corp',
          amount: 6500.0,
          type: 'income',
          date: d(1),
          category: getCat('Salary'),
          account: checkingAccount,
        },
        {
          description: 'Rent Payment - Oak Apartments',
          amount: -1850.0,
          type: 'expense',
          date: d(1),
          category: getCat('Rent/Mortgage'),
          account: checkingAccount,
        },
        {
          description: 'Electric Bill',
          amount: wobble(120, 17),
          type: 'expense',
          date: d(5),
          category: getCat('Utilities'),
          account: checkingAccount,
        },
        {
          description: 'Whole Foods Market',
          amount: wobble(150, 23),
          type: 'expense',
          date: d(3),
          category: getCat('Groceries'),
          account: creditCard,
        },
        {
          description: 'Trader Joes',
          amount: wobble(90, 11),
          type: 'expense',
          date: d(17),
          category: getCat('Groceries'),
          account: creditCard,
        },
        {
          description: 'The Italian Bistro',
          amount: wobble(70, 13),
          type: 'expense',
          date: d(9),
          category: getCat('Restaurants'),
          account: creditCard,
        },
        {
          description: 'Shell Gas Station',
          amount: wobble(52, 7),
          type: 'expense',
          date: d(8),
          category: getCat('Gas & Fuel'),
          account: creditCard,
        },
        {
          description: 'Netflix Subscription',
          amount: -15.99,
          type: 'expense',
          date: d(1),
          category: getCat('Subscriptions'),
          account: creditCard,
        },
        {
          description: 'Gym Membership',
          amount: -45.0,
          type: 'expense',
          date: d(1),
          category: getCat('Fitness'),
          account: checkingAccount,
        },
        {
          description: 'Movie Tickets',
          amount: wobble(34, 5),
          type: 'expense',
          date: d(20),
          category: getCat('Entertainment'),
          account: creditCard,
        },
      );
      if (back % 2 === 0) {
        transactionsData.push({
          description: 'Freelance Project Payment',
          amount: 900.0 + back * 150,
          type: 'income',
          date: d(15),
          category: getCat('Freelance'),
          account: checkingAccount,
        });
      }
    }

    // Move salary on each month (one row per transfer): the card is paid off, some goes to
    // savings and some is invested. This is what puts card spending inside the salary flow.
    for (let back = 0; back <= MONTHS_BACK; back++) {
      const d = (day: number) => new Date(today.getFullYear(), today.getMonth() - back, day);
      const transfers = [
        { description: 'Credit card payment', amount: 1300 + back * 40, to: creditCard, day: 2 },
        { description: 'Move to savings', amount: 800, to: accounts[1], day: 2 },
        { description: 'Monthly SIP', amount: 500, to: accounts[4], day: 3 },
      ];
      for (const t of transfers) {
        transactionsData.push({
          description: t.description,
          amount: t.amount,
          type: 'transfer',
          date: d(t.day),
          category: null,
          account: checkingAccount,
          transferToAccountId: t.to.id,
        });
      }
    }

    // Save all transactions
    for (const { description, ...txData } of transactionsData) {
      await this.transactionRepository.save(
        this.transactionRepository.create({
          ...txData,
          // Expenses are stored positive; a negative expense means a refund.
          amount: Math.abs(txData.amount),
          name: '',
          metadata: statementMeta(description),
          userId: user.id,
          createdByUserId: user.id,
          sourceKind: 'manual' as any, // TransactionSource.MANUAL
          currency: 'USD',
        }),
      );
    }

    // 4. Create budgets for current month
    const budgetsData = [
      {
        name: 'Groceries Budget',
        amount: 500.0,
        period: RecurrencePeriod.MONTHLY,
        category: getCat('Groceries'),
        startDate: new Date(today.getFullYear(), today.getMonth(), 1),
        endDate: new Date(today.getFullYear(), today.getMonth() + 1, 0),
      },
      {
        name: 'Dining Out Budget',
        amount: 300.0,
        period: RecurrencePeriod.MONTHLY,
        category: getCat('Restaurants'),
        startDate: new Date(today.getFullYear(), today.getMonth(), 1),
        endDate: new Date(today.getFullYear(), today.getMonth() + 1, 0),
      },
      {
        name: 'Transportation Budget',
        amount: 250.0,
        period: RecurrencePeriod.MONTHLY,
        category: getCat('Gas & Fuel'),
        startDate: new Date(today.getFullYear(), today.getMonth(), 1),
        endDate: new Date(today.getFullYear(), today.getMonth() + 1, 0),
      },
      {
        name: 'Entertainment Budget',
        amount: 200.0,
        period: RecurrencePeriod.MONTHLY,
        category: getCat('Entertainment'),
        startDate: new Date(today.getFullYear(), today.getMonth(), 1),
        endDate: new Date(today.getFullYear(), today.getMonth() + 1, 0),
      },
    ];

    for (const budgetData of budgetsData) {
      await this.budgetRepository.save(
        this.budgetRepository.create({
          ...budgetData,
          scope: BudgetScope.CATEGORY,
          userId: user.id,
        }),
      );
    }

    // 5. Create investments
    const investmentAccount = accounts[4];
    const S = InvestmentInstrument.STOCK;
    const investmentsData = [
      {
        name: 'S&P 500 Index Fund',
        symbol: 'VOO',
        kind: S,
        qty: 25,
        buy: 350,
        now: 425,
        at: [2024, 0, 15],
      },
      {
        name: 'Apple Inc.',
        symbol: 'AAPL',
        kind: S,
        qty: 15,
        buy: 145,
        now: 178.5,
        at: [2024, 3, 10],
      },
      {
        name: 'Tesla Inc.',
        symbol: 'TSLA',
        kind: S,
        qty: 8,
        buy: 245,
        now: 268.3,
        at: [2024, 6, 22],
      },
      {
        name: 'Bitcoin',
        symbol: 'BTC',
        kind: InvestmentInstrument.CRYPTO,
        qty: 0.25,
        buy: 42000,
        now: 45200,
        at: [2024, 2, 8],
      },
    ].map((x) => ({
      name: x.name,
      symbol: x.symbol,
      instrument: x.kind,
      quantity: String(x.qty),
      investedAmount: x.qty * x.buy,
      currentValue: x.qty * x.now,
      purchaseDate: new Date(x.at[0], x.at[1], x.at[2]),
    }));

    for (const invData of investmentsData) {
      await this.investmentRepository.save(
        this.investmentRepository.create({
          ...invData,
          userId: user.id,
          accountId: investmentAccount.id,
          currency: 'USD',
        }),
      );
    }

    // 6. Create tags for organization
    const tagsData = [
      { name: 'Work Related', color: '#3B82F6' },
      { name: 'Tax Deductible', color: '#10B981' },
      { name: 'Reimbursable', color: '#F59E0B' },
      { name: 'Business LedgerEntry', color: '#8B5CF6' },
      { name: 'Personal', color: '#EC4899' },
    ];

    for (const tagData of tagsData) {
      await this.tagRepository.save(
        this.tagRepository.create({
          ...tagData,
          userId: user.id,
        }),
      );
    }

    // 7. Create reminders
    const remindersData = [
      {
        title: 'Pay Credit Card Bill',
        description: 'Credit card payment due',
        kind: ReminderKind.BILL,
        amount: 1245.5,
        dueDate: new Date(today.getFullYear(), today.getMonth(), 25),
        category: getCat('Miscellaneous'),
      },
      {
        title: 'Review Monthly Budget',
        description: 'Review and adjust budget for next month',
        kind: ReminderKind.CUSTOM,
        dueDate: new Date(today.getFullYear(), today.getMonth() + 1, 1),
        category: getCat('Miscellaneous'),
      },
      {
        title: 'Gym Membership Renewal',
        description: 'Annual gym membership renewal',
        kind: ReminderKind.BILL,
        amount: 45,
        dueDate: new Date(today.getFullYear(), today.getMonth(), 15),
        category: getCat('Fitness'),
      },
    ];

    for (const reminderData of remindersData) {
      await this.reminderRepository.save(
        this.reminderRepository.create({
          ...reminderData,
          userId: user.id,
        }),
      );
    }

    // The demo data is in USD; pin the user's currency so the dashboard doesn't show detected INR.
    const settingsRepo = this.dataSource.getRepository(UserSetting);
    const existing = await settingsRepo.findOne({ where: { userId: user.id } });
    await settingsRepo.save(
      existing
        ? { ...existing, currency: 'USD' }
        : settingsRepo.create({ userId: user.id, currency: 'USD' }),
    );

    // 8. Create welcome notification
    await this.notificationRepository.save(
      this.notificationRepository.create({
        title: 'Welcome to Demo Mode!',
        body: 'Explore all features with sample data. Your demo session will auto-cleanup after 2 hours of inactivity.',
        kind: NotificationKind.SYSTEM,
        status: NotificationStatus.UNREAD,
        userId: user.id,
      }),
    );

    this.logger.log(
      `Seeded demo data for user ${user.email}: ` +
        `${categories.length} categories, ${accounts.length} accounts, ${transactionsData.length} transactions, ` +
        `${budgetsData.length} budgets, ${investmentsData.length} investments, ${tagsData.length} tags, ` +
        `${remindersData.length} reminders, 1 notification`,
    );
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
      });

      const user = await this.userRepository.findOne({
        where: { id: payload.sub },
      });

      if (!user || !user.isActive) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      // Tokens carry their session id (sid); older ones are found by their hash.
      const session = payload.sid
        ? await this.sessionsService.getSessionById(payload.sid)
        : await this.sessionsService.getSessionByRefreshToken(refreshToken);

      if (!session || session.userId !== user.id) {
        throw new UnauthorizedException('Session not found or expired');
      }

      // The current version rotates. The version just before it is accepted for a few seconds
      // after a rotation: a refresh whose response was lost (page reloaded mid-request) or two
      // tabs refreshing at once. Those get the current version again, without another rotation,
      // so whichever response the browser keeps is valid. Anything older is reuse: end the session.
      const rotatedAgo = session.rotatedAt ? Date.now() - session.rotatedAt.getTime() : Infinity;
      const isCurrent = payload.tokenVersion === session.tokenVersion;
      const isRace =
        payload.tokenVersion === session.tokenVersion - 1 && rotatedAgo < REFRESH_REUSE_GRACE_MS;
      if (!isCurrent && !isRace) {
        await this.sessionsService.invalidateSession(session.id);
        throw new UnauthorizedException('Token has been revoked');
      }

      const newTokenVersion = isCurrent ? session.tokenVersion + 1 : session.tokenVersion;
      const newRefreshToken = this.jwtService.sign(
        { sub: user.id, email: user.email, sid: session.id, tokenVersion: newTokenVersion },
        {
          secret: this.configService.get<string>('jwt.refreshSecret'),
          expiresIn: this.configService.get<StringValue>('jwt.refreshExpiresIn'),
        },
      );

      if (isCurrent) {
        await this.sessionsService.updateSessionRefreshToken(
          session.id,
          newRefreshToken,
          newTokenVersion,
        );
      }

      // Include only necessary info in access token payload (not sensitive data)
      const accessTokenPayload = {
        sub: user.id,
        sessionId: session.id,
      };

      const accessToken = this.jwtService.sign(accessTokenPayload, {
        secret: this.configService.get<string>('jwt.secret'),
        expiresIn: this.configService.get<StringValue>('jwt.expiresIn'),
      });

      return {
        accessToken,
        refreshToken: newRefreshToken,
      };
    } catch (error) {
      // A bad/expired token is a 401 (the client signs out). Anything else, e.g. the database
      // being briefly unreachable, stays a 5xx so the client keeps its session and tries again.
      if (error instanceof UnauthorizedException || error instanceof JsonWebTokenError) {
        throw new UnauthorizedException('Invalid refresh token');
      }
      throw error;
    }
  }

  /**
   * Validate OAuth state parameter for CSRF protection
   */
  private validateOAuthState(state: string): void {
    try {
      const stateData = JSON.parse(Buffer.from(state, 'base64').toString('utf-8'));

      if (stateData.timestamp) {
        const stateAge = Date.now() - stateData.timestamp;
        const MAX_STATE_AGE = 10 * 60 * 1000; // 10 minutes

        if (stateAge > MAX_STATE_AGE) {
          throw new BadRequestException('OAuth state has expired. Please try signing in again.');
        }
      }

      this.logger.debug('OAuth state validated successfully', {
        timestamp: stateData.timestamp,
        mode: stateData.mode,
      });
    } catch (error: unknown) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      const err = error as Error;
      this.logger.error('Invalid OAuth state parameter', { error: err.message });
      throw new BadRequestException('Invalid OAuth state. Please try signing in again.');
    }
  }

  /**
   * Store or update OAuth connection with refresh token
   */
  private async storeOAuthConnection(
    userId: string,
    email: string,
    providerId: string,
    accessToken: string,
    refreshToken: string | undefined,
    expiresIn: number,
  ): Promise<void> {
    try {
      // Check if connection already exists
      let connection = await this.oauthConnectionRepository.findOne({
        where: { userId, provider: OAuthProvider.GOOGLE },
      });

      const tokenExpiresAt = new Date(Date.now() + expiresIn * 1000);

      if (connection) {
        // Update existing connection
        connection.accessToken = accessToken;
        connection.refreshToken = refreshToken || connection.refreshToken;
        connection.tokenExpiresAt = tokenExpiresAt;
        connection.lastSyncedAt = new Date();
        connection.isActive = true; // TODO: EmailConnectionStatus removed; using isActive

        await this.oauthConnectionRepository.save(connection);

        this.logger.log('Updated OAuth connection for user', { userId, provider: 'google' });
      } else {
        // Create new connection
        connection = this.oauthConnectionRepository.create({
          userId,
          email,
          provider: OAuthProvider.GOOGLE,
          providerAccountId: providerId,
          accessToken,
          refreshToken: refreshToken || '',
          tokenExpiresAt,
          lastSyncedAt: new Date(),
        });

        await this.oauthConnectionRepository.save(connection);

        this.logger.log('Created new OAuth connection for user', { userId, provider: 'google' });
      }
    } catch (error) {
      this.logger.error('Failed to store OAuth connection', { error, userId });
      // Don't throw - this is not critical for authentication
    }
  }

  async googleOAuth(
    code: string,
    state?: string,
    userAgent?: string,
    ipAddress?: string,
    redirectUri?: string,
  ) {
    try {
      // Validate state parameter (CSRF protection)
      if (state) {
        this.validateOAuthState(state);
      }

      // Validate OAuth configuration
      const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
      const clientSecret = this.configService.get<string>('GOOGLE_CLIENT_SECRET');
      const defaultRedirectUri = this.configService.get<string>('GOOGLE_REDIRECT_URI');
      const allowedRedirectUris = this.configService
        .get<string>('GOOGLE_REDIRECT_URIS', defaultRedirectUri)
        .split(',')
        .map((uri) => uri.trim())
        .filter((uri) => uri.length > 0);

      // Use provided redirectUri if valid, otherwise use default
      const finalRedirectUri =
        redirectUri && allowedRedirectUris.includes(redirectUri) ? redirectUri : defaultRedirectUri;

      if (!clientId || !clientSecret || !finalRedirectUri) {
        this.logger.error('Google OAuth configuration missing', {
          hasClientId: !!clientId,
          hasClientSecret: !!clientSecret,
          hasRedirectUri: !!finalRedirectUri,
        });
        throw new InternalServerErrorException('Google OAuth is not properly configured');
      }

      // Exchange code for access token
      const tokenResponse = await axios.post('https://oauth2.googleapis.com/token', {
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: finalRedirectUri,
        grant_type: 'authorization_code',
      });

      const { access_token, refresh_token, expires_in } = tokenResponse.data;

      // Get user info from Google
      const userInfoResponse = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${access_token}` },
      });

      const { email, name, given_name, family_name, id: providerId } = userInfoResponse.data;

      if (!email) {
        this.logger.error('Google OAuth returned no email', { userInfo: userInfoResponse.data });
        throw new BadRequestException('Unable to retrieve email from Google');
      }

      // Check if user exists
      let user = await this.userRepository.findOne({ where: { email } });

      if (!user) {
        // Register new user with secure random password
        const crypto = await import('crypto');
        const randomPassword = crypto.randomBytes(32).toString('hex');

        user = this.userRepository.create({
          email,
          firstName: given_name || name?.split(' ')[0] || '',
          lastName: family_name || name?.split(' ').slice(1).join(' ') || '',
          passwordHash: await bcrypt.hash(randomPassword, 10),
          emailVerified: true, // Google-verified email
        });

        await this.userRepository.save(user);

        this.logger.log('New user registered via Google OAuth', {
          userId: user.id,
          email: user.email,
        });
      } else {
        // Update last login and profile picture if available
        user.lastLoginAt = new Date();

        // If user doesn't have emailVerified set, mark it as verified since Google confirmed it
        if (!user.emailVerified) {
          user.emailVerified = true;
          this.logger.log('Email verified via Google OAuth', { userIdLow: user.id });
        }

        await this.userRepository.save(user);
      }

      // Store or update OAuth connection with refresh token
      await this.storeOAuthConnection(
        user.id,
        email,
        providerId,
        access_token,
        refresh_token,
        expires_in,
      );

      const tokens = await this.generateTokens(user, userAgent, ipAddress);

      return {
        user: this.sanitizeUser(user),
        ...tokens,
        googleRefreshToken: refresh_token, // Return refresh token for storage on client if needed
      };
    } catch (error: unknown) {
      if (error instanceof BadRequestException || error instanceof InternalServerErrorException) {
        throw error;
      }
      const err = error as {
        message: string;
        response?: { data?: unknown; status?: number };
        config?: { url?: string };
      };
      // Log detailed error for debugging
      this.logger.error('Google OAuth failed', {
        error: err.message,
        response: err.response?.data,
        status: err.response?.status,
        config: {
          url: err.config?.url,
          hasCode: !!code,
          codePreview: code ? `${code.substring(0, 10)}...` : 'none',
        },
      });

      // Return sanitized error to client
      if (error instanceof BadRequestException || error instanceof InternalServerErrorException) {
        throw error;
      }

      // Handle specific OAuth errors
      const errorWithResponse = error as {
        response?: { status?: number; data?: { error?: string; error_description?: string } };
      };
      if (errorWithResponse.response?.status === 400) {
        const googleError = errorWithResponse.response?.data?.error;

        if (googleError === 'invalid_grant') {
          throw new BadRequestException(
            'Authorization code has expired or has already been used. Please try signing in again.',
          );
        }

        if (googleError === 'redirect_uri_mismatch') {
          this.logger.error('OAuth redirect_uri mismatch - check Google Console configuration');
          throw new BadRequestException('OAuth configuration error. Please contact support.');
        }
      }

      const errorMessage =
        errorWithResponse.response?.data?.error_description ||
        errorWithResponse.response?.data?.error ||
        'Google authentication failed';

      throw new BadRequestException(errorMessage);
    }
  }

  async handleGoogleCallback(code: string, res: Response) {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:5173';
    const isProduction = process.env.NODE_ENV === 'production';

    try {
      if (!code) {
        throw new BadRequestException('Authorization code is required');
      }

      const result = await this.googleOAuth(code);

      // Set httpOnly cookies with secure settings.
      // Frontend and backend are separate cross-site origins, so the cookie must be
      // SameSite=None (requires Secure) to be sent on cross-origin API requests at all.
      const sameSite: 'none' | 'lax' = isProduction ? 'none' : 'lax';
      const cookieOptions = {
        httpOnly: true,
        secure: isProduction,
        sameSite,
        path: '/',
      };

      res.cookie('accessToken', result.accessToken, {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      res.cookie('refreshToken', result.refreshToken, {
        ...cookieOptions,
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      });

      // Redirect to frontend with success (no sensitive data in URL)
      const redirectUrl = new URL(frontendUrl);
      redirectUrl.pathname = '/auth/callback/google';
      redirectUrl.searchParams.set('success', 'true');

      this.logger.log('Google OAuth callback successful', {
        userId: result.user.id,
        email: result.user.email,
      });

      return res.redirect(redirectUrl.toString());
    } catch (error: unknown) {
      const err = error as { message: string; stack?: string };
      this.logger.error('Google OAuth callback failed', {
        error: err.message,
        stack: err.stack,
      });

      // Redirect to frontend with generic error (no sensitive details)
      const redirectUrl = new URL(frontendUrl);
      redirectUrl.pathname = '/auth/callback/google';
      redirectUrl.searchParams.set('success', 'false');
      redirectUrl.searchParams.set('error', 'Authentication failed. Please try again.');

      return res.redirect(redirectUrl.toString());
    }
  }

  private async generateTokens(user: User, userAgent?: string, ipAddress?: string) {
    // Create session first to get token version for refresh token
    let sessionId: string | undefined;
    let tokenVersion = 1;

    if (userAgent && ipAddress) {
      const session = await this.sessionsService.createSession(
        user.id,
        userAgent,
        ipAddress,
        '', // Placeholder - will update after generating refresh token
      );
      sessionId = session.id;
      tokenVersion = session.tokenVersion;
    }

    // Generate refresh token with token version for rotation support
    const refreshTokenPayload = {
      sub: user.id,
      email: user.email,
      ...(sessionId && { sid: sessionId }),
      tokenVersion,
    };
    const refreshToken = this.jwtService.sign(refreshTokenPayload, {
      secret: this.configService.get<string>('jwt.refreshSecret'),
      expiresIn: this.configService.get<StringValue>('jwt.refreshExpiresIn'),
    });

    // Update session with the actual refresh token
    if (sessionId) {
      await this.sessionsService.updateSessionRefreshToken(sessionId, refreshToken, tokenVersion);
    }

    // Include sessionId in access token payload
    const accessTokenPayload = {
      sub: user.id,
      email: user.email,
      ...(sessionId && { sessionId }),
    };

    const accessToken = this.jwtService.sign(accessTokenPayload, {
      secret: this.configService.get<string>('jwt.secret'),
      expiresIn: this.configService.get<StringValue>('jwt.expiresIn'),
    });

    // Refresh token is stored in the Session entity (not on User)
    // TODO: update to use Session.refreshTokenHash

    return {
      accessToken,
      refreshToken,
      ...(sessionId && { sessionId }),
    };
  }

  private sanitizeUser(user: User) {
    // Use formatUserWithFeatures to include allowed features
    return this.formatUserWithFeatures(user);
  }

  // ==================== 2FA Methods ====================

  async enable2FA(userId: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.twoFactorEnabled) {
      throw new BadRequestException('2FA is already enabled');
    }

    // Generate secret
    const secret = speakeasy.generateSecret({
      name: `Vitta (${user.email})`,
      length: 32,
    });

    // Save secret temporarily (will be confirmed after verification)
    user.twoFactorSecret = secret.base32;
    await this.userRepository.save(user);

    // Generate QR code
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

    return {
      secret: secret.base32,
      qrCode: qrCodeUrl,
      message: 'Scan this QR code with your authenticator app and verify with a code',
    };
  }

  async verify2FASetup(userId: string, verify2FADto: Verify2FADto) {
    // twoFactorSecret is { select: false } on the entity, so explicitly add it.
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.twoFactorSecret')
      .where('user.id = :id', { id: userId })
      .getOne();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.twoFactorSecret) {
      throw new BadRequestException('2FA setup not initiated');
    }

    // Verify the code
    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: verify2FADto.code,
      window: 2, // Allow 2 time steps before and after
    });

    if (!verified) {
      throw new UnauthorizedException('Invalid 2FA code');
    }

    // Generate and hash backup codes
    const backupCodes = this.generateBackupCodes();
    const hashedCodes = await Promise.all(backupCodes.map((code) => bcrypt.hash(code, 10)));

    // Replace any previously-issued backup codes and persist the new hashes.
    await this.twoFactorBackupCodeRepository.delete({ userId: user.id });
    await this.twoFactorBackupCodeRepository.save(
      hashedCodes.map((codeHash) =>
        this.twoFactorBackupCodeRepository.create({
          userId: user.id,
          codeHash,
          consumedAt: null,
        }),
      ),
    );

    // Enable 2FA (backup codes persisted above)
    user.twoFactorEnabled = true;
    await this.userRepository.save(user);

    return {
      message: '2FA successfully enabled. Save these backup codes in a safe place.',
      backupCodes, // Show unhashed codes to user (only this once!)
    };
  }

  async disable2FA(userId: string, verify2FADto: Verify2FADto) {
    // twoFactorSecret is { select: false } on the entity, so explicitly add it.
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.twoFactorSecret')
      .where('user.id = :id', { id: userId })
      .getOne();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.twoFactorEnabled) {
      throw new BadRequestException('2FA is not enabled');
    }

    // Verify the code
    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: verify2FADto.code,
      window: 2,
    });

    if (!verified) {
      throw new UnauthorizedException('Invalid 2FA code');
    }

    // Disable 2FA and clear all stored backup codes for this user.
    await this.twoFactorBackupCodeRepository.delete({ userId: user.id });
    user.twoFactorEnabled = false;
    user.twoFactorSecret = null;
    await this.userRepository.save(user);

    return {
      message: '2FA successfully disabled',
    };
  }

  async login2FA(login2FADto: Login2FADto, userAgent?: string, ipAddress?: string) {
    // passwordHash and twoFactorSecret are { select: false }, so add them.
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .addSelect('user.twoFactorSecret')
      .where('user.email = :email', { email: login2FADto.email })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is inactive');
    }

    const isPasswordValid = await bcrypt.compare(login2FADto.password, user.passwordHash);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.twoFactorEnabled) {
      throw new BadRequestException('2FA is not enabled for this account');
    }

    let verified = false;

    // First, try TOTP verification
    verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: login2FADto.twoFactorCode,
      window: 2,
    });

    // If TOTP fails, fall back to single-use backup codes.
    if (!verified) {
      const candidate = login2FADto.twoFactorCode?.trim().toUpperCase();
      if (candidate) {
        const backupCodes = await this.twoFactorBackupCodeRepository.find({
          where: { userId: user.id, consumedAt: null },
        });

        for (const backupCode of backupCodes) {
          if (await bcrypt.compare(candidate, backupCode.codeHash)) {
            backupCode.consumedAt = new Date();
            await this.twoFactorBackupCodeRepository.save(backupCode);
            verified = true;
            break;
          }
        }
      }
    }

    if (!verified) {
      throw new UnauthorizedException('Invalid 2FA code');
    }

    user.lastLoginAt = new Date();
    await this.userRepository.save(user);

    const tokens = await this.generateTokens(user, userAgent, ipAddress);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  private generateBackupCodes(): string[] {
    const codes = [];
    for (let i = 0; i < 10; i++) {
      codes.push(randomBytes(4).toString('hex').toUpperCase());
    }
    return codes;
  }

  // ==================== Email Verification Methods ====================

  async verifyEmail(token: string) {
    // Hash the provided token to query directly
    const hashedToken = createHash('sha256').update(token).digest('hex');

    // Find user with matching token
    const user = await this.userRepository.findOne({
      where: {
        emailVerificationToken: hashedToken,
      },
    });

    // Check if user exists and token is not expired
    if (!user || !user.emailVerificationExpiresAt || user.emailVerificationExpiresAt < new Date()) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    // Verify the email
    user.emailVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationExpiresAt = null;
    await this.userRepository.save(user);

    return {
      message: 'Email successfully verified! You can now log in.',
    };
  }

  async resendVerificationEmail(email: string) {
    const user = await this.userRepository.findOne({
      where: { email },
    });

    // Don't reveal if email exists or not (security best practice)
    if (!user) {
      return {
        message:
          'If an account with that email exists and is unverified, a verification email has been sent',
      };
    }

    // If already verified, don't send email
    if (user.emailVerified) {
      return {
        message:
          'If an account with that email exists and is unverified, a verification email has been sent',
      };
    }

    // Generate new verification token
    const verificationToken = randomBytes(32).toString('hex');
    const hashedToken = createHash('sha256').update(verificationToken).digest('hex');

    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours from now
    await this.userRepository.save(user);

    // Send verification email
    try {
      await this.mailService.sendVerificationEmail(user.email, verificationToken, user.firstName);
    } catch (error) {
      // Log error but don't fail the request (for security, don't reveal if email sending failed)
      this.logger.error(
        'Failed to send verification email',
        error instanceof Error ? error.stack : error,
      );
    }

    return {
      message:
        'If an account with that email exists and is unverified, a verification email has been sent',
    };
  }

  // ==================== Password Reset Methods ====================

  async requestPasswordReset(passwordResetRequestDto: PasswordResetRequestDto) {
    const user = await this.userRepository.findOne({
      where: { email: passwordResetRequestDto.email },
    });

    // Don't reveal if email exists or not (security best practice)
    if (!user) {
      return {
        message: 'If an account with that email exists, a password reset link has been sent',
      };
    }

    // Generate reset token (32 random bytes = 256 bits of entropy)
    const resetToken = randomBytes(32).toString('hex');

    // Use SHA-256 instead of bcrypt for deterministic hashing (allows direct DB queries)
    // This is secure because the token itself has high entropy (256 bits)
    const hashedToken = createHash('sha256').update(resetToken).digest('hex');

    user.passwordResetToken = hashedToken;
    user.passwordResetExpiresAt = new Date(Date.now() + 3600000); // 1 hour from now
    await this.userRepository.save(user);

    // Send password reset email
    try {
      await this.mailService.sendPasswordResetEmail(user.email, resetToken, user.firstName);
    } catch (error) {
      // Log error but don't fail the request (for security, don't reveal if email sending failed)
      this.logger.error(
        'Failed to send password reset email',
        error instanceof Error ? error.stack : error,
      );
    }

    return {
      message: 'If an account with that email exists, a password reset link has been sent',
    };
  }

  async resetPassword(passwordResetDto: PasswordResetDto) {
    // Hash the provided token to query directly (prevents timing attacks)
    const hashedToken = createHash('sha256').update(passwordResetDto.token).digest('hex');

    // Direct O(1) query instead of O(n) loop - prevents timing attack
    const matchedUser = await this.userRepository.findOne({
      where: {
        passwordResetToken: hashedToken,
      },
    });

    // Check if user exists and token is not expired
    if (
      !matchedUser ||
      !matchedUser.passwordResetExpiresAt ||
      matchedUser.passwordResetExpiresAt < new Date()
    ) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(passwordResetDto.newPassword, 10);

    // Update password and clear reset token
    matchedUser.passwordHash = hashedPassword;
    matchedUser.passwordResetToken = null;
    matchedUser.passwordResetExpiresAt = null;
    await this.userRepository.save(matchedUser);

    // Whoever signed in with the old password is signed out on their next request.
    await this.sessionsService.revokeAllSessions(matchedUser.id);

    return {
      message: 'Password successfully reset',
    };
  }

  // ==================== User Data Formatting ====================

  /**
   * Format user data with allowed features
   */
  formatUserWithFeatures(user: User) {
    // Get allowed features based on subscription tier
    // Admin users get all features
    let allowedFeatures: FeatureFlag[];
    if (user.role === UserRole.ADMIN) {
      // Admin gets all features
      allowedFeatures = Object.values(FeatureFlag);
    } else {
      // TODO: join Subscription table for subscriptionTier
      allowedFeatures = getTierFeatures(SubscriptionTier.FREE);
    }

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      // TODO: join Subscription table for subscriptionTier
      subscriptionTier: SubscriptionTier.FREE as string,
      emailVerified: user.emailVerified,
      isActive: user.isActive,
      allowedFeatures,
    };
  }

  // ==================== Session Management Methods ====================

  /**
   * Revoke a session (called during logout)
   */
  async revokeSession(sessionId: string, userId: string): Promise<void> {
    await this.sessionsService.revokeSession(sessionId, userId);
  }

  /**
   * Delete demo user and all related data (called on logout)
   */
  async deleteDemoUser(userId: string): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { id: userId, isDemo: true },
      select: { id: true, email: true },
    });

    if (!user) {
      this.logger.warn(`User ${userId} not found or is not a demo user`);
      return;
    }

    // Use helper method for cleanup
    const success = await this.cleanupDemoUserData(userId, user.email, 'logout');

    if (!success) {
      throw new Error(`Failed to delete demo user ${userId}`);
    }
  }

  // ==================== Scheduled Maintenance ====================

  /**
   * Cleanup demo users based on multiple criteria:
   * 1. Age-based: Demo users older than 24 hours
   * 2. Inactivity-based: Demo users inactive for more than 2 hours
   * 3. Session-based: Demo users with expired/inactive sessions
   *
   * Runs every 30 minutes to ensure demo users are cleaned up even if they never logout
   */
  @Cron(CronExpression.EVERY_30_MINUTES)
  async cleanupDemoUsers() {
    this.logger.log('Running demo user cleanup...');

    try {
      // Criterion 1: Delete demo users older than 24 hours
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

      const oldDemoUsers = await this.userRepository.find({
        where: {
          isDemo: true,
          createdAt: LessThan(oneDayAgo),
        },
        select: { id: true, email: true, createdAt: true },
      });

      // Criterion 2: Delete demo users inactive for more than 2 hours
      const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);

      const inactiveDemoUsers = await this.userRepository.find({
        where: {
          isDemo: true,
          lastLoginAt: LessThan(twoHoursAgo),
        },
        select: { id: true, email: true, lastLoginAt: true },
      });

      // Criterion 3: Demo users with expired sessions (inactive > 2 hours)
      const usersWithExpiredSessions = await this.sessionsService.getUsersWithExpiredSessions(120);

      // Get demo users with expired sessions.
      // Guard against an empty array: TypeORM treats `find({ where: [] })` as
      // "no conditions" and returns ALL users, which would delete every account.
      const demoUsersWithExpiredSessions =
        usersWithExpiredSessions.length > 0
          ? await this.userRepository.find({
              where: usersWithExpiredSessions.map((userId) => ({ id: userId, isDemo: true })),
              select: { id: true, email: true },
            })
          : [];

      // Combine and deduplicate users to delete
      const usersToDelete = new Map<string, { id: string; email: string; reason: string }>();

      oldDemoUsers.forEach((user) => {
        usersToDelete.set(user.id, { id: user.id, email: user.email, reason: 'age > 24h' });
      });

      inactiveDemoUsers.forEach((user) => {
        if (!usersToDelete.has(user.id)) {
          usersToDelete.set(user.id, { id: user.id, email: user.email, reason: 'inactive > 2h' });
        }
      });

      demoUsersWithExpiredSessions.forEach((user) => {
        if (!usersToDelete.has(user.id)) {
          usersToDelete.set(user.id, {
            id: user.id,
            email: user.email,
            reason: 'expired session',
          });
        }
      });

      // Delete each user and their data using helper method
      let deletedCount = 0;
      for (const [userId, userInfo] of usersToDelete.entries()) {
        const success = await this.cleanupDemoUserData(userId, userInfo.email, userInfo.reason);
        if (success) deletedCount++;
      }

      if (deletedCount > 0) {
        this.logger.log(`Total demo users cleaned up: ${deletedCount}`);
      } else {
        this.logger.log('No demo users to cleanup');
      }
    } catch (error) {
      this.logger.error('Failed to cleanup demo users', error);
    }
  }

  // ==================== Phone Authentication Methods ====================

  private generateOtpCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  async sendPhoneVerificationCode(
    sendPhoneDto: SendPhoneVerificationDto,
  ): Promise<{ message: string; expiresIn: number }> {
    const { phone } = sendPhoneDto;
    const expiresIn = 10 * 60 * 1000; // 10 minutes

    // Check if there's a recent verification request (rate limiting)
    const recentRequest = await this.phoneVerificationRepository.findOne({
      where: {
        phone,
        kind: PhoneVerificationKind.VERIFICATION,
      },
      order: { createdAt: 'DESC' },
    });

    if (recentRequest) {
      const timeSinceLastRequest = Date.now() - recentRequest.createdAt.getTime();
      if (timeSinceLastRequest < 60000) {
        // 1 minute cooldown between requests
        throw new BadRequestException('Please wait before requesting another verification code');
      }
    }

    // Generate and store verification code
    const code = this.generateOtpCode();
    const codeHash = createHash('sha256').update(code).digest('hex');
    const expiresAt = new Date(Date.now() + expiresIn);

    // Invalidate any existing pending verifications
    await this.phoneVerificationRepository.update(
      { phone, kind: PhoneVerificationKind.VERIFICATION, verified: false },
      { verified: false },
    );

    const verification = this.phoneVerificationRepository.create({
      phone,
      codeHash,
      kind: PhoneVerificationKind.VERIFICATION,
      expiresAt,
      verified: false,
    });

    await this.phoneVerificationRepository.save(verification);

    // Send SMS (fail silently if SMS fails)
    try {
      await this.smsService.sendVerificationCode(phone, code);
    } catch (error) {
      this.logger.error('Failed to send verification SMS', error);
    }

    return {
      message: 'Verification code sent to your phone',
      expiresIn,
    };
  }

  async verifyPhoneCode(
    verifyPhoneDto: VerifyPhoneCodeDto,
  ): Promise<{ message: string; verified: boolean }> {
    const { phone, code } = verifyPhoneDto;
    const codeHash = createHash('sha256').update(code).digest('hex');

    const verification = await this.phoneVerificationRepository.findOne({
      where: {
        phone,
        codeHash,
        kind: PhoneVerificationKind.VERIFICATION,
        verified: false,
      },
    });

    if (!verification) {
      throw new UnauthorizedException('Invalid or expired verification code');
    }

    if (verification.expiresAt < new Date()) {
      throw new UnauthorizedException('Verification code has expired');
    }

    // Mark as verified
    verification.verified = true;
    await this.phoneVerificationRepository.save(verification);

    return {
      message: 'Phone number verified successfully',
      verified: true,
    };
  }

  async phoneLogin(phoneLoginDto: PhoneLoginDto, userAgent?: string, ipAddress?: string) {
    const { phone, code } = phoneLoginDto;
    const loginCodeHash = createHash('sha256').update(code).digest('hex');

    // Find or create user by phone
    let user = await this.userRepository.findOne({
      where: { phone },
    });

    // Verify the code first
    const verification = await this.phoneVerificationRepository.findOne({
      where: {
        phone,
        codeHash: loginCodeHash,
        kind: PhoneVerificationKind.LOGIN,
        verified: false,
      },
    });

    if (!verification) {
      throw new UnauthorizedException('Invalid or expired login code');
    }

    if (verification.expiresAt < new Date()) {
      throw new UnauthorizedException('Login code has expired');
    }

    // If user doesn't exist, create a new account
    if (!user) {
      const crypto = await import('crypto');
      const randomPassword = crypto.randomBytes(32).toString('hex');

      user = this.userRepository.create({
        email: `phone_${Date.now()}@fms.app`,
        phone,
        phoneVerified: true,
        passwordHash: await bcrypt.hash(randomPassword, 10),
        firstName: 'Phone',
        lastName: 'User',
        emailVerified: true, // Phone-verified accounts don't need email verification
        role: UserRole.USER,
        // TODO: join Subscription table for subscriptionTier
      });

      await this.userRepository.save(user);
      this.logger.log(`New user registered via phone login: ${user.id}`);
    }

    // Mark verification as used
    verification.verified = true;
    await this.phoneVerificationRepository.save(verification);

    user.lastLoginAt = new Date();
    await this.userRepository.save(user);

    const tokens = await this.generateTokens(user, userAgent, ipAddress);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
      isNewUser: !user.phoneVerified,
    };
  }

  async phoneRegister(phoneRegisterDto: PhoneRegisterDto, userAgent?: string, ipAddress?: string) {
    const { phone, code, firstName, lastName } = phoneRegisterDto;
    const regCodeHash = createHash('sha256').update(code).digest('hex');

    // Verify the code
    const verification = await this.phoneVerificationRepository.findOne({
      where: {
        phone,
        codeHash: regCodeHash,
        kind: PhoneVerificationKind.VERIFICATION,
        verified: false,
      },
    });

    if (!verification) {
      throw new UnauthorizedException('Invalid or expired verification code');
    }

    if (verification.expiresAt < new Date()) {
      throw new UnauthorizedException('Verification code has expired');
    }

    // Check if user already exists with this phone
    const existingUser = await this.userRepository.findOne({
      where: { phone },
    });

    if (existingUser) {
      throw new ConflictException('An account with this phone number already exists');
    }

    // Check if user exists with same email (derived from phone)
    const derivedEmail = `phone_${Date.now()}@fms.app`;

    // Generate secure random password
    const crypto = await import('crypto');
    const randomPassword = crypto.randomBytes(32).toString('hex');

    const user = this.userRepository.create({
      email: derivedEmail,
      phone,
      phoneVerified: true,
      passwordHash: await bcrypt.hash(randomPassword, 10),
      firstName,
      lastName,
      emailVerified: true,
      role: UserRole.USER,
      // TODO: join Subscription table for subscriptionTier
    });

    await this.userRepository.save(user);

    // Mark verification as used
    verification.verified = true;
    await this.phoneVerificationRepository.save(verification);

    const tokens = await this.generateTokens(user, userAgent, ipAddress);

    this.logger.log(`New user registered via phone: ${user.id}`);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
      message: 'Registration successful!',
    };
  }

  async requestPhoneLoginCode(phone: string): Promise<{ message: string; expiresIn: number }> {
    const expiresIn = 10 * 60 * 1000; // 10 minutes

    // Check if user exists with this phone
    const user = await this.userRepository.findOne({
      where: { phone },
    });

    if (!user) {
      // Don't reveal if user exists
      return {
        message: 'If an account with this phone exists, a login code has been sent',
        expiresIn,
      };
    }

    // Check rate limiting
    const recentRequest = await this.phoneVerificationRepository.findOne({
      where: {
        phone,
        kind: PhoneVerificationKind.LOGIN,
      },
      order: { createdAt: 'DESC' },
    });

    if (recentRequest) {
      const timeSinceLastRequest = Date.now() - recentRequest.createdAt.getTime();
      if (timeSinceLastRequest < 60000) {
        throw new BadRequestException('Please wait before requesting another login code');
      }
    }

    // Generate login code
    const code = this.generateOtpCode();
    const loginCodeHash2 = createHash('sha256').update(code).digest('hex');
    const expiresAt = new Date(Date.now() + expiresIn);

    // Invalidate any existing pending codes
    await this.phoneVerificationRepository.update(
      { phone, kind: PhoneVerificationKind.LOGIN, verified: false },
      { verified: false },
    );

    const verification = this.phoneVerificationRepository.create({
      phone,
      codeHash: loginCodeHash2,
      kind: PhoneVerificationKind.LOGIN,
      expiresAt,
      verified: false,
      userId: user.id,
    });

    await this.phoneVerificationRepository.save(verification);

    // Send SMS
    try {
      await this.smsService.sendLoginCode(phone, code);
    } catch (error) {
      this.logger.error('Failed to send login SMS', error);
    }

    return {
      message: 'If an account with this phone exists, a login code has been sent',
      expiresIn,
    };
  }

  async enablePhone2FA(userId: string, phone: string): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Generate verification code
    const code = this.generateOtpCode();
    const phone2FACodeHash = createHash('sha256').update(code).digest('hex');
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const verification = this.phoneVerificationRepository.create({
      phone,
      codeHash: phone2FACodeHash,
      kind: PhoneVerificationKind.VERIFICATION,
      expiresAt,
      verified: false,
      userId,
    });

    await this.phoneVerificationRepository.save(verification);

    // Send SMS
    try {
      await this.smsService.sendVerificationCode(phone, code);
    } catch (error) {
      this.logger.error('Failed to send verification SMS for 2FA', error);
    }

    return {
      message: 'Verification code sent to your phone',
    };
  }
}
