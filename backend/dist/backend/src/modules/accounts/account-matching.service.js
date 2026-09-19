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
var AccountMatchingService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccountMatchingService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const account_entity_1 = require("../../database/entities/account.entity");
let AccountMatchingService = AccountMatchingService_1 = class AccountMatchingService {
    constructor(accountRepository) {
        this.accountRepository = accountRepository;
        this.logger = new common_1.Logger(AccountMatchingService_1.name);
    }
    async matchAccountFromStatement(userId, uploadedAccountId, statementData) {
        const warnings = [];
        const uploadedAccount = await this.accountRepository.findOne({
            where: { id: uploadedAccountId, userId },
        });
        if (!uploadedAccount) {
            return {
                isCorrectAccount: false,
                confidence: 0,
                warnings: [
                    {
                        severity: 'error',
                        message: 'Account not found',
                    },
                ],
            };
        }
        const matchedAccount = await this.findBestMatchingAccount(userId, statementData);
        if (matchedAccount && matchedAccount.account.id !== uploadedAccountId) {
            warnings.push({
                severity: 'warning',
                message: `This statement appears to belong to account "${matchedAccount.account.name}" (${matchedAccount.confidence}% match), but you're uploading to "${uploadedAccount.name}".`,
                suggestedAccountId: matchedAccount.account.id,
                details: {
                    matchReason: matchedAccount.matchReason,
                    matchedAccountNumber: matchedAccount.account.accountNumberLast4,
                    statementAccountNumber: statementData.accountNumberLast4,
                },
            });
            return {
                isCorrectAccount: false,
                confidence: matchedAccount.confidence,
                warnings,
                suggestedAccount: matchedAccount.account,
            };
        }
        const verificationScore = this.verifyAccountMatch(uploadedAccount, statementData);
        if (verificationScore < 70) {
            warnings.push({
                severity: 'warning',
                message: `Account details don't match statement data (${verificationScore}% confidence). Please verify you're uploading to the correct account.`,
                details: {
                    uploadedAccountNumber: uploadedAccount.accountNumberLast4,
                    statementAccountNumber: statementData.accountNumberLast4,
                    uploadedBankName: uploadedAccount.bankName,
                    statementBankName: statementData.bankName,
                },
            });
        }
        return {
            isCorrectAccount: verificationScore >= 70,
            confidence: verificationScore,
            warnings,
        };
    }
    async findBestMatchingAccount(userId, data) {
        const userAccounts = await this.accountRepository.find({ where: { userId, isActive: true } });
        if (userAccounts.length === 0) {
            return null;
        }
        const matches = [];
        for (const account of userAccounts) {
            const matchScore = this.calculateMatchScore(account, data);
            if (matchScore.score > 0) {
                matches.push({
                    account,
                    confidence: matchScore.score,
                    matchReason: matchScore.reason,
                    warnings: matchScore.warnings,
                });
            }
        }
        matches.sort((a, b) => b.confidence - a.confidence);
        if (matches.length > 0 && matches[0].confidence >= 50) {
            this.logger.log(`Matched account ${matches[0].account.name} with ${matches[0].confidence}% confidence: ${matches[0].matchReason}`);
            return matches[0];
        }
        return null;
    }
    verifyAccountMatch(account, statementData) {
        const matchScore = this.calculateMatchScore(account, statementData);
        return matchScore.score;
    }
    calculateMatchScore(account, data) {
        let score = 0;
        const reasons = [];
        const warnings = [];
        if (data.accountNumberLast4 && account.accountNumberLast4) {
            const accountNumberMatch = this.compareAccountNumbers(account.accountNumberLast4, data.accountNumberLast4);
            if (accountNumberMatch === 'exact') {
                score += 40;
                reasons.push('Exact account number match');
            }
            else if (accountNumberMatch === 'partial') {
                score += 25;
                reasons.push('Partial account number match (last 4 digits)');
            }
            if (account.alternateAccountNumbers) {
                for (const altNumber of account.alternateAccountNumbers) {
                    const altMatch = this.compareAccountNumbers(altNumber, data.accountNumberLast4);
                    if (altMatch === 'exact') {
                        score += 35;
                        reasons.push('Matched alternate account number');
                        break;
                    }
                }
            }
        }
        if (data.bankName && account.bankName) {
            const bankNameMatch = this.compareBankNames(account.bankName, data.bankName);
            if (bankNameMatch >= 0.9) {
                score += 30;
                reasons.push('Exact bank name match');
            }
            else if (bankNameMatch >= 0.7) {
                score += 20;
                reasons.push('Partial bank name match');
            }
            else if (bankNameMatch >= 0.5) {
                score += 10;
                reasons.push('Fuzzy bank name match');
            }
            if (account.alternateBankNames) {
                for (const altBank of account.alternateBankNames) {
                    const altMatch = this.compareBankNames(altBank, data.bankName);
                    if (altMatch >= 0.8) {
                        score += 25;
                        reasons.push(`Matched alternate bank name: ${altBank}`);
                        break;
                    }
                }
            }
        }
        if (data.ifscCode && account.ifscCode) {
            if (data.ifscCode === account.ifscCode) {
                score += 20;
                reasons.push('IFSC code match');
            }
        }
        if (data.accountHolderName && account.accountHolderName) {
            const nameMatch = this.compareNames(account.accountHolderName, data.accountHolderName);
            if (nameMatch >= 0.8) {
                score += 10;
                reasons.push('Account holder name match');
            }
            else if (nameMatch >= 0.6) {
                score += 5;
                reasons.push('Partial account holder name match');
            }
        }
        if (data.keywords && account.matchingKeywords) {
            const keywordMatches = data.keywords.filter((kw) => account.matchingKeywords?.some((accKw) => accKw.toLowerCase() === kw.toLowerCase()));
            if (keywordMatches.length > 0) {
                const keywordScore = Math.min(10, keywordMatches.length * 3);
                score += keywordScore;
                reasons.push(`Matched ${keywordMatches.length} keywords`);
            }
        }
        if (data.branchName && account.statementMetadata?.branchName) {
            const branchMatch = this.compareStrings(account.statementMetadata.branchName, data.branchName);
            if (branchMatch >= 0.8) {
                score += 5;
                reasons.push('Branch name match');
            }
        }
        if (score < 50 && score > 0) {
            warnings.push('Low confidence match - please verify account details');
        }
        return {
            score: Math.min(100, score),
            reason: reasons.join(', ') || 'No matching criteria',
            warnings: warnings.length > 0 ? warnings : undefined,
        };
    }
    compareAccountNumbers(accountNum1, accountNum2) {
        const clean1 = accountNum1.replace(/[\s\*\-]/g, '');
        const clean2 = accountNum2.replace(/[\s\*\-]/g, '');
        if (clean1 === clean2) {
            return 'exact';
        }
        const last4_1 = clean1.slice(-4);
        const last4_2 = clean2.slice(-4);
        if (last4_1 === last4_2 && last4_1.length === 4) {
            return 'partial';
        }
        return 'none';
    }
    compareBankNames(name1, name2) {
        const clean1 = name1.toLowerCase().replace(/[^a-z0-9]/g, '');
        const clean2 = name2.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (clean1 === clean2)
            return 1.0;
        if (clean1.includes(clean2) || clean2.includes(clean1)) {
            return 0.8;
        }
        return this.stringSimilarity(clean1, clean2);
    }
    compareNames(name1, name2) {
        const clean1 = name1
            .toLowerCase()
            .replace(/[^a-z\s]/g, '')
            .trim();
        const clean2 = name2
            .toLowerCase()
            .replace(/[^a-z\s]/g, '')
            .trim();
        if (clean1 === clean2)
            return 1.0;
        const parts1 = clean1.split(/\s+/);
        const parts2 = clean2.split(/\s+/);
        const shortParts = parts1.length < parts2.length ? parts1 : parts2;
        const longParts = parts1.length >= parts2.length ? parts1 : parts2;
        const matches = shortParts.filter((part) => longParts.includes(part));
        return matches.length / shortParts.length;
    }
    compareStrings(str1, str2) {
        const clean1 = str1.toLowerCase().trim();
        const clean2 = str2.toLowerCase().trim();
        if (clean1 === clean2)
            return 1.0;
        return this.stringSimilarity(clean1, clean2);
    }
    stringSimilarity(str1, str2) {
        const longer = str1.length > str2.length ? str1 : str2;
        const shorter = str1.length > str2.length ? str2 : str1;
        if (longer.length === 0)
            return 1.0;
        const editDistance = this.levenshteinDistance(longer, shorter);
        return (longer.length - editDistance) / longer.length;
    }
    levenshteinDistance(str1, str2) {
        const matrix = [];
        for (let i = 0; i <= str2.length; i++) {
            matrix[i] = [i];
        }
        for (let j = 0; j <= str1.length; j++) {
            matrix[0][j] = j;
        }
        for (let i = 1; i <= str2.length; i++) {
            for (let j = 1; j <= str1.length; j++) {
                if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                }
                else {
                    matrix[i][j] = Math.min(matrix[i - 1][j - 1] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j] + 1);
                }
            }
        }
        return matrix[str2.length][str1.length];
    }
    async updateAccountMetadata(accountId, statementData) {
        const account = await this.accountRepository.findOne({
            where: { id: accountId },
        });
        if (!account)
            return;
        let updated = false;
        if (statementData.accountNumberLast4 &&
            statementData.accountNumberLast4 !== account.accountNumberLast4) {
            const alternates = account.alternateAccountNumbers || [];
            if (!alternates.includes(statementData.accountNumberLast4)) {
                alternates.push(statementData.accountNumberLast4);
                account.alternateAccountNumbers = alternates;
                updated = true;
            }
        }
        if (statementData.bankName && statementData.bankName !== account.bankName) {
            const alternateBanks = account.alternateBankNames || [];
            if (!alternateBanks.includes(statementData.bankName)) {
                alternateBanks.push(statementData.bankName);
                account.alternateBankNames = alternateBanks;
                updated = true;
            }
        }
        if (statementData.metadata) {
            account.statementMetadata = {
                ...account.statementMetadata,
                ...statementData.metadata,
                lastUploadedAt: new Date(),
                totalStatementsUploaded: (account.statementMetadata?.totalStatementsUploaded || 0) + 1,
            };
            updated = true;
        }
        if (updated) {
            await this.accountRepository.save(account);
            this.logger.log(`Updated metadata for account ${accountId}`);
        }
    }
};
exports.AccountMatchingService = AccountMatchingService;
exports.AccountMatchingService = AccountMatchingService = AccountMatchingService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(account_entity_1.Account)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], AccountMatchingService);
//# sourceMappingURL=account-matching.service.js.map