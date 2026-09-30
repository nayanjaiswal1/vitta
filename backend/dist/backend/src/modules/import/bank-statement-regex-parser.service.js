"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var BankStatementRegexParserService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.BankStatementRegexParserService = void 0;
const common_1 = require("@nestjs/common");
const statement_date_utils_1 = require("./statement-date-utils");
const statement_subtype_utils_1 = require("./statement-subtype-utils");
const HEADER_KEYWORDS = {
    date: ['date', 'trans date', 'posting date', 'value date', 'txn date'],
    description: ['description', 'particulars', 'details', 'narration'],
    debit: ['debit', 'dr', 'withdrawal'],
    credit: ['credit', 'cr', 'deposit'],
    balance: ['balance', 'closing balance'],
    amount: ['amount'],
};
const DATE_LIKE_CELL = /^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}$|^\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}$|^\d{1,2}[\-\/]\w{3}[\-\/]\d{2,4}$/;
const NOISE_ROW_PATTERNS = [
    /page\s+\d+\s+of\s+\d+/i,
    /brought\s+forward/i,
    /carried\s+forward/i,
    /^statement\s+of\s+account/i,
    /^registered\s+office/i,
    /computer\s+generated/i,
    /^ifsc\s*:/i,
    /^branch\s*:/i,
    /^opening\s+balance/i,
    /^closing\s+balance/i,
];
let BankStatementRegexParserService = BankStatementRegexParserService_1 = class BankStatementRegexParserService {
    constructor() {
        this.logger = new common_1.Logger(BankStatementRegexParserService_1.name);
    }
    async parseStatement(pdfText, tables) {
        const notes = [];
        const accountNumber = this.extractAccountNumber(pdfText);
        const bankName = this.detectBankName(pdfText);
        const statementPeriod = this.extractStatementPeriod(pdfText);
        const balances = this.extractBalances(pdfText);
        const seedYear = statementPeriod
            ? parseInt(statementPeriod.from.slice(0, 4), 10)
            : new Date().getFullYear();
        const transactions = this.extractTransactions(pdfText, tables, seedYear);
        if (transactions.length === 0) {
            notes.push('No transactions found using regex patterns');
        }
        const confidence = this.calculateConfidence(transactions, accountNumber, bankName, statementPeriod, balances);
        this.logger.log(`Regex parser extracted ${transactions.length} transactions with ${confidence}% confidence`);
        return {
            transactions,
            openingBalance: balances.opening,
            closingBalance: balances.closing,
            accountNumber,
            bankName,
            statementPeriod,
            confidence,
            method: 'regex',
            parserNotes: notes.length > 0 ? notes : undefined,
        };
    }
    extractTransactions(text, tables, seedYear) {
        if (tables && tables.length > 0) {
            const tableTransactions = this.extractFromTables(tables, seedYear);
            if (tableTransactions.length > 0) {
                return this.sortByDate(this.removeDuplicates(tableTransactions));
            }
        }
        return this.sortByDate(this.removeDuplicates(this.extractTransactionsFromText(text)));
    }
    extractTransactionsFromText(text) {
        const transactions = [];
        const pattern1 = /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s+(.+?)\s+([\+\-]?\$?[\d,]+\.\d{2})(?:\s+([\d,]+\.\d{2}))?/g;
        let match;
        while ((match = pattern1.exec(text)) !== null) {
            const [, date, description, amount, balance] = match;
            const parsedAmount = this.parseAmount(amount);
            const type = parsedAmount >= 0 ? 'credit' : 'debit';
            transactions.push({
                date: this.normalizeDate(date),
                description: description.trim(),
                amount: Math.abs(parsedAmount),
                type,
                balance: balance ? this.parseAmount(balance) : undefined,
            });
        }
        const rewardPattern = /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s+(REWARD|CASHBACK|REFUND|BONUS|REWARDS?|CASH\s*BACK)/gi;
        while ((match = rewardPattern.exec(text)) !== null) {
            const date = match[1];
            const keyword = match[2];
            const afterKeyword = text.slice(match.index + match[0].length, match.index + match[0].length + 50);
            const amountMatch = afterKeyword.match(/([\d,]+\.\d{2})/);
            if (amountMatch) {
                transactions.push({
                    date: this.normalizeDate(date),
                    description: keyword.trim(),
                    amount: this.parseAmount(amountMatch[1]),
                    type: 'credit',
                });
            }
        }
        const balancePattern = /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s+(.+?)\s+([\d,]+\.\d{2})\s+(?:AVL|AVAILABLE)?\s*BALANCE\s+([\d,]+\.\d{2})/gi;
        while ((match = balancePattern.exec(text)) !== null) {
            const [, date, description, amount, balance] = match;
            const descLower = description.toLowerCase();
            if (!descLower.includes('avl') &&
                !descLower.includes('available') &&
                !descLower.includes('balance')) {
                const parsedAmount = this.parseAmount(amount);
                const type = parsedAmount >= 0 ? 'credit' : 'debit';
                const exists = transactions.some((t) => t.date === this.normalizeDate(date) &&
                    t.description.toLowerCase().includes(description.trim().toLowerCase().slice(0, 10)));
                if (!exists) {
                    transactions.push({
                        date: this.normalizeDate(date),
                        description: description.trim(),
                        amount: Math.abs(parsedAmount),
                        type,
                        balance: this.parseAmount(balance),
                    });
                }
            }
        }
        const pattern1_5 = /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s+(.+?)\s+([\d,]+\.\d{2}|-)\s+([\d,]+\.\d{2}|-)\s+([\d,]+\.\d{2})/g;
        while ((match = pattern1_5.exec(text)) !== null) {
            const [, date, description, debit, credit, balance] = match;
            if (debit !== '-') {
                transactions.push({
                    date: this.normalizeDate(date),
                    description: description.trim(),
                    amount: this.parseAmount(debit),
                    type: 'debit',
                    balance: this.parseAmount(balance),
                });
            }
            if (credit !== '-') {
                transactions.push({
                    date: this.normalizeDate(date),
                    description: description.trim(),
                    amount: this.parseAmount(credit),
                    type: 'credit',
                    balance: this.parseAmount(balance),
                });
            }
        }
        const pattern2 = /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s*\n\s*(.+?)\s*\n\s*(?:Debit|Dr)?[:\s]*([\d,]+\.\d{2})?\s*(?:Credit|Cr)?[:\s]*([\d,]+\.\d{2})?/gi;
        while ((match = pattern2.exec(text)) !== null) {
            const [, date, description, debit, credit] = match;
            if (debit && parseFloat(debit.replace(/,/g, '')) > 0) {
                transactions.push({
                    date: this.normalizeDate(date),
                    description: description.trim(),
                    amount: this.parseAmount(debit),
                    type: 'debit',
                });
            }
            if (credit && parseFloat(credit.replace(/,/g, '')) > 0) {
                transactions.push({
                    date: this.normalizeDate(date),
                    description: description.trim(),
                    amount: this.parseAmount(credit),
                    type: 'credit',
                });
            }
        }
        const pattern3 = /(\d{1,2}[\-\/]\w{3}[\-\/]\d{2,4})\s+(.+?)\s+([\+\-]\$?[\d,]+\.\d{2})/g;
        while ((match = pattern3.exec(text)) !== null) {
            const [, date, description, amount] = match;
            const parsedAmount = this.parseAmount(amount);
            const type = parsedAmount >= 0 ? 'credit' : 'debit';
            transactions.push({
                date: this.normalizeDate(date),
                description: description.trim(),
                amount: Math.abs(parsedAmount),
                type,
            });
        }
        return transactions;
    }
    extractFromTables(tables, seedYear) {
        const transactions = [];
        for (const table of tables) {
            if (!table.data || table.data.length < 1)
                continue;
            const roleMap = this.detectColumnRoles(table.data);
            if (!roleMap)
                continue;
            const headerRowIndex = roleMap.fromHeader ? roleMap.headerRowIndex : -1;
            const rawRows = [];
            let pendingDescription = null;
            for (let i = 0; i < table.data.length; i++) {
                if (i === headerRowIndex)
                    continue;
                const cells = table.data[i].cells;
                if (this.isNoiseRow(cells))
                    continue;
                const get = (role) => {
                    const idx = roleMap.roles[role];
                    return idx === undefined ? undefined : cells[idx]?.trim();
                };
                const date = get('date');
                const description = get('description') || '';
                const debit = get('debit');
                const credit = get('credit');
                const amount = get('amount');
                const balance = get('balance');
                const hasAmount = !!(this.hasValue(debit) ||
                    this.hasValue(credit) ||
                    this.hasValue(amount));
                if (!date && !hasAmount && description) {
                    pendingDescription = pendingDescription
                        ? `${pendingDescription} ${description}`
                        : description;
                    continue;
                }
                if (!date || !hasAmount) {
                    if (description) {
                        pendingDescription = pendingDescription
                            ? `${pendingDescription} ${description}`
                            : description;
                    }
                    continue;
                }
                const finalDescription = pendingDescription
                    ? `${pendingDescription} ${description}`.trim()
                    : description;
                pendingDescription = null;
                rawRows.push({ date, description: finalDescription, debit, credit, amount, balance });
            }
            transactions.push(...this.resolveDatesAndBuild(rawRows, seedYear));
        }
        return transactions;
    }
    isNoiseRow(cells) {
        const joined = cells.join(' ');
        return NOISE_ROW_PATTERNS.some((pattern) => pattern.test(joined));
    }
    hasValue(cell) {
        return !!cell && cell !== '-' && cell !== '.' && /\d/.test(cell);
    }
    detectColumnRoles(rows) {
        const searchLimit = Math.min(5, rows.length);
        for (let i = 0; i < searchLimit; i++) {
            const headerCells = rows[i].cells;
            const roles = {};
            headerCells.forEach((cell, colIndex) => {
                const normalized = cell.toLowerCase().trim();
                for (const role of Object.keys(HEADER_KEYWORDS)) {
                    if (roles[role] !== undefined)
                        continue;
                    if (HEADER_KEYWORDS[role].some((keyword) => normalized.includes(keyword))) {
                        roles[role] = colIndex;
                    }
                }
            });
            if (Object.keys(roles).length >= 3 &&
                roles.date !== undefined &&
                this.hasPlausibleDateColumn(rows, roles.date, i + 1)) {
                return { roles, fromHeader: true, headerRowIndex: i };
            }
        }
        const maxColumns = Math.max(...rows.map((row) => row.cells.length));
        if (maxColumns >= 3 && maxColumns <= 6) {
            const layouts = {
                3: ['date', 'description', 'amount'],
                4: ['date', 'description', 'amount', 'balance'],
                5: ['date', 'description', 'debit', 'credit', 'balance'],
                6: ['date', 'description', 'debit', 'credit', 'balance', 'balance'],
            };
            const layout = layouts[maxColumns];
            if (layout && this.hasPlausibleDateColumn(rows, 0, 0)) {
                const roles = {};
                layout.forEach((role, index) => {
                    if (roles[role] === undefined)
                        roles[role] = index;
                });
                return { roles, fromHeader: false, headerRowIndex: -1 };
            }
        }
        return null;
    }
    hasPlausibleDateColumn(rows, columnIndex, fromRow) {
        let candidates = 0;
        let dateLike = 0;
        for (let i = fromRow; i < rows.length; i++) {
            const cell = rows[i].cells[columnIndex]?.trim();
            if (!cell)
                continue;
            candidates += 1;
            if (DATE_LIKE_CELL.test(cell) || (0, statement_date_utils_1.parseYearlessDate)(cell)) {
                dateLike += 1;
            }
        }
        return candidates > 0 && dateLike / candidates >= 0.34;
    }
    resolveDatesAndBuild(rows, seedYear) {
        const yearless = [];
        const yearlessIndexes = [];
        rows.forEach((row, index) => {
            const parsed = row.date ? (0, statement_date_utils_1.parseYearlessDate)(row.date) : null;
            if (parsed) {
                yearless.push(parsed);
                yearlessIndexes.push(index);
            }
        });
        const inferredYears = (0, statement_date_utils_1.inferYears)(yearless, seedYear);
        const resolvedDates = new Map();
        yearlessIndexes.forEach((rowIndex, i) => {
            const { day, month } = yearless[i];
            const year = inferredYears[i];
            resolvedDates.set(rowIndex, `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
        });
        const transactions = [];
        rows.forEach((row, index) => {
            const date = resolvedDates.get(index) ?? this.normalizeDate(row.date);
            const description = row.description.trim();
            const subTypeInfo = (0, statement_subtype_utils_1.detectTransactionSubType)(description);
            const balance = this.hasValue(row.balance) ? this.parseAmount(row.balance) : undefined;
            const pushTxn = (amountStr, type) => {
                const amount = Math.abs(this.parseAmount(amountStr));
                if (amount <= 0)
                    return;
                transactions.push({ date, description, amount, type, balance, ...subTypeInfo });
            };
            if (this.hasValue(row.amount)) {
                const signedAmount = this.parseAmount(row.amount);
                pushTxn(row.amount, signedAmount < 0 ? 'debit' : 'credit');
            }
            if (this.hasValue(row.debit))
                pushTxn(row.debit, 'debit');
            if (this.hasValue(row.credit))
                pushTxn(row.credit, 'credit');
        });
        return transactions;
    }
    extractAccountNumber(text) {
        const patterns = [
            /Account\s*Number[:\s]+([A-Z0-9\-]+)/i,
            /A\/C\s*No[:\s]+([A-Z0-9\-]+)/i,
            /Account[:\s]+([A-Z0-9\-]{8,})/i,
        ];
        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match) {
                const accountNum = match[1];
                return accountNum.length > 4 ? '****' + accountNum.slice(-4) : accountNum;
            }
        }
        return undefined;
    }
    detectBankName(text) {
        const bankPatterns = [
            /(?:HDFC Bank|HDFC|ICICI Bank|ICICI|State Bank of India|SBI|Axis Bank|Axis|Kotak Mahindra Bank|Kotak|IDFC First Bank|IDFC|Yes Bank|Bank of Baroda|BOB|Punjab National Bank|PNB|Canara Bank|Union Bank of India|Bank of India|BOI|Indian Bank|Central Bank of India|Indian Overseas Bank|IOB|UCO Bank|Bank of Maharashtra)/i,
            /(?:JPMorgan Chase|Chase Bank|Chase|Bank of America|BofA|Wells Fargo|Citibank|Citi|Capital One|US Bank|PNC Bank|PNC|TD Bank|Truist|Goldman Sachs|Morgan Stanley)/i,
            /(?:Barclays|HSBC|Lloyds Banking LedgerGroup|Lloyds Bank|Lloyds|NatWest|Royal Bank of Scotland|RBS|Santander UK|Santander|Standard Chartered|Nationwide Building Society)/i,
            /(?:Deutsche Bank|BNP Paribas|Credit Suisse|UBS|ING Bank|ING|Societe Generale|UniCredit|Commerzbank)/i,
            /(?:DBS Bank|DBS|OCBC Bank|OCBC|UOB|United Overseas Bank|Maybank|CIMB Bank|Standard Chartered)/i,
        ];
        for (const pattern of bankPatterns) {
            const match = text.match(pattern);
            if (match) {
                return match[0];
            }
        }
        return undefined;
    }
    extractStatementPeriod(text) {
        const periodPattern = /(?:Statement Period|Period)[:\s]+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s*(?:to|-)\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i;
        const match = text.match(periodPattern);
        if (match) {
            return {
                from: this.normalizeDate(match[1]),
                to: this.normalizeDate(match[2]),
            };
        }
        return undefined;
    }
    extractBalances(text) {
        const openingPattern = /(?:Opening Balance|Previous Balance)[:\s]+([\d,]+\.\d{2})/i;
        const closingPattern = /(?:Closing Balance|Current Balance|Total Balance)[:\s]+([\d,]+\.\d{2})/i;
        const openingMatch = text.match(openingPattern);
        const closingMatch = text.match(closingPattern);
        return {
            opening: openingMatch ? this.parseAmount(openingMatch[1]) : undefined,
            closing: closingMatch ? this.parseAmount(closingMatch[1]) : undefined,
        };
    }
    parseAmount(amountStr) {
        const cleaned = amountStr.replace(/[$,£€₹]/g, '').trim();
        return parseFloat(cleaned) || 0;
    }
    normalizeDate(dateStr) {
        if (!dateStr)
            return dateStr;
        const trimmedDate = dateStr.trim();
        const formats = [
            { regex: /(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/, order: 'YMD' },
            { regex: /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/, order: 'DMY' },
            { regex: /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2})/, order: 'DMY' },
            { regex: /(\d{1,2})[\-\/](\w{3})[\-\/](\d{2,4})/, order: 'DMY_TEXT' },
            { regex: /(\w{3})[\s,]+(\d{1,2})[\s,]+(\d{4})/, order: 'MDY_TEXT' },
            { regex: /(\d{1,2})[\s]+(\w{3})[\s]+(\d{4})/, order: 'DMY_TEXT2' },
            { regex: /(\d{1,2})[\s]+(\w+)\s+(\d{4})/i, order: 'DMY_FULL_MONTH' },
            { regex: /(\w+)\s+(\d{1,2}),?\s+(\d{4})/i, order: 'MDY_FULL_MONTH' },
        ];
        const monthMap = {
            jan: '01',
            january: '01',
            feb: '02',
            february: '02',
            mar: '03',
            march: '03',
            apr: '04',
            april: '04',
            may: '05',
            jun: '06',
            june: '06',
            jul: '07',
            july: '07',
            aug: '08',
            august: '08',
            sep: '09',
            sept: '09',
            september: '09',
            oct: '10',
            october: '10',
            nov: '11',
            november: '11',
            dec: '12',
            december: '12',
        };
        for (const format of formats) {
            const match = trimmedDate.match(format.regex);
            if (match) {
                const [, part1, part2, part3] = match;
                if (format.order === 'DMY_TEXT' ||
                    format.order === 'MDY_TEXT' ||
                    format.order === 'DMY_TEXT2' ||
                    format.order === 'DMY_FULL_MONTH' ||
                    format.order === 'MDY_FULL_MONTH') {
                    let month;
                    let day;
                    let year;
                    if (format.order === 'MDY_TEXT' || format.order === 'MDY_FULL_MONTH') {
                        month = monthMap[part1.toLowerCase()] || monthMap[part1.toLowerCase().slice(0, 3)];
                        day = part2.padStart(2, '0');
                        year = part3.length === 2 ? `20${part3}` : part3;
                    }
                    else if (format.order === 'DMY_TEXT2' || format.order === 'DMY_FULL_MONTH') {
                        day = part1.padStart(2, '0');
                        month = monthMap[part2.toLowerCase()] || monthMap[part2.toLowerCase().slice(0, 3)];
                        year = part3.length === 2 ? `20${part3}` : part3;
                    }
                    else {
                        month = monthMap[part2.toLowerCase()] || monthMap[part2.toLowerCase().slice(0, 3)];
                        day = part1.padStart(2, '0');
                        year = part3.length === 2 ? `20${part3}` : part3;
                    }
                    if (month && day && year) {
                        return `${year}-${month}-${day}`;
                    }
                }
                if (format.order === 'YMD') {
                    return `${part1}-${part2.padStart(2, '0')}-${part3.padStart(2, '0')}`;
                }
                if (format.order === 'DMY') {
                    const num1 = parseInt(part1);
                    const num2 = parseInt(part2);
                    let day;
                    let month;
                    if (num1 > 12) {
                        day = part1.padStart(2, '0');
                        month = part2.padStart(2, '0');
                    }
                    else if (num2 > 12) {
                        day = part2.padStart(2, '0');
                        month = part1.padStart(2, '0');
                    }
                    else {
                        day = part1.padStart(2, '0');
                        month = part2.padStart(2, '0');
                    }
                    const year = part3.length === 2 ? `20${part3}` : part3;
                    return `${year}-${month}-${day}`;
                }
            }
        }
        try {
            const parsed = new Date(dateStr);
            if (!isNaN(parsed.getTime())) {
                const year = parsed.getFullYear();
                const month = String(parsed.getMonth() + 1).padStart(2, '0');
                const day = String(parsed.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            }
        }
        catch (e) {
        }
        return dateStr;
    }
    removeDuplicates(transactions) {
        const seen = new Set();
        return transactions.filter((txn) => {
            const key = `${txn.date}-${txn.description}-${txn.amount}-${txn.type}`;
            if (seen.has(key)) {
                return false;
            }
            seen.add(key);
            return true;
        });
    }
    sortByDate(transactions) {
        return transactions.sort((a, b) => {
            return new Date(a.date).getTime() - new Date(b.date).getTime();
        });
    }
    calculateConfidence(transactions, accountNumber, bankName, statementPeriod, balances) {
        let confidence = 0;
        if (transactions.length > 0) {
            confidence += 30;
            if (transactions.length > 5)
                confidence += 15;
            if (transactions.length > 20)
                confidence += 15;
        }
        if (accountNumber)
            confidence += 10;
        if (bankName)
            confidence += 10;
        if (statementPeriod)
            confidence += 10;
        if (balances?.opening)
            confidence += 5;
        if (balances?.closing)
            confidence += 5;
        return Math.min(100, confidence);
    }
};
exports.BankStatementRegexParserService = BankStatementRegexParserService;
exports.BankStatementRegexParserService = BankStatementRegexParserService = BankStatementRegexParserService_1 = __decorate([
    (0, common_1.Injectable)()
], BankStatementRegexParserService);
//# sourceMappingURL=bank-statement-regex-parser.service.js.map