"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var AuthService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const transaction_entity_1 = require("../../database/entities/transaction.entity");
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const bcrypt = __importStar(require("bcryptjs"));
const speakeasy = __importStar(require("speakeasy"));
const QRCode = __importStar(require("qrcode"));
const schedule_1 = require("@nestjs/schedule");
const uuid_1 = require("uuid");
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
const entities_1 = require("../../database/entities");
const axios_1 = __importDefault(require("axios"));
const crypto_1 = require("crypto");
const sessions_service_1 = require("../sessions/sessions.service");
const mail_service_1 = require("../mail/mail.service");
const sms_service_1 = require("../sms/sms.service");
const subscription_config_1 = require("../../common/config/subscription-config");
let AuthService = AuthService_1 = class AuthService {
    constructor(dataSource, userRepository, accountRepository, categoryRepository, transactionRepository, budgetRepository, investmentRepository, tagRepository, reminderRepository, notificationRepository, oauthConnectionRepository, phoneVerificationRepository, twoFactorBackupCodeRepository, jwtService, configService, sessionsService, mailService, smsService) {
        this.dataSource = dataSource;
        this.userRepository = userRepository;
        this.accountRepository = accountRepository;
        this.categoryRepository = categoryRepository;
        this.transactionRepository = transactionRepository;
        this.budgetRepository = budgetRepository;
        this.investmentRepository = investmentRepository;
        this.tagRepository = tagRepository;
        this.reminderRepository = reminderRepository;
        this.notificationRepository = notificationRepository;
        this.oauthConnectionRepository = oauthConnectionRepository;
        this.phoneVerificationRepository = phoneVerificationRepository;
        this.twoFactorBackupCodeRepository = twoFactorBackupCodeRepository;
        this.jwtService = jwtService;
        this.configService = configService;
        this.sessionsService = sessionsService;
        this.mailService = mailService;
        this.smsService = smsService;
        this.logger = new common_1.Logger(AuthService_1.name);
    }
    async cleanupDemoUserData(userId, email, reason) {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();
        try {
            await queryRunner.manager.delete(entities_1.Notification, { userId });
            await queryRunner.manager.delete(entities_1.Reminder, { userId });
            await queryRunner.manager.delete(entities_1.Tag, { userId });
            await queryRunner.manager.delete(entities_1.InvestmentLot, { userId });
            await queryRunner.manager.delete(entities_1.Budget, { userId });
            await queryRunner.manager.delete(entities_1.Transaction, { userId });
            await queryRunner.manager.delete(entities_1.Account, { userId });
            await queryRunner.manager.delete(entities_1.Category, { userId });
            await queryRunner.manager.delete(entities_1.User, { id: userId });
            await queryRunner.commitTransaction();
            this.logger.log(`Cleaned up demo user ${email} (${reason})`);
            return true;
        }
        catch (error) {
            await queryRunner.rollbackTransaction();
            this.logger.error(`Failed to cleanup demo user ${userId}`, error);
            return false;
        }
        finally {
            await queryRunner.release();
        }
    }
    async cleanupExpiredDemoUsers() {
        const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
        const expiredDemoUsers = await this.userRepository.find({
            where: {
                isDemo: true,
                lastLoginAt: (0, typeorm_2.LessThan)(twoHoursAgo),
            },
            select: ['id', 'email'],
        });
        for (const user of expiredDemoUsers) {
            try {
                await this.cleanupDemoUserData(user.id, user.email, 'expired');
            }
            catch (error) {
                this.logger.error(`Failed to cleanup demo user ${user.id}`, error);
            }
        }
        if (expiredDemoUsers.length > 0) {
            this.logger.log(`Cleaned up ${expiredDemoUsers.length} expired demo users`);
        }
    }
    async register(registerDto, userAgent, ipAddress) {
        const existingUser = await this.userRepository.findOne({
            where: { email: registerDto.email },
        });
        if (existingUser) {
            throw new common_1.ConflictException('Email already registered');
        }
        const hashedPassword = await bcrypt.hash(registerDto.password, AUTH_CONSTANTS.PASSWORD_SALT_ROUNDS);
        const verificationToken = (0, crypto_1.randomBytes)(AUTH_CONSTANTS.VERIFICATION_TOKEN_BYTES).toString('hex');
        const hashedVerificationToken = (0, crypto_1.createHash)('sha256').update(verificationToken).digest('hex');
        const user = this.userRepository.create({
            email: registerDto.email,
            passwordHash: hashedPassword,
            firstName: registerDto.firstName,
            lastName: registerDto.lastName,
            emailVerified: false,
            emailVerificationToken: hashedVerificationToken,
            emailVerificationExpiresAt: new Date(Date.now() + AUTH_CONSTANTS.TOKEN_EXPIRY.EMAIL_VERIFICATION_MS),
        });
        await this.userRepository.save(user);
        try {
            await this.mailService.sendVerificationEmail(user.email, verificationToken, user.firstName);
        }
        catch (error) {
            this.logger.error('Failed to send verification email', error instanceof Error ? error.stack : error);
        }
        const tokens = await this.generateTokens(user, userAgent, ipAddress);
        return {
            user: this.sanitizeUser(user),
            ...tokens,
            message: 'Registration successful! Please check your email to verify your account.',
        };
    }
    async login(loginDto, userAgent, ipAddress) {
        const user = await this.userRepository
            .createQueryBuilder('user')
            .addSelect('user.passwordHash')
            .where('user.email = :email', { email: loginDto.email })
            .getOne();
        if (!user) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        if (!user.isActive) {
            throw new common_1.UnauthorizedException('Account is inactive');
        }
        const isPasswordValid = await bcrypt.compare(loginDto.password, user.passwordHash);
        if (!isPasswordValid) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        if (!user.emailVerified) {
            throw new common_1.UnauthorizedException('Please verify your email address before logging in. Check your inbox for the verification link.');
        }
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
    async demoLogin(userAgent, ipAddress) {
        let demoUser;
        let attempts = 0;
        const MAX_ATTEMPTS = AUTH_CONSTANTS.DEMO.MAX_CREATE_ATTEMPTS;
        do {
            const uniqueId = (0, uuid_1.v4)().substring(0, 8);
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
                    role: entities_1.UserRole.USER,
                    currency: 'USD',
                    language: 'en',
                    region: 'US',
                    lastLoginAt: new Date(),
                });
                await this.userRepository.save(demoUser);
                break;
            }
            attempts++;
            if (attempts >= MAX_ATTEMPTS) {
                throw new common_1.InternalServerErrorException('Failed to create demo user after multiple attempts');
            }
        } while (true);
        try {
            await this.seedDemoData(demoUser);
        }
        catch (error) {
            this.logger.error(`Failed to seed demo data for user ${demoUser.id}`, error);
        }
        const tokens = await this.generateTokens(demoUser, userAgent, ipAddress);
        return {
            user: this.sanitizeUser(demoUser),
            ...tokens,
        };
    }
    async seedDemoData(user) {
        const today = new Date();
        const categoriesData = [
            { name: 'Salary', kind: entities_1.CategoryKind.INCOME, icon: 'wallet', color: '#10B981' },
            { name: 'Freelance', kind: entities_1.CategoryKind.INCOME, icon: 'briefcase', color: '#059669' },
            {
                name: 'InvestmentLot Income',
                kind: entities_1.CategoryKind.INCOME,
                icon: 'trending-up',
                color: '#34D399',
            },
            { name: 'Refund', kind: entities_1.CategoryKind.INCOME, icon: 'rotate-ccw', color: '#6EE7B7' },
            { name: 'Rent/Mortgage', kind: entities_1.CategoryKind.EXPENSE, icon: 'home', color: '#F59E0B' },
            { name: 'Utilities', kind: entities_1.CategoryKind.EXPENSE, icon: 'zap', color: '#FBBF24' },
            { name: 'Internet & Phone', kind: entities_1.CategoryKind.EXPENSE, icon: 'wifi', color: '#FCD34D' },
            { name: 'Groceries', kind: entities_1.CategoryKind.EXPENSE, icon: 'shopping-cart', color: '#EF4444' },
            { name: 'Restaurants', kind: entities_1.CategoryKind.EXPENSE, icon: 'utensils', color: '#F87171' },
            { name: 'Coffee & Snacks', kind: entities_1.CategoryKind.EXPENSE, icon: 'coffee', color: '#FCA5A5' },
            { name: 'Gas & Fuel', kind: entities_1.CategoryKind.EXPENSE, icon: 'fuel', color: '#3B82F6' },
            { name: 'Public Transit', kind: entities_1.CategoryKind.EXPENSE, icon: 'bus', color: '#60A5FA' },
            { name: 'Ride Share', kind: entities_1.CategoryKind.EXPENSE, icon: 'car', color: '#93C5FD' },
            { name: 'Clothing', kind: entities_1.CategoryKind.EXPENSE, icon: 'shopping-bag', color: '#8B5CF6' },
            { name: 'Electronics', kind: entities_1.CategoryKind.EXPENSE, icon: 'smartphone', color: '#A78BFA' },
            { name: 'Entertainment', kind: entities_1.CategoryKind.EXPENSE, icon: 'film', color: '#C4B5FD' },
            { name: 'Subscriptions', kind: entities_1.CategoryKind.EXPENSE, icon: 'repeat', color: '#DDD6FE' },
            { name: 'Healthcare', kind: entities_1.CategoryKind.EXPENSE, icon: 'heart-pulse', color: '#EC4899' },
            { name: 'Fitness', kind: entities_1.CategoryKind.EXPENSE, icon: 'dumbbell', color: '#F472B6' },
            { name: 'Pharmacy', kind: entities_1.CategoryKind.EXPENSE, icon: 'pill', color: '#F9A8D4' },
            { name: 'Education', kind: entities_1.CategoryKind.EXPENSE, icon: 'graduation-cap', color: '#14B8A6' },
            { name: 'Gifts', kind: entities_1.CategoryKind.EXPENSE, icon: 'gift', color: '#F97316' },
            {
                name: 'Miscellaneous',
                kind: entities_1.CategoryKind.EXPENSE,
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
        const getCat = (name) => categories.find((c) => c.name === name);
        const accountsData = [
            {
                name: 'Main Checking',
                type: entities_1.AccountType.BANK,
                balance: 8450.75,
                currency: 'USD',
                color: '#3B82F6',
                icon: 'landmark',
                isActive: true,
            },
            {
                name: 'Savings Account',
                type: entities_1.AccountType.BANK,
                balance: 15000.0,
                currency: 'USD',
                color: '#10B981',
                icon: 'piggy-bank',
                isActive: true,
            },
            {
                name: 'Credit Card',
                type: entities_1.AccountType.CARD,
                balance: -1245.5,
                currency: 'USD',
                color: '#EF4444',
                icon: 'credit-card',
                isActive: true,
            },
            {
                name: 'Cash Wallet',
                type: entities_1.AccountType.CASH,
                balance: 350.0,
                currency: 'USD',
                color: '#F59E0B',
                icon: 'wallet',
                isActive: true,
            },
            {
                name: 'InvestmentLot Portfolio',
                type: entities_1.AccountType.INVESTMENT,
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
        const transactionsData = [];
        transactionsData.push({
            description: 'Monthly Salary - Tech Corp',
            amount: 6500.0,
            type: 'income',
            date: new Date(today.getFullYear(), today.getMonth(), 1),
            category: getCat('Salary'),
            account: checkingAccount,
        }, {
            description: 'Freelance Project Payment',
            amount: 1200.0,
            type: 'income',
            date: new Date(today.getFullYear(), today.getMonth(), 15),
            category: getCat('Freelance'),
            account: checkingAccount,
        }, {
            description: 'Rent Payment - Oak Apartments',
            amount: -1850.0,
            type: 'expense',
            date: new Date(today.getFullYear(), today.getMonth(), 1),
            category: getCat('Rent/Mortgage'),
            account: checkingAccount,
        }, {
            description: 'Electric Bill',
            amount: -125.45,
            type: 'expense',
            date: new Date(today.getFullYear(), today.getMonth(), 5),
            category: getCat('Utilities'),
            account: checkingAccount,
        }, {
            description: 'Internet & Cable',
            amount: -89.99,
            type: 'expense',
            date: new Date(today.getFullYear(), today.getMonth(), 10),
            category: getCat('Internet & Phone'),
            account: creditCard,
        }, {
            description: 'Whole Foods Market',
            amount: -156.32,
            type: 'expense',
            date: new Date(today.getFullYear(), today.getMonth(), 3),
            category: getCat('Groceries'),
            account: creditCard,
        }, {
            description: 'Trader Joes',
            amount: -87.45,
            type: 'expense',
            date: new Date(today.getFullYear(), today.getMonth(), 10),
            category: getCat('Groceries'),
            account: creditCard,
        }, {
            description: 'The Italian Bistro',
            amount: -65.0,
            type: 'expense',
            date: new Date(today.getFullYear(), today.getMonth(), 7),
            category: getCat('Restaurants'),
            account: creditCard,
        }, {
            description: 'Starbucks',
            amount: -12.5,
            type: 'expense',
            date: new Date(today.getFullYear(), today.getMonth(), 8),
            category: getCat('Coffee & Snacks'),
            account: cashWallet,
        }, {
            description: 'Chipotle',
            amount: -14.25,
            type: 'expense',
            date: new Date(today.getFullYear(), today.getMonth(), 12),
            category: getCat('Restaurants'),
            account: creditCard,
        }, {
            description: 'Shell Gas Station',
            amount: -55.0,
            type: 'expense',
            date: new Date(today.getFullYear(), today.getMonth(), 4),
            category: getCat('Gas & Fuel'),
            account: creditCard,
        }, {
            description: 'Uber Ride',
            amount: -24.5,
            type: 'expense',
            date: new Date(today.getFullYear(), today.getMonth(), 6),
            category: getCat('Ride Share'),
            account: creditCard,
        }, {
            description: 'Metro Card Reload',
            amount: -50.0,
            type: 'expense',
            date: new Date(today.getFullYear(), today.getMonth(), 1),
            category: getCat('Public Transit'),
            account: checkingAccount,
        }, {
            description: 'Amazon Purchase',
            amount: -89.99,
            type: 'expense',
            date: new Date(today.getFullYear(), today.getMonth(), 9),
            category: getCat('Electronics'),
            account: creditCard,
        }, {
            description: 'Netflix Subscription',
            amount: -15.99,
            type: 'expense',
            date: new Date(today.getFullYear(), today.getMonth(), 1),
            category: getCat('Subscriptions'),
            account: creditCard,
        }, {
            description: 'Spotify Premium',
            amount: -9.99,
            type: 'expense',
            date: new Date(today.getFullYear(), today.getMonth(), 1),
            category: getCat('Subscriptions'),
            account: creditCard,
        }, {
            description: 'Movie Tickets',
            amount: -32.0,
            type: 'expense',
            date: new Date(today.getFullYear(), today.getMonth(), 14),
            category: getCat('Entertainment'),
            account: creditCard,
        }, {
            description: 'Gym Membership',
            amount: -45.0,
            type: 'expense',
            date: new Date(today.getFullYear(), today.getMonth(), 1),
            category: getCat('Fitness'),
            account: checkingAccount,
        }, {
            description: 'CVS Pharmacy',
            amount: -28.5,
            type: 'expense',
            date: new Date(today.getFullYear(), today.getMonth(), 11),
            category: getCat('Pharmacy'),
            account: creditCard,
        });
        const MONTHS_BACK = 5;
        for (let back = 1; back <= MONTHS_BACK; back++) {
            const d = (day) => new Date(today.getFullYear(), today.getMonth() - back, day);
            const wobble = (base, step) => -Math.round((base + ((back * step) % (base * 0.3)) - base * 0.1) * 100) / 100;
            transactionsData.push({
                description: 'Monthly Salary - Tech Corp',
                amount: 6500.0,
                type: 'income',
                date: d(1),
                category: getCat('Salary'),
                account: checkingAccount,
            }, {
                description: 'Rent Payment - Oak Apartments',
                amount: -1850.0,
                type: 'expense',
                date: d(1),
                category: getCat('Rent/Mortgage'),
                account: checkingAccount,
            }, {
                description: 'Electric Bill',
                amount: wobble(120, 17),
                type: 'expense',
                date: d(5),
                category: getCat('Utilities'),
                account: checkingAccount,
            }, {
                description: 'Whole Foods Market',
                amount: wobble(150, 23),
                type: 'expense',
                date: d(3),
                category: getCat('Groceries'),
                account: creditCard,
            }, {
                description: 'Trader Joes',
                amount: wobble(90, 11),
                type: 'expense',
                date: d(17),
                category: getCat('Groceries'),
                account: creditCard,
            }, {
                description: 'The Italian Bistro',
                amount: wobble(70, 13),
                type: 'expense',
                date: d(9),
                category: getCat('Restaurants'),
                account: creditCard,
            }, {
                description: 'Shell Gas Station',
                amount: wobble(52, 7),
                type: 'expense',
                date: d(8),
                category: getCat('Gas & Fuel'),
                account: creditCard,
            }, {
                description: 'Netflix Subscription',
                amount: -15.99,
                type: 'expense',
                date: d(1),
                category: getCat('Subscriptions'),
                account: creditCard,
            }, {
                description: 'Gym Membership',
                amount: -45.0,
                type: 'expense',
                date: d(1),
                category: getCat('Fitness'),
                account: checkingAccount,
            }, {
                description: 'Movie Tickets',
                amount: wobble(34, 5),
                type: 'expense',
                date: d(20),
                category: getCat('Entertainment'),
                account: creditCard,
            });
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
        for (let back = 0; back <= MONTHS_BACK; back++) {
            const d = (day) => new Date(today.getFullYear(), today.getMonth() - back, day);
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
        for (const { description, ...txData } of transactionsData) {
            await this.transactionRepository.save(this.transactionRepository.create({
                ...txData,
                amount: Math.abs(txData.amount),
                name: '',
                metadata: (0, transaction_entity_1.statementMeta)(description),
                userId: user.id,
                createdByUserId: user.id,
                sourceKind: 'manual',
                currency: 'USD',
            }));
        }
        const budgetsData = [
            {
                name: 'Groceries Budget',
                amount: 500.0,
                period: entities_1.RecurrencePeriod.MONTHLY,
                category: getCat('Groceries'),
                startDate: new Date(today.getFullYear(), today.getMonth(), 1),
                endDate: new Date(today.getFullYear(), today.getMonth() + 1, 0),
            },
            {
                name: 'Dining Out Budget',
                amount: 300.0,
                period: entities_1.RecurrencePeriod.MONTHLY,
                category: getCat('Restaurants'),
                startDate: new Date(today.getFullYear(), today.getMonth(), 1),
                endDate: new Date(today.getFullYear(), today.getMonth() + 1, 0),
            },
            {
                name: 'Transportation Budget',
                amount: 250.0,
                period: entities_1.RecurrencePeriod.MONTHLY,
                category: getCat('Gas & Fuel'),
                startDate: new Date(today.getFullYear(), today.getMonth(), 1),
                endDate: new Date(today.getFullYear(), today.getMonth() + 1, 0),
            },
            {
                name: 'Entertainment Budget',
                amount: 200.0,
                period: entities_1.RecurrencePeriod.MONTHLY,
                category: getCat('Entertainment'),
                startDate: new Date(today.getFullYear(), today.getMonth(), 1),
                endDate: new Date(today.getFullYear(), today.getMonth() + 1, 0),
            },
        ];
        for (const budgetData of budgetsData) {
            await this.budgetRepository.save(this.budgetRepository.create({
                ...budgetData,
                scope: entities_1.BudgetScope.CATEGORY,
                userId: user.id,
            }));
        }
        const investmentAccount = accounts[4];
        const S = entities_1.InvestmentInstrument.STOCK;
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
                kind: entities_1.InvestmentInstrument.CRYPTO,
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
            await this.investmentRepository.save(this.investmentRepository.create({
                ...invData,
                userId: user.id,
                accountId: investmentAccount.id,
                currency: 'USD',
            }));
        }
        const tagsData = [
            { name: 'Work Related', color: '#3B82F6' },
            { name: 'Tax Deductible', color: '#10B981' },
            { name: 'Reimbursable', color: '#F59E0B' },
            { name: 'Business LedgerEntry', color: '#8B5CF6' },
            { name: 'Personal', color: '#EC4899' },
        ];
        for (const tagData of tagsData) {
            await this.tagRepository.save(this.tagRepository.create({
                ...tagData,
                userId: user.id,
            }));
        }
        const remindersData = [
            {
                title: 'Pay Credit Card Bill',
                description: 'Credit card payment due',
                kind: entities_1.ReminderKind.BILL,
                amount: 1245.5,
                dueDate: new Date(today.getFullYear(), today.getMonth(), 25),
                category: getCat('Miscellaneous'),
            },
            {
                title: 'Review Monthly Budget',
                description: 'Review and adjust budget for next month',
                kind: entities_1.ReminderKind.CUSTOM,
                dueDate: new Date(today.getFullYear(), today.getMonth() + 1, 1),
                category: getCat('Miscellaneous'),
            },
            {
                title: 'Gym Membership Renewal',
                description: 'Annual gym membership renewal',
                kind: entities_1.ReminderKind.BILL,
                amount: 45,
                dueDate: new Date(today.getFullYear(), today.getMonth(), 15),
                category: getCat('Fitness'),
            },
        ];
        for (const reminderData of remindersData) {
            await this.reminderRepository.save(this.reminderRepository.create({
                ...reminderData,
                userId: user.id,
            }));
        }
        const settingsRepo = this.dataSource.getRepository(entities_1.UserSetting);
        const existing = await settingsRepo.findOne({ where: { userId: user.id } });
        await settingsRepo.save(existing
            ? { ...existing, currency: 'USD' }
            : settingsRepo.create({ userId: user.id, currency: 'USD' }));
        await this.notificationRepository.save(this.notificationRepository.create({
            title: 'Welcome to Demo Mode!',
            body: 'Explore all features with sample data. Your demo session will auto-cleanup after 2 hours of inactivity.',
            kind: entities_1.NotificationKind.SYSTEM,
            status: entities_1.NotificationStatus.UNREAD,
            userId: user.id,
        }));
        this.logger.log(`Seeded demo data for user ${user.email}: ` +
            `${categories.length} categories, ${accounts.length} accounts, ${transactionsData.length} transactions, ` +
            `${budgetsData.length} budgets, ${investmentsData.length} investments, ${tagsData.length} tags, ` +
            `${remindersData.length} reminders, 1 notification`);
    }
    async refreshToken(refreshToken) {
        try {
            const payload = this.jwtService.verify(refreshToken, {
                secret: this.configService.get('jwt.refreshSecret'),
            });
            const user = await this.userRepository.findOne({
                where: { id: payload.sub },
            });
            if (!user || !user.isActive) {
                throw new common_1.UnauthorizedException('Invalid refresh token');
            }
            const session = await this.sessionsService.getSessionByRefreshToken(refreshToken);
            if (!session) {
                throw new common_1.UnauthorizedException('Session not found or expired');
            }
            if (payload.tokenVersion !== session.tokenVersion) {
                await this.sessionsService.invalidateSession(session.id);
                throw new common_1.UnauthorizedException('Token has been revoked');
            }
            const newTokenVersion = session.tokenVersion + 1;
            const newRefreshTokenPayload = {
                sub: user.id,
                email: user.email,
                tokenVersion: newTokenVersion,
            };
            const newRefreshToken = this.jwtService.sign(newRefreshTokenPayload, {
                secret: this.configService.get('jwt.refreshSecret'),
                expiresIn: this.configService.get('jwt.refreshExpiresIn'),
            });
            await this.sessionsService.updateSessionRefreshToken(session.id, newRefreshToken, newTokenVersion);
            const accessTokenPayload = {
                sub: user.id,
                sessionId: session.id,
            };
            const accessToken = this.jwtService.sign(accessTokenPayload, {
                secret: this.configService.get('jwt.secret'),
                expiresIn: this.configService.get('jwt.expiresIn'),
            });
            return {
                accessToken,
                refreshToken: newRefreshToken,
            };
        }
        catch (error) {
            throw new common_1.UnauthorizedException('Invalid refresh token');
        }
    }
    validateOAuthState(state) {
        try {
            const stateData = JSON.parse(Buffer.from(state, 'base64').toString('utf-8'));
            if (stateData.timestamp) {
                const stateAge = Date.now() - stateData.timestamp;
                const MAX_STATE_AGE = 10 * 60 * 1000;
                if (stateAge > MAX_STATE_AGE) {
                    throw new common_1.BadRequestException('OAuth state has expired. Please try signing in again.');
                }
            }
            this.logger.debug('OAuth state validated successfully', {
                timestamp: stateData.timestamp,
                mode: stateData.mode,
            });
        }
        catch (error) {
            if (error instanceof common_1.BadRequestException) {
                throw error;
            }
            const err = error;
            this.logger.error('Invalid OAuth state parameter', { error: err.message });
            throw new common_1.BadRequestException('Invalid OAuth state. Please try signing in again.');
        }
    }
    async storeOAuthConnection(userId, email, providerId, accessToken, refreshToken, expiresIn) {
        try {
            let connection = await this.oauthConnectionRepository.findOne({
                where: { userId, provider: entities_1.OAuthProvider.GOOGLE },
            });
            const tokenExpiresAt = new Date(Date.now() + expiresIn * 1000);
            if (connection) {
                connection.accessToken = accessToken;
                connection.refreshToken = refreshToken || connection.refreshToken;
                connection.tokenExpiresAt = tokenExpiresAt;
                connection.lastSyncedAt = new Date();
                connection.isActive = true;
                await this.oauthConnectionRepository.save(connection);
                this.logger.log('Updated OAuth connection for user', { userId, provider: 'google' });
            }
            else {
                connection = this.oauthConnectionRepository.create({
                    userId,
                    email,
                    provider: entities_1.OAuthProvider.GOOGLE,
                    providerAccountId: providerId,
                    accessToken,
                    refreshToken: refreshToken || '',
                    tokenExpiresAt,
                    lastSyncedAt: new Date(),
                });
                await this.oauthConnectionRepository.save(connection);
                this.logger.log('Created new OAuth connection for user', { userId, provider: 'google' });
            }
        }
        catch (error) {
            this.logger.error('Failed to store OAuth connection', { error, userId });
        }
    }
    async googleOAuth(code, state, userAgent, ipAddress, redirectUri) {
        try {
            if (state) {
                this.validateOAuthState(state);
            }
            const clientId = this.configService.get('GOOGLE_CLIENT_ID');
            const clientSecret = this.configService.get('GOOGLE_CLIENT_SECRET');
            const defaultRedirectUri = this.configService.get('GOOGLE_REDIRECT_URI');
            const allowedRedirectUris = this.configService
                .get('GOOGLE_REDIRECT_URIS', defaultRedirectUri)
                .split(',')
                .map((uri) => uri.trim())
                .filter((uri) => uri.length > 0);
            const finalRedirectUri = redirectUri && allowedRedirectUris.includes(redirectUri) ? redirectUri : defaultRedirectUri;
            if (!clientId || !clientSecret || !finalRedirectUri) {
                this.logger.error('Google OAuth configuration missing', {
                    hasClientId: !!clientId,
                    hasClientSecret: !!clientSecret,
                    hasRedirectUri: !!finalRedirectUri,
                });
                throw new common_1.InternalServerErrorException('Google OAuth is not properly configured');
            }
            const tokenResponse = await axios_1.default.post('https://oauth2.googleapis.com/token', {
                code,
                client_id: clientId,
                client_secret: clientSecret,
                redirect_uri: finalRedirectUri,
                grant_type: 'authorization_code',
            });
            const { access_token, refresh_token, expires_in } = tokenResponse.data;
            const userInfoResponse = await axios_1.default.get('https://www.googleapis.com/oauth2/v2/userinfo', {
                headers: { Authorization: `Bearer ${access_token}` },
            });
            const { email, name, given_name, family_name, id: providerId } = userInfoResponse.data;
            if (!email) {
                this.logger.error('Google OAuth returned no email', { userInfo: userInfoResponse.data });
                throw new common_1.BadRequestException('Unable to retrieve email from Google');
            }
            let user = await this.userRepository.findOne({ where: { email } });
            if (!user) {
                const crypto = await Promise.resolve().then(() => __importStar(require('crypto')));
                const randomPassword = crypto.randomBytes(32).toString('hex');
                user = this.userRepository.create({
                    email,
                    firstName: given_name || name?.split(' ')[0] || '',
                    lastName: family_name || name?.split(' ').slice(1).join(' ') || '',
                    passwordHash: await bcrypt.hash(randomPassword, 10),
                    emailVerified: true,
                });
                await this.userRepository.save(user);
                this.logger.log('New user registered via Google OAuth', {
                    userId: user.id,
                    email: user.email,
                });
            }
            else {
                user.lastLoginAt = new Date();
                if (!user.emailVerified) {
                    user.emailVerified = true;
                    this.logger.log('Email verified via Google OAuth', { userIdLow: user.id });
                }
                await this.userRepository.save(user);
            }
            await this.storeOAuthConnection(user.id, email, providerId, access_token, refresh_token, expires_in);
            const tokens = await this.generateTokens(user, userAgent, ipAddress);
            return {
                user: this.sanitizeUser(user),
                ...tokens,
                googleRefreshToken: refresh_token,
            };
        }
        catch (error) {
            if (error instanceof common_1.BadRequestException || error instanceof common_1.InternalServerErrorException) {
                throw error;
            }
            const err = error;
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
            if (error instanceof common_1.BadRequestException || error instanceof common_1.InternalServerErrorException) {
                throw error;
            }
            const errorWithResponse = error;
            if (errorWithResponse.response?.status === 400) {
                const googleError = errorWithResponse.response?.data?.error;
                if (googleError === 'invalid_grant') {
                    throw new common_1.BadRequestException('Authorization code has expired or has already been used. Please try signing in again.');
                }
                if (googleError === 'redirect_uri_mismatch') {
                    this.logger.error('OAuth redirect_uri mismatch - check Google Console configuration');
                    throw new common_1.BadRequestException('OAuth configuration error. Please contact support.');
                }
            }
            const errorMessage = errorWithResponse.response?.data?.error_description ||
                errorWithResponse.response?.data?.error ||
                'Google authentication failed';
            throw new common_1.BadRequestException(errorMessage);
        }
    }
    async handleGoogleCallback(code, res) {
        const frontendUrl = this.configService.get('FRONTEND_URL') || 'http://localhost:5173';
        const isProduction = process.env.NODE_ENV === 'production';
        try {
            if (!code) {
                throw new common_1.BadRequestException('Authorization code is required');
            }
            const result = await this.googleOAuth(code);
            const sameSite = isProduction ? 'none' : 'lax';
            const cookieOptions = {
                httpOnly: true,
                secure: isProduction,
                sameSite,
                path: '/',
            };
            res.cookie('accessToken', result.accessToken, {
                ...cookieOptions,
                maxAge: 7 * 24 * 60 * 60 * 1000,
            });
            res.cookie('refreshToken', result.refreshToken, {
                ...cookieOptions,
                maxAge: 30 * 24 * 60 * 60 * 1000,
            });
            const redirectUrl = new URL(frontendUrl);
            redirectUrl.pathname = '/auth/callback/google';
            redirectUrl.searchParams.set('success', 'true');
            this.logger.log('Google OAuth callback successful', {
                userId: result.user.id,
                email: result.user.email,
            });
            return res.redirect(redirectUrl.toString());
        }
        catch (error) {
            const err = error;
            this.logger.error('Google OAuth callback failed', {
                error: err.message,
                stack: err.stack,
            });
            const redirectUrl = new URL(frontendUrl);
            redirectUrl.pathname = '/auth/callback/google';
            redirectUrl.searchParams.set('success', 'false');
            redirectUrl.searchParams.set('error', 'Authentication failed. Please try again.');
            return res.redirect(redirectUrl.toString());
        }
    }
    async generateTokens(user, userAgent, ipAddress) {
        let sessionId;
        let tokenVersion = 1;
        if (userAgent && ipAddress) {
            const session = await this.sessionsService.createSession(user.id, userAgent, ipAddress, '');
            sessionId = session.id;
            tokenVersion = session.tokenVersion;
        }
        const refreshTokenPayload = {
            sub: user.id,
            email: user.email,
            tokenVersion,
        };
        const refreshToken = this.jwtService.sign(refreshTokenPayload, {
            secret: this.configService.get('jwt.refreshSecret'),
            expiresIn: this.configService.get('jwt.refreshExpiresIn'),
        });
        if (sessionId) {
            await this.sessionsService.updateSessionRefreshToken(sessionId, refreshToken, tokenVersion);
        }
        const accessTokenPayload = {
            sub: user.id,
            email: user.email,
            ...(sessionId && { sessionId }),
        };
        const accessToken = this.jwtService.sign(accessTokenPayload, {
            secret: this.configService.get('jwt.secret'),
            expiresIn: this.configService.get('jwt.expiresIn'),
        });
        return {
            accessToken,
            refreshToken,
            ...(sessionId && { sessionId }),
        };
    }
    sanitizeUser(user) {
        return this.formatUserWithFeatures(user);
    }
    async enable2FA(userId) {
        const user = await this.userRepository.findOne({ where: { id: userId } });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        if (user.twoFactorEnabled) {
            throw new common_1.BadRequestException('2FA is already enabled');
        }
        const secret = speakeasy.generateSecret({
            name: `FMS (${user.email})`,
            length: 32,
        });
        user.twoFactorSecret = secret.base32;
        await this.userRepository.save(user);
        const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);
        return {
            secret: secret.base32,
            qrCode: qrCodeUrl,
            message: 'Scan this QR code with your authenticator app and verify with a code',
        };
    }
    async verify2FASetup(userId, verify2FADto) {
        const user = await this.userRepository
            .createQueryBuilder('user')
            .addSelect('user.twoFactorSecret')
            .where('user.id = :id', { id: userId })
            .getOne();
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        if (!user.twoFactorSecret) {
            throw new common_1.BadRequestException('2FA setup not initiated');
        }
        const verified = speakeasy.totp.verify({
            secret: user.twoFactorSecret,
            encoding: 'base32',
            token: verify2FADto.code,
            window: 2,
        });
        if (!verified) {
            throw new common_1.UnauthorizedException('Invalid 2FA code');
        }
        const backupCodes = this.generateBackupCodes();
        const hashedCodes = await Promise.all(backupCodes.map((code) => bcrypt.hash(code, 10)));
        await this.twoFactorBackupCodeRepository.delete({ userId: user.id });
        await this.twoFactorBackupCodeRepository.save(hashedCodes.map((codeHash) => this.twoFactorBackupCodeRepository.create({
            userId: user.id,
            codeHash,
            consumedAt: null,
        })));
        user.twoFactorEnabled = true;
        await this.userRepository.save(user);
        return {
            message: '2FA successfully enabled. Save these backup codes in a safe place.',
            backupCodes,
        };
    }
    async disable2FA(userId, verify2FADto) {
        const user = await this.userRepository
            .createQueryBuilder('user')
            .addSelect('user.twoFactorSecret')
            .where('user.id = :id', { id: userId })
            .getOne();
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        if (!user.twoFactorEnabled) {
            throw new common_1.BadRequestException('2FA is not enabled');
        }
        const verified = speakeasy.totp.verify({
            secret: user.twoFactorSecret,
            encoding: 'base32',
            token: verify2FADto.code,
            window: 2,
        });
        if (!verified) {
            throw new common_1.UnauthorizedException('Invalid 2FA code');
        }
        await this.twoFactorBackupCodeRepository.delete({ userId: user.id });
        user.twoFactorEnabled = false;
        user.twoFactorSecret = null;
        await this.userRepository.save(user);
        return {
            message: '2FA successfully disabled',
        };
    }
    async login2FA(login2FADto, userAgent, ipAddress) {
        const user = await this.userRepository
            .createQueryBuilder('user')
            .addSelect('user.passwordHash')
            .addSelect('user.twoFactorSecret')
            .where('user.email = :email', { email: login2FADto.email })
            .getOne();
        if (!user) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        if (!user.isActive) {
            throw new common_1.UnauthorizedException('Account is inactive');
        }
        const isPasswordValid = await bcrypt.compare(login2FADto.password, user.passwordHash);
        if (!isPasswordValid) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        if (!user.twoFactorEnabled) {
            throw new common_1.BadRequestException('2FA is not enabled for this account');
        }
        let verified = false;
        verified = speakeasy.totp.verify({
            secret: user.twoFactorSecret,
            encoding: 'base32',
            token: login2FADto.twoFactorCode,
            window: 2,
        });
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
            throw new common_1.UnauthorizedException('Invalid 2FA code');
        }
        user.lastLoginAt = new Date();
        await this.userRepository.save(user);
        const tokens = await this.generateTokens(user, userAgent, ipAddress);
        return {
            user: this.sanitizeUser(user),
            ...tokens,
        };
    }
    generateBackupCodes() {
        const codes = [];
        for (let i = 0; i < 10; i++) {
            codes.push((0, crypto_1.randomBytes)(4).toString('hex').toUpperCase());
        }
        return codes;
    }
    async verifyEmail(token) {
        const hashedToken = (0, crypto_1.createHash)('sha256').update(token).digest('hex');
        const user = await this.userRepository.findOne({
            where: {
                emailVerificationToken: hashedToken,
            },
        });
        if (!user || !user.emailVerificationExpiresAt || user.emailVerificationExpiresAt < new Date()) {
            throw new common_1.BadRequestException('Invalid or expired verification token');
        }
        user.emailVerified = true;
        user.emailVerificationToken = null;
        user.emailVerificationExpiresAt = null;
        await this.userRepository.save(user);
        return {
            message: 'Email successfully verified! You can now log in.',
        };
    }
    async resendVerificationEmail(email) {
        const user = await this.userRepository.findOne({
            where: { email },
        });
        if (!user) {
            return {
                message: 'If an account with that email exists and is unverified, a verification email has been sent',
            };
        }
        if (user.emailVerified) {
            return {
                message: 'If an account with that email exists and is unverified, a verification email has been sent',
            };
        }
        const verificationToken = (0, crypto_1.randomBytes)(32).toString('hex');
        const hashedToken = (0, crypto_1.createHash)('sha256').update(verificationToken).digest('hex');
        user.emailVerificationToken = hashedToken;
        user.emailVerificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
        await this.userRepository.save(user);
        try {
            await this.mailService.sendVerificationEmail(user.email, verificationToken, user.firstName);
        }
        catch (error) {
            this.logger.error('Failed to send verification email', error instanceof Error ? error.stack : error);
        }
        return {
            message: 'If an account with that email exists and is unverified, a verification email has been sent',
        };
    }
    async requestPasswordReset(passwordResetRequestDto) {
        const user = await this.userRepository.findOne({
            where: { email: passwordResetRequestDto.email },
        });
        if (!user) {
            return {
                message: 'If an account with that email exists, a password reset link has been sent',
            };
        }
        const resetToken = (0, crypto_1.randomBytes)(32).toString('hex');
        const hashedToken = (0, crypto_1.createHash)('sha256').update(resetToken).digest('hex');
        user.passwordResetToken = hashedToken;
        user.passwordResetExpiresAt = new Date(Date.now() + 3600000);
        await this.userRepository.save(user);
        try {
            await this.mailService.sendPasswordResetEmail(user.email, resetToken, user.firstName);
        }
        catch (error) {
            this.logger.error('Failed to send password reset email', error instanceof Error ? error.stack : error);
        }
        return {
            message: 'If an account with that email exists, a password reset link has been sent',
        };
    }
    async resetPassword(passwordResetDto) {
        const hashedToken = (0, crypto_1.createHash)('sha256').update(passwordResetDto.token).digest('hex');
        const matchedUser = await this.userRepository.findOne({
            where: {
                passwordResetToken: hashedToken,
            },
        });
        if (!matchedUser ||
            !matchedUser.passwordResetExpiresAt ||
            matchedUser.passwordResetExpiresAt < new Date()) {
            throw new common_1.BadRequestException('Invalid or expired reset token');
        }
        const hashedPassword = await bcrypt.hash(passwordResetDto.newPassword, 10);
        matchedUser.passwordHash = hashedPassword;
        matchedUser.passwordResetToken = null;
        matchedUser.passwordResetExpiresAt = null;
        await this.userRepository.save(matchedUser);
        return {
            message: 'Password successfully reset',
        };
    }
    formatUserWithFeatures(user) {
        let allowedFeatures;
        if (user.role === entities_1.UserRole.ADMIN) {
            allowedFeatures = Object.values(subscription_config_1.FeatureFlag);
        }
        else {
            allowedFeatures = (0, subscription_config_1.getTierFeatures)(entities_1.SubscriptionTier.FREE);
        }
        return {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role,
            subscriptionTier: entities_1.SubscriptionTier.FREE,
            emailVerified: user.emailVerified,
            isActive: user.isActive,
            allowedFeatures,
        };
    }
    async revokeSession(sessionId, userId) {
        await this.sessionsService.revokeSession(sessionId, userId);
    }
    async deleteDemoUser(userId) {
        const user = await this.userRepository.findOne({
            where: { id: userId, isDemo: true },
            select: ['id', 'email'],
        });
        if (!user) {
            this.logger.warn(`User ${userId} not found or is not a demo user`);
            return;
        }
        const success = await this.cleanupDemoUserData(userId, user.email, 'logout');
        if (!success) {
            throw new Error(`Failed to delete demo user ${userId}`);
        }
    }
    async cleanupDemoUsers() {
        this.logger.log('Running demo user cleanup...');
        try {
            const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
            const oldDemoUsers = await this.userRepository.find({
                where: {
                    isDemo: true,
                    createdAt: (0, typeorm_2.LessThan)(oneDayAgo),
                },
                select: ['id', 'email', 'createdAt'],
            });
            const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
            const inactiveDemoUsers = await this.userRepository.find({
                where: {
                    isDemo: true,
                    lastLoginAt: (0, typeorm_2.LessThan)(twoHoursAgo),
                },
                select: ['id', 'email', 'lastLoginAt'],
            });
            const usersWithExpiredSessions = await this.sessionsService.getUsersWithExpiredSessions(120);
            const demoUsersWithExpiredSessions = usersWithExpiredSessions.length > 0
                ? await this.userRepository.find({
                    where: usersWithExpiredSessions.map((userId) => ({ id: userId, isDemo: true })),
                    select: ['id', 'email'],
                })
                : [];
            const usersToDelete = new Map();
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
            let deletedCount = 0;
            for (const [userId, userInfo] of usersToDelete.entries()) {
                const success = await this.cleanupDemoUserData(userId, userInfo.email, userInfo.reason);
                if (success)
                    deletedCount++;
            }
            if (deletedCount > 0) {
                this.logger.log(`Total demo users cleaned up: ${deletedCount}`);
            }
            else {
                this.logger.log('No demo users to cleanup');
            }
        }
        catch (error) {
            this.logger.error('Failed to cleanup demo users', error);
        }
    }
    generateOtpCode() {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }
    async sendPhoneVerificationCode(sendPhoneDto) {
        const { phone } = sendPhoneDto;
        const expiresIn = 10 * 60 * 1000;
        const recentRequest = await this.phoneVerificationRepository.findOne({
            where: {
                phone,
                kind: entities_1.PhoneVerificationKind.VERIFICATION,
            },
            order: { createdAt: 'DESC' },
        });
        if (recentRequest) {
            const timeSinceLastRequest = Date.now() - recentRequest.createdAt.getTime();
            if (timeSinceLastRequest < 60000) {
                throw new common_1.BadRequestException('Please wait before requesting another verification code');
            }
        }
        const code = this.generateOtpCode();
        const codeHash = (0, crypto_1.createHash)('sha256').update(code).digest('hex');
        const expiresAt = new Date(Date.now() + expiresIn);
        await this.phoneVerificationRepository.update({ phone, kind: entities_1.PhoneVerificationKind.VERIFICATION, verified: false }, { verified: false });
        const verification = this.phoneVerificationRepository.create({
            phone,
            codeHash,
            kind: entities_1.PhoneVerificationKind.VERIFICATION,
            expiresAt,
            verified: false,
        });
        await this.phoneVerificationRepository.save(verification);
        try {
            await this.smsService.sendVerificationCode(phone, code);
        }
        catch (error) {
            this.logger.error('Failed to send verification SMS', error);
        }
        return {
            message: 'Verification code sent to your phone',
            expiresIn,
        };
    }
    async verifyPhoneCode(verifyPhoneDto) {
        const { phone, code } = verifyPhoneDto;
        const codeHash = (0, crypto_1.createHash)('sha256').update(code).digest('hex');
        const verification = await this.phoneVerificationRepository.findOne({
            where: {
                phone,
                codeHash,
                kind: entities_1.PhoneVerificationKind.VERIFICATION,
                verified: false,
            },
        });
        if (!verification) {
            throw new common_1.UnauthorizedException('Invalid or expired verification code');
        }
        if (verification.expiresAt < new Date()) {
            throw new common_1.UnauthorizedException('Verification code has expired');
        }
        verification.verified = true;
        await this.phoneVerificationRepository.save(verification);
        return {
            message: 'Phone number verified successfully',
            verified: true,
        };
    }
    async phoneLogin(phoneLoginDto, userAgent, ipAddress) {
        const { phone, code } = phoneLoginDto;
        const loginCodeHash = (0, crypto_1.createHash)('sha256').update(code).digest('hex');
        let user = await this.userRepository.findOne({
            where: { phone },
        });
        const verification = await this.phoneVerificationRepository.findOne({
            where: {
                phone,
                codeHash: loginCodeHash,
                kind: entities_1.PhoneVerificationKind.LOGIN,
                verified: false,
            },
        });
        if (!verification) {
            throw new common_1.UnauthorizedException('Invalid or expired login code');
        }
        if (verification.expiresAt < new Date()) {
            throw new common_1.UnauthorizedException('Login code has expired');
        }
        if (!user) {
            const crypto = await Promise.resolve().then(() => __importStar(require('crypto')));
            const randomPassword = crypto.randomBytes(32).toString('hex');
            user = this.userRepository.create({
                email: `phone_${Date.now()}@fms.app`,
                phone,
                phoneVerified: true,
                passwordHash: await bcrypt.hash(randomPassword, 10),
                firstName: 'Phone',
                lastName: 'User',
                emailVerified: true,
                role: entities_1.UserRole.USER,
            });
            await this.userRepository.save(user);
            this.logger.log(`New user registered via phone login: ${user.id}`);
        }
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
    async phoneRegister(phoneRegisterDto, userAgent, ipAddress) {
        const { phone, code, firstName, lastName } = phoneRegisterDto;
        const regCodeHash = (0, crypto_1.createHash)('sha256').update(code).digest('hex');
        const verification = await this.phoneVerificationRepository.findOne({
            where: {
                phone,
                codeHash: regCodeHash,
                kind: entities_1.PhoneVerificationKind.VERIFICATION,
                verified: false,
            },
        });
        if (!verification) {
            throw new common_1.UnauthorizedException('Invalid or expired verification code');
        }
        if (verification.expiresAt < new Date()) {
            throw new common_1.UnauthorizedException('Verification code has expired');
        }
        const existingUser = await this.userRepository.findOne({
            where: { phone },
        });
        if (existingUser) {
            throw new common_1.ConflictException('An account with this phone number already exists');
        }
        const derivedEmail = `phone_${Date.now()}@fms.app`;
        const crypto = await Promise.resolve().then(() => __importStar(require('crypto')));
        const randomPassword = crypto.randomBytes(32).toString('hex');
        const user = this.userRepository.create({
            email: derivedEmail,
            phone,
            phoneVerified: true,
            passwordHash: await bcrypt.hash(randomPassword, 10),
            firstName,
            lastName,
            emailVerified: true,
            role: entities_1.UserRole.USER,
        });
        await this.userRepository.save(user);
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
    async requestPhoneLoginCode(phone) {
        const expiresIn = 10 * 60 * 1000;
        const user = await this.userRepository.findOne({
            where: { phone },
        });
        if (!user) {
            return {
                message: 'If an account with this phone exists, a login code has been sent',
                expiresIn,
            };
        }
        const recentRequest = await this.phoneVerificationRepository.findOne({
            where: {
                phone,
                kind: entities_1.PhoneVerificationKind.LOGIN,
            },
            order: { createdAt: 'DESC' },
        });
        if (recentRequest) {
            const timeSinceLastRequest = Date.now() - recentRequest.createdAt.getTime();
            if (timeSinceLastRequest < 60000) {
                throw new common_1.BadRequestException('Please wait before requesting another login code');
            }
        }
        const code = this.generateOtpCode();
        const loginCodeHash2 = (0, crypto_1.createHash)('sha256').update(code).digest('hex');
        const expiresAt = new Date(Date.now() + expiresIn);
        await this.phoneVerificationRepository.update({ phone, kind: entities_1.PhoneVerificationKind.LOGIN, verified: false }, { verified: false });
        const verification = this.phoneVerificationRepository.create({
            phone,
            codeHash: loginCodeHash2,
            kind: entities_1.PhoneVerificationKind.LOGIN,
            expiresAt,
            verified: false,
            userId: user.id,
        });
        await this.phoneVerificationRepository.save(verification);
        try {
            await this.smsService.sendLoginCode(phone, code);
        }
        catch (error) {
            this.logger.error('Failed to send login SMS', error);
        }
        return {
            message: 'If an account with this phone exists, a login code has been sent',
            expiresIn,
        };
    }
    async enablePhone2FA(userId, phone) {
        const user = await this.userRepository.findOne({ where: { id: userId } });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        const code = this.generateOtpCode();
        const phone2FACodeHash = (0, crypto_1.createHash)('sha256').update(code).digest('hex');
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
        const verification = this.phoneVerificationRepository.create({
            phone,
            codeHash: phone2FACodeHash,
            kind: entities_1.PhoneVerificationKind.VERIFICATION,
            expiresAt,
            verified: false,
            userId,
        });
        await this.phoneVerificationRepository.save(verification);
        try {
            await this.smsService.sendVerificationCode(phone, code);
        }
        catch (error) {
            this.logger.error('Failed to send verification SMS for 2FA', error);
        }
        return {
            message: 'Verification code sent to your phone',
        };
    }
};
exports.AuthService = AuthService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_HOUR),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AuthService.prototype, "cleanupExpiredDemoUsers", null);
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_30_MINUTES),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AuthService.prototype, "cleanupDemoUsers", null);
exports.AuthService = AuthService = AuthService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectDataSource)()),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.Category)),
    __param(4, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(5, (0, typeorm_1.InjectRepository)(entities_1.Budget)),
    __param(6, (0, typeorm_1.InjectRepository)(entities_1.InvestmentLot)),
    __param(7, (0, typeorm_1.InjectRepository)(entities_1.Tag)),
    __param(8, (0, typeorm_1.InjectRepository)(entities_1.Reminder)),
    __param(9, (0, typeorm_1.InjectRepository)(entities_1.Notification)),
    __param(10, (0, typeorm_1.InjectRepository)(entities_1.OAuthConnection)),
    __param(11, (0, typeorm_1.InjectRepository)(entities_1.PhoneVerification)),
    __param(12, (0, typeorm_1.InjectRepository)(entities_1.TwoFactorBackupCode)),
    __metadata("design:paramtypes", [typeorm_2.DataSource,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        jwt_1.JwtService,
        config_1.ConfigService,
        sessions_service_1.SessionsService,
        mail_service_1.MailService,
        sms_service_1.SmsService])
], AuthService);
