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
var AiService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiService = void 0;
const common_1 = require("@nestjs/common");
const date_window_1 = require("../transactions/date-window");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const config_1 = require("@nestjs/config");
const openai_1 = require("openai");
const entities_1 = require("../../database/entities");
const ai_dto_1 = require("./dto/ai.dto");
const auth_constants_1 = require("../../shared/constants/auth.constants");
const BULK_CATEGORIZE_BATCH = 40;
const normalizeName = (name) => name.replace(/^["'\s*-]+|["'.\s*]+$/g, '').toLowerCase();
let AiService = AiService_1 = class AiService {
    constructor(transactionRepository, categoryRepository, budgetRepository, tagRepository, configService) {
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
        this.budgetRepository = budgetRepository;
        this.tagRepository = tagRepository;
        this.configService = configService;
        this.logger = new common_1.Logger(AiService_1.name);
        const apiKey = this.configService.get('OPENAI_API_KEY');
        const geminiKey = this.configService.get('GEMINI_API_KEY');
        if (apiKey) {
            this.openai = new openai_1.OpenAI({ apiKey, maxRetries: 3 });
            this.model = this.configService.get('OPENAI_MODEL', 'gpt-4o-mini');
        }
        else if (geminiKey) {
            this.openai = new openai_1.OpenAI({
                apiKey: geminiKey,
                baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
                maxRetries: 3,
            });
            this.model = this.configService.get('GEMINI_MODEL', 'gemini-3.5-flash-lite');
            const completions = this.openai.chat.completions;
            const create = completions.create.bind(completions);
            completions.create = ((body, options) => create({ reasoning_effort: 'minimal', ...body }, options));
        }
    }
    sanitizeForPrompt(input) {
        return input.replace(/[<>]/g, '').replace(/\{|\}/g, '').slice(0, 1000);
    }
    async autoCategorize(userId, dto) {
        this.checkOpenAIAvailability();
        const categories = await this.categoryRepository.find({
            where: [{ userId }, { isDefault: true }],
        });
        const categoryList = categories
            .map((c) => `- ${c.name}: ${c.description || 'No description'}`)
            .join('\n');
        const prompt = `You are a financial categorization assistant. Categorize the following transaction into one of the available categories.

Transaction Details:
- Description: ${this.sanitizeForPrompt(dto.description)}
- Amount: ${dto.amount}
${dto.merchantName ? `- Merchant: ${this.sanitizeForPrompt(dto.merchantName)}` : ''}

Available Categories:
${categoryList}

Use what the merchant sells, not the words in its name (e.g. a petroleum/petrol pump/HPCL/BPCL/IOCL is fuel; a "medical" or "pharmacy" is health). Indian bank descriptions often carry UPI/POS prefixes; ignore them.
Return ONLY the exact category name that best matches this transaction. If no category fits well, return "Uncategorized".`;
        try {
            const completion = await this.openai.chat.completions.create({
                model: this.model,
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.3,
                max_tokens: 50,
            });
            const suggestedCategoryName = completion.choices[0]?.message?.content?.trim();
            const answer = suggestedCategoryName?.replace(/^["'\s-]+|["'.\s]+$/g, '').toLowerCase();
            const matchedCategory = categories.find((c) => c.name.toLowerCase() === answer);
            return {
                suggestedCategory: matchedCategory?.name || 'Uncategorized',
                categoryId: matchedCategory?.id || null,
                confidence: matchedCategory ? 'high' : 'low',
            };
        }
        catch (error) {
            this.logger.error('Failed to categorize transaction', {
                error: error.message,
                stack: error.stack,
                userId,
                amount: dto.amount,
            });
            throw new common_1.BadRequestException('Failed to categorize transaction. Please try again.');
        }
    }
    async categorizeBulk(userId, items) {
        this.checkOpenAIAvailability();
        const categories = await this.categoryRepository.find({
            where: [{ userId }, { isDefault: true }],
        });
        const byName = new Map(categories.map((c) => [normalizeName(c.name), c]));
        const categoryList = categories
            .map((c) => `- ${c.name}: ${c.description || 'No description'}`)
            .join('\n');
        const results = items.map(() => ({ success: false, error: 'No category returned' }));
        for (let start = 0; start < items.length; start += BULK_CATEGORIZE_BATCH) {
            const batch = items.slice(start, start + BULK_CATEGORIZE_BATCH);
            const lines = batch
                .map((tx, i) => `${i + 1}. ${this.sanitizeForPrompt(tx.description)} | amount ${tx.amount}${tx.merchantName ? ` | merchant ${this.sanitizeForPrompt(tx.merchantName)}` : ''}`)
                .join('\n');
            const prompt = `You are a financial categorization assistant. Categorize each numbered transaction into one of the available categories.

Available Categories:
${categoryList}

Transactions:
${lines}

Use what the merchant sells, not the words in its name (e.g. a petroleum/petrol pump/HPCL/BPCL/IOCL is fuel; a "medical" or "pharmacy" is health). Indian bank descriptions often carry UPI/POS prefixes; ignore them.
Reply with exactly one line per transaction, in the form "<number>: <exact category name>", nothing else. If no category fits well, use "Uncategorized".`;
            try {
                const completion = await this.openai.chat.completions.create({
                    model: this.model,
                    messages: [{ role: 'user', content: prompt }],
                    temperature: 0.2,
                    max_tokens: 1500,
                });
                const reply = completion.choices[0]?.message?.content ?? '';
                for (const line of reply.split('\n')) {
                    const m = line.match(/^\s*(\d+)\s*[:.)\-]\s*(.+?)\s*$/);
                    const row = m ? Number(m[1]) - 1 : -1;
                    if (!m || row < 0 || row >= batch.length)
                        continue;
                    const matched = byName.get(normalizeName(m[2]));
                    results[start + row] = {
                        success: true,
                        suggestedCategory: matched?.name || 'Uncategorized',
                        categoryId: matched?.id || null,
                        confidence: matched ? 'high' : 'low',
                    };
                }
            }
            catch (error) {
                this.logger.error('Failed to categorize batch', { error: error.message, userId });
                batch.forEach((_, i) => {
                    results[start + i] = { success: false, error: 'AI categorisation failed' };
                });
            }
        }
        return { results };
    }
    async parseReceipt(dto) {
        this.checkOpenAIAvailability();
        const prompt = `You are a receipt parsing assistant. Extract transaction details from the following receipt data and return them in JSON format.

Receipt Data:
${this.sanitizeForPrompt(dto.receiptData)}

Extract and return ONLY a valid JSON object with these fields:
{
  "merchantName": "merchant name",
  "amount": number,
  "date": "YYYY-MM-DD",
  "items": ["item1", "item2"],
  "category": "suggested category",
  "paymentMethod": "cash/card/etc"
}

If a field cannot be determined, use null.`;
        try {
            const completion = await this.openai.chat.completions.create({
                model: this.model,
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.2,
                max_tokens: 500,
            });
            const responseText = completion.choices[0]?.message?.content?.trim();
            if (!responseText) {
                throw new Error('No response from AI');
            }
            const jsonMatch = responseText.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('Could not parse receipt data');
            }
            let parsedData;
            try {
                parsedData = JSON.parse(jsonMatch[0]);
            }
            catch (parseError) {
                throw new Error('Could not parse receipt data: invalid JSON');
            }
            return {
                success: true,
                data: parsedData,
            };
        }
        catch (error) {
            this.logger.error('Failed to parse receipt', {
                error: error.message,
                stack: error.stack,
            });
            throw new common_1.BadRequestException('Failed to parse receipt. Please try again.');
        }
    }
    async extractTransactionData(fileBuffer, mimeType) {
        this.checkOpenAIAvailability();
        const base64Image = fileBuffer.toString('base64');
        const dataUrl = `data:${mimeType};base64,${base64Image}`;
        const prompt = `Analyze this receipt/invoice image and extract the following transaction details in JSON format:
- merchantName (string)
- amount (number)
- currency (string, e.g., USD)
- date (string, YYYY-MM-DD)
- category (string, inferred)
- items (array of objects with name, price)
- total (number)
- tax (number)
- tip (number)
- paymentMethod (string)

Return ONLY the JSON object.`;
        try {
            const completion = await this.openai.chat.completions.create({
                model: 'gpt-4o-mini',
                messages: [
                    {
                        role: 'user',
                        content: [
                            { type: 'text', text: prompt },
                            {
                                type: 'image_url',
                                image_url: {
                                    url: dataUrl,
                                },
                            },
                        ],
                    },
                ],
                max_tokens: 1000,
            });
            const responseText = completion.choices[0]?.message?.content?.trim();
            if (!responseText) {
                throw new Error('No response from AI');
            }
            const jsonMatch = responseText.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('Could not parse receipt data');
            }
            try {
                return JSON.parse(jsonMatch[0]);
            }
            catch (parseError) {
                throw new Error('Could not parse receipt data: invalid JSON');
            }
        }
        catch (error) {
            throw new common_1.BadRequestException('Failed to extract data from image: ' + error.message);
        }
    }
    async detectDuplicates(userId, dto) {
        const threshold = dto.threshold || 60;
        const timeWindow = dto.timeWindow || 3;
        const includeCategories = dto.includeCategories !== false;
        const candidates = await this.transactionRepository
            .createQueryBuilder('t1')
            .leftJoinAndSelect('t1.account', 'account')
            .leftJoinAndSelect('t1.category', 'category')
            .where('t1.userId = :userId', { userId })
            .andWhere('t1.deletedAt IS NULL')
            .andWhere(`
        EXISTS (
          SELECT 1 FROM transactions t2
          WHERE t2.user_id = t1.user_id
          AND t2.id != t1.id
          AND t2.deleted_at IS NULL
          AND t2.merged_into_id IS NULL
          AND ABS(t1.amount - t2.amount) < t1.amount * 0.01
          AND ABS(EXTRACT(DAY FROM t1.date - t2.date)) <= :timeWindow
        )
      `)
            .setParameter('timeWindow', timeWindow)
            .take(1000)
            .getMany();
        const duplicateGroups = [];
        const processedIds = new Set();
        for (const transaction of candidates) {
            if (processedIds.has(transaction.id))
                continue;
            const duplicates = [];
            const potentialMatches = candidates.filter((c) => {
                if (c.id === transaction.id || processedIds.has(c.id))
                    return false;
                if (transaction.duplicateExclusionIds?.includes(c.id) ||
                    c.duplicateExclusionIds?.includes(transaction.id)) {
                    return false;
                }
                const confidence = this.calculateDuplicateConfidence(transaction, c, timeWindow, includeCategories);
                return confidence >= threshold;
            });
            for (const candidate of potentialMatches) {
                const confidence = this.calculateDuplicateConfidence(transaction, candidate, timeWindow, includeCategories);
                if (confidence >= threshold) {
                    duplicates.push({
                        id: candidate.id,
                        description: candidate.description,
                        amount: Number(candidate.amount),
                        date: candidate.date,
                        accountId: candidate.accountId,
                        accountName: candidate.account?.name || 'Unknown',
                        categoryId: candidate.categoryId,
                        categoryName: candidate.category?.name || 'Uncategorized',
                        confidence: Math.round(confidence),
                    });
                    processedIds.add(candidate.id);
                }
            }
            if (duplicates.length > 0) {
                const groupConfidence = duplicates.reduce((sum, d) => sum + d.confidence, 0) / duplicates.length;
                duplicateGroups.push({
                    transactions: [
                        {
                            id: transaction.id,
                            description: transaction.description,
                            amount: Number(transaction.amount),
                            date: transaction.date,
                            accountId: transaction.accountId,
                            accountName: transaction.account?.name || 'Unknown',
                            categoryId: transaction.categoryId,
                            categoryName: transaction.category?.name || 'Uncategorized',
                            confidence: 100,
                        },
                        ...duplicates,
                    ],
                    confidence: Math.round(groupConfidence),
                });
                processedIds.add(transaction.id);
            }
        }
        duplicateGroups.sort((a, b) => b.confidence - a.confidence);
        return {
            totalGroups: duplicateGroups.length,
            groups: duplicateGroups,
        };
    }
    calculateDuplicateConfidence(t1, t2, timeWindow, includeCategories) {
        const amount1 = Number(t1.amount);
        const amount2 = Number(t2.amount);
        const amountDiff = Math.abs(amount1 - amount2);
        const amountMatch = amountDiff < amount1 * 0.01 ? 100 : 0;
        const amountScore = (amountMatch / 100) * 40;
        const date1 = new Date(t1.date);
        const date2 = new Date(t2.date);
        const daysDiff = Math.abs((date1.getTime() - date2.getTime()) / (1000 * 60 * 60 * 24));
        let dateMatch = 0;
        if (daysDiff === 0)
            dateMatch = 100;
        else if (daysDiff === 1)
            dateMatch = 66;
        else if (daysDiff === 2)
            dateMatch = 33;
        else if (daysDiff <= timeWindow)
            dateMatch = 10;
        const dateScore = (dateMatch / 100) * 30;
        const desc1 = this.normalizeDescription(t1.description);
        const desc2 = this.normalizeDescription(t2.description);
        const descSimilarity = this.calculateStringSimilarity(desc1, desc2);
        const descScore = descSimilarity * 20;
        const accountMatch = t1.accountId === t2.accountId ? 100 : 0;
        const accountScore = (accountMatch / 100) * 5;
        let categoryScore = 0;
        if (includeCategories && t1.categoryId && t2.categoryId) {
            const categoryMatch = t1.categoryId === t2.categoryId ? 100 : 0;
            categoryScore = (categoryMatch / 100) * 5;
        }
        return amountScore + dateScore + descScore + accountScore + categoryScore;
    }
    normalizeDescription(desc) {
        return desc
            .toLowerCase()
            .replace(/[^\w\s]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
    }
    async generateInsights(userId, dto) {
        this.checkOpenAIAvailability();
        const startDate = dto.startDate ? new Date(dto.startDate) : new Date();
        if (!dto.startDate) {
            startDate.setMonth(startDate.getMonth() - 1);
        }
        const endDate = dto.endDate ? new Date(dto.endDate) : new Date();
        const [transactions, budgets] = await Promise.all([
            (0, date_window_1.findCounted)(this.transactionRepository, {
                where: {
                    userId,
                    date: (0, typeorm_2.Between)(startDate, endDate),
                },
                relations: ['category'],
                take: auth_constants_1.AI_CONSTANTS.MAX_TRANSACTIONS_FOR_INSIGHTS,
                order: { date: 'DESC' },
            }),
            this.budgetRepository.find({ where: { userId } }),
        ]);
        if (transactions.length >= auth_constants_1.AI_CONSTANTS.MAX_TRANSACTIONS_FOR_INSIGHTS) {
            this.logger.warn(`Transaction count exceeded ${auth_constants_1.AI_CONSTANTS.MAX_TRANSACTIONS_FOR_INSIGHTS} for user ${userId}. Results may be incomplete.`);
        }
        const income = transactions
            .filter((t) => t.type === 'income')
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const expenses = transactions
            .filter((t) => t.type === 'expense')
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const categoryBreakdown = transactions
            .filter((t) => t.type === 'expense')
            .reduce((acc, t) => {
            const catName = t.category?.name || 'Uncategorized';
            acc[catName] = (acc[catName] || 0) + Number(t.amount);
            return acc;
        }, {});
        const topCategories = Object.entries(categoryBreakdown)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 5)
            .map(([name, amount]) => `${name}: $${amount.toFixed(2)}`);
        const budgetStatus = budgets.map((b) => {
            const budgetTransactions = transactions.filter((t) => {
                if (t.type !== 'expense')
                    return false;
                if (t.date < b.startDate || t.date > b.endDate)
                    return false;
                if (b.scope === 'category' && b.categoryId) {
                    return t.categoryId === b.categoryId;
                }
                else if (b.scope === 'overall') {
                    return true;
                }
                return false;
            });
            const spent = budgetTransactions.reduce((sum, t) => sum + Number(t.amount), 0);
            return {
                name: b.name,
                spent,
                budget: Number(b.amount),
                percentage: ((spent / Number(b.amount)) * 100).toFixed(1),
            };
        });
        const prompt = `You are a personal financial advisor AI. Analyze the following financial data and provide 3-5 actionable insights and recommendations.

Period: ${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}

Financial Summary:
- Total Income: $${income.toFixed(2)}
- Total Expenses: $${expenses.toFixed(2)}
- Net Cash Flow: $${(income - expenses).toFixed(2)}
- Savings Rate: ${income > 0 ? (((income - expenses) / income) * 100).toFixed(1) : 0}%

Top Spending Categories:
${topCategories.join('\n')}

Budget Status:
${budgetStatus.map((b) => `- ${b.name}: ${b.percentage}% used ($${b.spent}/$${b.budget})`).join('\n')}

Provide insights in the following format:
1. [Insight about spending patterns]
2. [Recommendation for improvement]
3. [Observation about savings or budget adherence]
4. [Warning about concerning trends, if any]
5. [Positive reinforcement or achievement highlight]

Keep insights concise, actionable, and personalized.`;
        try {
            const completion = await this.openai.chat.completions.create({
                model: this.model,
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.7,
                max_tokens: 500,
            });
            const insights = completion.choices[0]?.message?.content?.trim() || '';
            return {
                period: {
                    startDate: startDate.toISOString().split('T')[0],
                    endDate: endDate.toISOString().split('T')[0],
                },
                summary: {
                    income: Number(income.toFixed(2)),
                    expenses: Number(expenses.toFixed(2)),
                    netCashFlow: Number((income - expenses).toFixed(2)),
                    savingsRate: income > 0 ? Number((((income - expenses) / income) * 100).toFixed(2)) : 0,
                },
                insights: insights.split('\n').filter((line) => line.trim().length > 0),
                generatedAt: new Date().toISOString(),
            };
        }
        catch (error) {
            throw new common_1.BadRequestException('Failed to generate insights: ' + error.message);
        }
    }
    async processNaturalLanguageQuery(userId, dto) {
        this.checkOpenAIAvailability();
        const recentTransactions = await this.transactionRepository.find({
            where: { userId },
            order: { date: 'DESC' },
            take: 100,
            relations: ['category'],
        });
        const categories = await this.categoryRepository.find({
            where: [{ userId }, { isDefault: true }],
        });
        const income = recentTransactions
            .filter((t) => t.type === 'income')
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const expenses = recentTransactions
            .filter((t) => t.type === 'expense')
            .reduce((sum, t) => sum + Number(t.amount), 0);
        const prompt = `You are a financial assistant AI with access to the user's transaction data. Answer the following question based on the provided financial data.

User Question: ${dto.query}

Available Data Summary:
- Total Recent Transactions: ${recentTransactions.length}
- Total Income: $${income.toFixed(2)}
- Total Expenses: $${expenses.toFixed(2)}
- Available Categories: ${categories.map((c) => c.name).join(', ')}

Transaction Sample (last 10):
${recentTransactions
            .slice(0, 10)
            .map((t) => `- ${t.date.toISOString().split('T')[0]}: ${t.description} - $${t.amount} (${t.type}) [${t.category?.name || 'Uncategorized'}]`)
            .join('\n')}

Provide a clear, concise answer to the user's question. If you need to calculate something, show your work. If the data is insufficient, explain what additional information would be helpful.`;
        try {
            const completion = await this.openai.chat.completions.create({
                model: this.model,
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.5,
                max_tokens: 300,
            });
            const answer = completion.choices[0]?.message?.content?.trim();
            return {
                query: dto.query,
                answer,
                contextUsed: {
                    transactionCount: recentTransactions.length,
                    dateRange: {
                        from: recentTransactions[recentTransactions.length - 1]?.date
                            .toISOString()
                            .split('T')[0],
                        to: recentTransactions[0]?.date.toISOString().split('T')[0],
                    },
                },
            };
        }
        catch (error) {
            throw new common_1.BadRequestException('Failed to process query: ' + error.message);
        }
    }
    async getSmartSuggestions(userId, limit = 3) {
        this.checkOpenAIAvailability();
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
        const [transactions, budgets] = await Promise.all([
            (0, date_window_1.findCounted)(this.transactionRepository, {
                where: {
                    userId,
                    date: (0, typeorm_2.Between)(threeMonthsAgo, new Date()),
                },
                relations: ['category'],
                take: auth_constants_1.AI_CONSTANTS.MAX_TRANSACTIONS_FOR_INSIGHTS,
                order: { date: 'DESC' },
            }),
            this.budgetRepository.find({
                where: { userId },
            }),
        ]);
        if (transactions.length >= auth_constants_1.AI_CONSTANTS.MAX_TRANSACTIONS_FOR_INSIGHTS) {
            this.logger.warn(`Transaction count exceeded ${auth_constants_1.AI_CONSTANTS.MAX_TRANSACTIONS_FOR_INSIGHTS} for user ${userId}. Results may be incomplete.`);
        }
        const categorySpending = transactions
            .filter((t) => t.type === 'expense')
            .reduce((acc, t) => {
            const catName = t.category?.name || 'Uncategorized';
            if (!acc[catName]) {
                acc[catName] = { total: 0, count: 0, transactions: [] };
            }
            acc[catName].total += Number(t.amount);
            acc[catName].count += 1;
            acc[catName].transactions.push(t);
            return acc;
        }, {});
        const prompt = `You are a financial optimization AI. Based on the spending patterns, provide ${limit} smart, actionable suggestions for saving money or improving financial habits.

Spending Analysis (Last 3 Months):
${Object.entries(categorySpending)
            .slice(0, 10)
            .map(([cat, data]) => `- ${cat}: $${data.total.toFixed(2)} (${data.count} transactions, avg $${(data.total / data.count).toFixed(2)})`)
            .join('\n')}

Current Budgets:
${budgets.map((b) => `- ${b.name}: $${b.amount} ${b.period}`).join('\n')}

Provide ${limit} specific suggestions in this format:
1. [Category]: [Actionable suggestion with estimated savings]

Example: "Dining Out: Consider meal prepping 2-3 times per week. Could save ~$150/month"

Focus on high-impact, realistic changes.`;
        try {
            const completion = await this.openai.chat.completions.create({
                model: this.model,
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.7,
                max_tokens: 400,
            });
            const suggestions = completion.choices[0]?.message?.content
                ?.trim()
                .split('\n')
                .filter((line) => line.trim().length > 0);
            return {
                suggestions,
                analysisDate: new Date().toISOString(),
                periodAnalyzed: {
                    from: threeMonthsAgo.toISOString().split('T')[0],
                    to: new Date().toISOString().split('T')[0],
                },
            };
        }
        catch (error) {
            throw new common_1.BadRequestException('Failed to generate suggestions: ' + error.message);
        }
    }
    async generateBudget(userId, dto) {
        this.checkOpenAIAvailability();
        const [categories, tags] = await Promise.all([
            this.categoryRepository.find({
                where: [{ userId }, { isDefault: true }],
                order: { name: 'ASC' },
            }),
            this.tagRepository.find({
                where: [{ userId }, { isDefault: true }],
                order: { name: 'ASC' },
            }),
        ]);
        const fixedExpenses = (dto.savingsGoal || 0) + (dto.debtPayments || 0);
        const regularExpensesTotal = dto.regularExpenses?.reduce((sum, exp) => {
            const match = exp.match(/\$?(\d+\.?\d*)/);
            return sum + (match ? parseFloat(match[1]) : 0);
        }, 0) || 0;
        const availableForBudgets = dto.monthlyIncome - fixedExpenses - regularExpensesTotal;
        const categoryList = categories
            .filter((c) => c.kind === 'expense' || c.kind === 'both')
            .map((c) => `- ${c.name}${c.description ? `: ${c.description}` : ''}`)
            .join('\n');
        const tagList = tags
            .map((t) => `- ${t.name}${t.description ? `: ${t.description}` : ''}`)
            .join('\n');
        const prompt = `You are a financial planning AI. Based on the user's financial information, create a detailed monthly budget distribution across expense categories.

User Financial Information:
- Monthly Income: $${dto.monthlyIncome.toFixed(2)}
- Savings Goal: $${(dto.savingsGoal || 0).toFixed(2)}
- Debt Payments: $${(dto.debtPayments || 0).toFixed(2)}
${dto.regularExpenses?.length ? `- Regular Expenses:\n  ${dto.regularExpenses.join('\n  ')}` : ''}
${dto.additionalContext ? `- Additional Context: ${dto.additionalContext}` : ''}

Available for Variable Budgets: $${availableForBudgets.toFixed(2)}

Available LedgerEntry Categories:
${categoryList}

Available Tags for Organization:
${tagList}

Please create a comprehensive budget plan that:
1. Distributes the available budget ($${availableForBudgets.toFixed(2)}) across appropriate expense categories
2. Follows the 50/30/20 rule as a guideline (50% needs, 30% wants, 20% savings - but adjust based on user's situation)
3. Assigns 2-4 relevant tags to each category to help track spending
4. Ensures the total allocated budget equals or is slightly less than the available amount
5. Provides practical, realistic budget amounts

Return ONLY a valid JSON object in this exact format (no additional text):
{
  "budgets": [
    {
      "categoryName": "Category Name",
      "amount": number,
      "tags": ["tag1", "tag2"],
      "reasoning": "Brief explanation why this amount"
    }
  ],
  "summary": {
    "totalAllocated": number,
    "remaining": number,
    "distribution": {
      "needs": number,
      "wants": number,
      "savings": number
    }
  },
  "recommendations": [
    "Recommendation 1",
    "Recommendation 2"
  ]
}

Use only categories and tags from the provided lists. Ensure all category names and tag names match exactly.`;
        try {
            const completion = await this.openai.chat.completions.create({
                model: this.model,
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.6,
                max_tokens: 2000,
            });
            const responseText = completion.choices[0]?.message?.content?.trim();
            if (!responseText) {
                throw new Error('No response from AI');
            }
            const jsonMatch = responseText.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('Could not parse budget data');
            }
            let budgetPlan;
            try {
                budgetPlan = JSON.parse(jsonMatch[0]);
            }
            catch (parseError) {
                throw new Error('Could not parse budget data: invalid JSON');
            }
            const budgets = budgetPlan.budgets;
            const validatedBudgets = [];
            for (const budget of budgets) {
                const category = categories.find((c) => c.name.toLowerCase() === budget.categoryName.toLowerCase());
                if (!category)
                    continue;
                const tagIds = budget.tags
                    .map((tagName) => {
                    const tag = tags.find((t) => t.name.toLowerCase() === tagName.toLowerCase());
                    return tag?.id;
                })
                    .filter((id) => id !== undefined);
                validatedBudgets.push({
                    categoryId: category.id,
                    categoryName: category.name,
                    amount: Number(budget.amount),
                    suggestedTags: budget.tags,
                    tagIds: tagIds,
                    reasoning: budget.reasoning,
                });
            }
            return {
                success: true,
                income: dto.monthlyIncome,
                fixedExpenses: {
                    savings: dto.savingsGoal || 0,
                    debt: dto.debtPayments || 0,
                    regular: regularExpensesTotal,
                    total: fixedExpenses + regularExpensesTotal,
                },
                availableForBudgets,
                budgets: validatedBudgets,
                summary: budgetPlan.summary,
                recommendations: budgetPlan.recommendations,
                generatedAt: new Date().toISOString(),
            };
        }
        catch (error) {
            throw new common_1.BadRequestException('Failed to generate budget: ' + error.message);
        }
    }
    async analyzeCategories(userId) {
        this.checkOpenAIAvailability();
        const categories = await this.categoryRepository.find({
            where: { userId, isActive: true },
            order: { name: 'ASC' },
        });
        if (categories.length < 2) {
            return { merges: [], reparents: [], iconFixes: [] };
        }
        const categoryList = categories
            .map((c) => `- id: ${c.id}, name: "${this.sanitizeForPrompt(c.name)}", kind: ${c.kind}, parentId: ${c.parentId || 'none'}, icon: ${c.icon || 'none'}, usageCount: ${c.usageCount}`)
            .join('\n');
        const prompt = `You are reviewing a personal finance app user's expense/income categories for cleanup. Look for three kinds of issues:

1. Duplicate or near-duplicate categories that should be merged (e.g. "Grocery" and "Groceries").
2. Categories whose parent assignment looks wrong given their name and siblings (e.g. "Coffee" sitting at the top level when a "Food & Dining" parent already exists among these categories).
3. Categories with a missing or clearly mismatched icon. An icon suggestion must be one of these exact lucide-react icon names: ${ai_dto_1.CATEGORY_ICON_VOCABULARY.join(', ')}

Categories:
${categoryList}

Return ONLY a valid JSON object in this exact format (no additional text):
{
  "merges": [ { "primaryId": "uuid", "secondaryIds": ["uuid"], "reason": "string", "confidence": 0.0-1.0 } ],
  "reparents": [ { "categoryId": "uuid", "suggestedParentId": "uuid or null", "reason": "string", "confidence": 0.0-1.0 } ],
  "iconFixes": [ { "categoryId": "uuid", "suggestedIcon": "IconName", "reason": "string", "confidence": 0.0-1.0 } ]
}

Only reference category ids from the list above — never invent one. Omit an array entirely (return []) if there is nothing to suggest for it. Be conservative: only suggest a merge/reparent/icon fix you're confident about.`;
        try {
            const completion = await this.openai.chat.completions.create({
                model: this.model,
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.3,
                max_tokens: 2000,
            });
            const responseText = completion.choices[0]?.message?.content?.trim();
            const jsonMatch = responseText?.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('No response from AI');
            }
            const parsed = JSON.parse(jsonMatch[0]);
            const byId = new Map(categories.map((c) => [c.id, c]));
            const isValidId = (id) => typeof id === 'string' && byId.has(id);
            const isValidConfidence = (n) => typeof n === 'number' && n >= 0 && n <= 1;
            const merges = (parsed.merges || []).filter((m) => m &&
                isValidId(m.primaryId) &&
                Array.isArray(m.secondaryIds) &&
                m.secondaryIds.length > 0 &&
                m.secondaryIds.every((id) => isValidId(id) && id !== m.primaryId) &&
                typeof m.reason === 'string' &&
                isValidConfidence(m.confidence));
            const reparents = (parsed.reparents || []).filter((r) => r &&
                isValidId(r.categoryId) &&
                (r.suggestedParentId === null || isValidId(r.suggestedParentId)) &&
                r.suggestedParentId !== r.categoryId &&
                byId.get(r.categoryId)?.parentId !== r.suggestedParentId &&
                typeof r.reason === 'string' &&
                isValidConfidence(r.confidence));
            const iconFixes = (parsed.iconFixes || []).filter((f) => f &&
                isValidId(f.categoryId) &&
                typeof f.suggestedIcon === 'string' &&
                ai_dto_1.CATEGORY_ICON_VOCABULARY.includes(f.suggestedIcon) &&
                f.suggestedIcon !== byId.get(f.categoryId)?.icon &&
                typeof f.reason === 'string' &&
                isValidConfidence(f.confidence));
            return { merges, reparents, iconFixes };
        }
        catch (error) {
            this.logger.error('Failed to analyze categories', { error: error.message, userId });
            throw new common_1.BadRequestException('Failed to analyze categories. Please try again.');
        }
    }
    async runBulkEditPrompt(userId, prompt) {
        this.checkOpenAIAvailability();
        try {
            const completion = await this.openai.chat.completions.create({
                model: this.model,
                messages: [
                    {
                        role: 'system',
                        content: 'You edit a personal finance transaction list. Reply with ONLY the JSON object the user asks for, no prose, no code fence.',
                    },
                    { role: 'user', content: prompt },
                ],
                temperature: 0.2,
                response_format: { type: 'json_object' },
            });
            return { reply: completion.choices[0]?.message?.content?.trim() ?? '' };
        }
        catch (error) {
            this.logger.error('AI bulk edit failed', { error: error.message, userId });
            if (error?.status === 429) {
                throw new common_1.BadRequestException('The AI provider is rate-limited or out of quota. Wait a minute and try again, or check the API key/plan.');
            }
            throw new common_1.BadRequestException('The AI could not process these transactions. Please try again.');
        }
    }
    async readDocument(userId, prompt, doc) {
        this.checkOpenAIAvailability();
        try {
            const completion = await this.openai.chat.completions.create({
                model: this.model,
                messages: [
                    {
                        role: 'user',
                        content: 'text' in doc
                            ? `${prompt}\n\nThe document's text:\n${doc.text}`
                            : [
                                { type: 'text', text: prompt },
                                { type: 'image_url', image_url: { url: doc.imageDataUrl } },
                            ],
                    },
                ],
                temperature: 0.1,
                response_format: { type: 'json_object' },
            });
            return completion.choices[0]?.message?.content?.trim() ?? '';
        }
        catch (error) {
            this.logger.error('AI document read failed', { error: error.message, userId });
            throw new common_1.BadRequestException('The AI could not read this document. Please try again.');
        }
    }
    checkOpenAIAvailability() {
        if (!this.openai) {
            throw new common_1.BadRequestException('AI features are not available. Configure OPENAI_API_KEY or GEMINI_API_KEY.');
        }
    }
    calculateStringSimilarity(str1, str2) {
        const longer = str1.length > str2.length ? str1 : str2;
        const shorter = str1.length > str2.length ? str2 : str1;
        if (longer.length === 0) {
            return 1.0;
        }
        const editDistance = this.levenshteinDistance(longer, shorter);
        return (longer.length - editDistance) / longer.length;
    }
    levenshteinDistance(s1, s2) {
        const costs = [];
        for (let i = 0; i <= s1.length; i++) {
            let lastValue = i;
            for (let j = 0; j <= s2.length; j++) {
                if (i == 0)
                    costs[j] = j;
                else {
                    if (j > 0) {
                        let newValue = costs[j - 1];
                        if (s1.charAt(i - 1) != s2.charAt(j - 1))
                            newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
                        costs[j - 1] = lastValue;
                        lastValue = newValue;
                    }
                }
            }
            if (i > 0)
                costs[s2.length] = lastValue;
        }
        return costs[s2.length];
    }
};
exports.AiService = AiService;
exports.AiService = AiService = AiService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Category)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Budget)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.Tag)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        config_1.ConfigService])
], AiService);
