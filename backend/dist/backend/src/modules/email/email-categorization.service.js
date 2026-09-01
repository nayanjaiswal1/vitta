"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var EmailCategorizationService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailCategorizationService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
let EmailCategorizationService = EmailCategorizationService_1 = class EmailCategorizationService {
    constructor(categoryRepository) {
        this.categoryRepository = categoryRepository;
        this.logger = new common_1.Logger(EmailCategorizationService_1.name);
        this.merchantCategoryMap = {
            zomato: 'food_delivery',
            swiggy: 'food_delivery',
            'uber eats': 'food_delivery',
            doordash: 'food_delivery',
            grubhub: 'food_delivery',
            dominos: 'food_delivery',
            'pizza hut': 'food_delivery',
            mcdonald: 'food_delivery',
            kfc: 'food_delivery',
            starbucks: 'coffee',
            dunkin: 'coffee',
            cafe: 'coffee',
            amazon: 'shopping',
            flipkart: 'shopping',
            ebay: 'shopping',
            walmart: 'shopping',
            target: 'shopping',
            myntra: 'shopping',
            ajio: 'shopping',
            nykaa: 'shopping',
            uber: 'transportation',
            lyft: 'transportation',
            ola: 'transportation',
            rapido: 'transportation',
            gas: 'fuel',
            petrol: 'fuel',
            shell: 'fuel',
            bp: 'fuel',
            netflix: 'entertainment',
            spotify: 'entertainment',
            'amazon prime': 'entertainment',
            disney: 'entertainment',
            youtube: 'entertainment',
            'apple music': 'entertainment',
            hotstar: 'entertainment',
            electricity: 'utilities',
            water: 'utilities',
            internet: 'utilities',
            mobile: 'utilities',
            phone: 'utilities',
            airtel: 'utilities',
            jio: 'utilities',
            vodafone: 'utilities',
            pharmacy: 'health',
            hospital: 'health',
            doctor: 'health',
            medical: 'health',
            apollo: 'health',
            gym: 'fitness',
            fitness: 'fitness',
            flight: 'travel',
            hotel: 'travel',
            airbnb: 'travel',
            'booking.com': 'travel',
            makemytrip: 'travel',
            goibibo: 'travel',
            cleartrip: 'travel',
            salary: 'salary',
            payroll: 'salary',
            freelance: 'freelance',
            refund: 'refund',
            cashback: 'cashback',
        };
        this.keywordCategoryMap = {
            restaurant: 'dining',
            food: 'groceries',
            grocery: 'groceries',
            supermarket: 'groceries',
            meal: 'dining',
            lunch: 'dining',
            dinner: 'dining',
            breakfast: 'dining',
            purchase: 'shopping',
            order: 'shopping',
            product: 'shopping',
            item: 'shopping',
            ride: 'transportation',
            trip: 'transportation',
            taxi: 'transportation',
            cab: 'transportation',
            bus: 'transportation',
            train: 'transportation',
            metro: 'transportation',
            bill: 'utilities',
            payment: 'bills',
            recharge: 'utilities',
            subscription: 'subscriptions',
            movie: 'entertainment',
            ticket: 'entertainment',
            deposit: 'income',
            credit: 'income',
            received: 'income',
            'transfer from': 'income',
        };
        this.categoryNameMap = {
            'Food & Dining': ['food_delivery', 'dining', 'restaurant'],
            Groceries: ['groceries', 'supermarket'],
            Shopping: ['shopping', 'online shopping'],
            Transportation: ['transportation', 'uber', 'taxi', 'cab'],
            Fuel: ['fuel', 'gas', 'petrol'],
            Entertainment: ['entertainment', 'subscriptions', 'streaming'],
            Utilities: ['utilities', 'bills'],
            'Health & Fitness': ['health', 'fitness', 'medical', 'pharmacy'],
            Travel: ['travel', 'flight', 'hotel'],
            Salary: ['salary', 'income', 'payroll'],
            'Coffee & Snacks': ['coffee', 'snacks'],
        };
    }
    async categorizeTransaction(userId, merchant, description, amount, type) {
        try {
            const categories = await this.categoryRepository.find({
                where: { userId },
            });
            if (categories.length === 0) {
                this.logger.debug('No categories found for user');
                return { categoryId: null, confidence: 0 };
            }
            if (merchant) {
                const merchantMatch = this.findCategoryByMerchant(merchant, categories);
                if (merchantMatch) {
                    return { categoryId: merchantMatch.id, confidence: 0.9 };
                }
            }
            const keywordMatch = this.findCategoryByKeywords(description, categories);
            if (keywordMatch) {
                return { categoryId: keywordMatch.id, confidence: 0.75 };
            }
            const amountMatch = this.findCategoryByAmount(amount, type, description, categories);
            if (amountMatch) {
                return { categoryId: amountMatch.id, confidence: 0.6 };
            }
            this.logger.debug(`No category match found for merchant: ${merchant}, description: ${description}`);
            return { categoryId: null, confidence: 0 };
        }
        catch (error) {
            this.logger.error('Failed to categorize transaction', error.stack);
            return { categoryId: null, confidence: 0 };
        }
    }
    findCategoryByMerchant(merchant, categories) {
        const normalizedMerchant = merchant.toLowerCase().trim();
        for (const [merchantKey, categoryTag] of Object.entries(this.merchantCategoryMap)) {
            if (normalizedMerchant.includes(merchantKey.toLowerCase())) {
                const category = this.findCategoryByTag(categoryTag, categories);
                if (category) {
                    this.logger.debug(`Matched merchant "${merchant}" to category "${category.name}"`);
                    return category;
                }
            }
        }
        return null;
    }
    findCategoryByKeywords(description, categories) {
        const normalizedDescription = description.toLowerCase().trim();
        for (const [keyword, categoryTag] of Object.entries(this.keywordCategoryMap)) {
            if (normalizedDescription.includes(keyword.toLowerCase())) {
                const category = this.findCategoryByTag(categoryTag, categories);
                if (category) {
                    this.logger.debug(`Matched keyword "${keyword}" in description to category "${category.name}"`);
                    return category;
                }
            }
        }
        return null;
    }
    findCategoryByAmount(amount, type, description, categories) {
        if (type === 'income' && amount > 10000) {
            const category = this.findCategoryByTag('salary', categories);
            if (category) {
                this.logger.debug(`Matched large income amount to salary category`);
                return category;
            }
        }
        if (type === 'expense' && amount < 500 && description.toLowerCase().includes('food')) {
            const category = this.findCategoryByTag('food_delivery', categories);
            if (category) {
                return category;
            }
        }
        return null;
    }
    findCategoryByTag(tag, categories) {
        const exactMatch = categories.find((c) => c.name.toLowerCase() === tag.toLowerCase());
        if (exactMatch)
            return exactMatch;
        for (const [categoryName, tags] of Object.entries(this.categoryNameMap)) {
            if (tags.some((t) => t.toLowerCase() === tag.toLowerCase())) {
                const category = categories.find((c) => c.name.toLowerCase() === categoryName.toLowerCase() ||
                    tags.some((t) => c.name.toLowerCase().includes(t.toLowerCase())));
                if (category)
                    return category;
            }
        }
        const partialMatch = categories.find((c) => c.name.toLowerCase().includes(tag.toLowerCase()));
        if (partialMatch)
            return partialMatch;
        return null;
    }
    async bulkCategorizeTransactions(userId, transactions) {
        const results = [];
        for (const tx of transactions) {
            const result = await this.categorizeTransaction(userId, tx.merchant, tx.description, tx.amount, tx.type);
            results.push(result);
        }
        return results;
    }
};
exports.EmailCategorizationService = EmailCategorizationService;
exports.EmailCategorizationService = EmailCategorizationService = EmailCategorizationService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Category)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], EmailCategorizationService);
//# sourceMappingURL=email-categorization.service.js.map