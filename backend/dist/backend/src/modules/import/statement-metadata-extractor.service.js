"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var StatementMetadataExtractorService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatementMetadataExtractorService = void 0;
const common_1 = require("@nestjs/common");
let StatementMetadataExtractorService = StatementMetadataExtractorService_1 = class StatementMetadataExtractorService {
    constructor() {
        this.logger = new common_1.Logger(StatementMetadataExtractorService_1.name);
    }
    extractMetadata(text, pdfMetadata) {
        const metadata = {};
        metadata.accountHolderName = this.extractAccountHolderName(text);
        const branchInfo = this.extractBranchInfo(text);
        metadata.branchName = branchInfo.branchName;
        metadata.branchCode = branchInfo.branchCode;
        metadata.ifscCode = this.extractIFSCCode(text);
        metadata.swiftCode = this.extractSWIFTCode(text);
        metadata.sortCode = this.extractSortCode(text);
        metadata.routingNumber = this.extractRoutingNumber(text);
        metadata.iban = this.extractIBAN(text);
        metadata.accountType = this.extractAccountType(text);
        metadata.customerIdNumber = this.extractCustomerID(text);
        metadata.currency = this.extractCurrency(text);
        metadata.statementNumber = this.extractStatementNumber(text);
        const balances = this.extractBalances(text);
        metadata.openingBalance = balances.opening;
        metadata.closingBalance = balances.closing;
        metadata.availableBalance = balances.available;
        metadata.minimumBalance = balances.minimum;
        metadata.interestEarned = this.extractInterestEarned(text);
        metadata.serviceCharges = this.extractServiceCharges(text);
        const contactInfo = this.extractContactInfo(text);
        metadata.bankPhoneNumber = contactInfo.phone;
        metadata.bankEmail = contactInfo.email;
        metadata.bankWebsite = contactInfo.website;
        metadata.panNumber = this.extractPANNumber(text);
        metadata.headerText = this.extractHeader(text);
        metadata.footerText = this.extractFooter(text);
        metadata.statementLanguage = this.detectLanguage(text);
        if (pdfMetadata) {
            metadata.statementPages = pdfMetadata.numPages;
            metadata.statementGeneratedDate = pdfMetadata.creationDate;
        }
        this.logger.log('Extracted metadata fields: ' + Object.keys(metadata).filter((k) => metadata[k]).length);
        return metadata;
    }
    extractAccountHolderName(text) {
        const patterns = [
            /(?:Account Holder|Customer Name|Name)[:\s]+([A-Z][A-Za-z\s\.]+)/i,
            /Dear\s+([A-Z][A-Za-z\s\.]+),/i,
            /Mr\.?\s+([A-Z][A-Za-z\s\.]+)|Mrs\.?\s+([A-Z][A-Za-z\s\.]+)|Ms\.?\s+([A-Z][A-Za-z\s\.]+)/i,
        ];
        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match) {
                const name = (match[1] || match[2] || match[3])?.trim();
                if (name && name.length > 3 && name.length < 50) {
                    return name;
                }
            }
        }
        return undefined;
    }
    extractBranchInfo(text) {
        const branchNamePattern = /(?:Branch|Branch Name)[:\s]+([A-Za-z\s]+(?:Branch)?)/i;
        const branchCodePattern = /(?:Branch Code|Branch ID)[:\s]+([A-Z0-9]{3,10})/i;
        const branchNameMatch = text.match(branchNamePattern);
        const branchCodeMatch = text.match(branchCodePattern);
        return {
            branchName: branchNameMatch ? branchNameMatch[1].trim() : undefined,
            branchCode: branchCodeMatch ? branchCodeMatch[1].trim() : undefined,
        };
    }
    extractIFSCCode(text) {
        const pattern = /\b([A-Z]{4}0[A-Z0-9]{6})\b/;
        const match = text.match(pattern);
        return match ? match[1] : undefined;
    }
    extractSWIFTCode(text) {
        const pattern = /(?:SWIFT|BIC)[:\s]+([A-Z]{6}[A-Z0-9]{2}(?:[A-Z0-9]{3})?)/i;
        const match = text.match(pattern);
        return match ? match[1] : undefined;
    }
    extractSortCode(text) {
        const pattern = /(?:Sort Code)[:\s]+(\d{2}-\d{2}-\d{2})/i;
        const match = text.match(pattern);
        return match ? match[1] : undefined;
    }
    extractRoutingNumber(text) {
        const pattern = /(?:Routing Number|ABA)[:\s]+(\d{9})/i;
        const match = text.match(pattern);
        return match ? match[1] : undefined;
    }
    extractIBAN(text) {
        const pattern = /\b([A-Z]{2}\d{2}[A-Z0-9]{1,30})\b/;
        const match = text.match(pattern);
        return match ? match[1] : undefined;
    }
    extractAccountType(text) {
        const patterns = [
            /(?:Account Type|Type of Account)[:\s]+(Savings|Current|Checking|Credit|Debit|Loan|Salary)/i,
            /(Savings Account|Current Account|Checking Account|Credit Card|Salary Account)/i,
        ];
        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match) {
                return match[1].trim();
            }
        }
        return undefined;
    }
    extractCustomerID(text) {
        const patterns = [
            /(?:Customer ID|Client ID|CIF)[:\s]+([A-Z0-9]{6,15})/i,
            /(?:Customer Number)[:\s]+(\d{6,15})/i,
        ];
        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match) {
                return match[1].trim();
            }
        }
        return undefined;
    }
    extractCurrency(text) {
        const currencySymbols = {
            '₹': 'INR',
            $: 'USD',
            '€': 'EUR',
            '£': 'GBP',
            '¥': 'JPY',
            Rs: 'INR',
            USD: 'USD',
            INR: 'INR',
            EUR: 'EUR',
            GBP: 'GBP',
        };
        for (const [symbol, code] of Object.entries(currencySymbols)) {
            if (text.includes(symbol)) {
                return code;
            }
        }
        return undefined;
    }
    extractStatementNumber(text) {
        const patterns = [
            /(?:Statement Number|Statement No|Stmt No)[:\s\.]+([A-Z0-9\-\/]+)/i,
            /(?:Statement ID)[:\s]+([A-Z0-9\-\/]+)/i,
        ];
        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match) {
                return match[1].trim();
            }
        }
        return undefined;
    }
    extractBalances(text) {
        const balances = {};
        const openingPatterns = [
            /(?:Opening Balance|Previous Balance)[:\s]+([\d,]+\.\d{2})/i,
            /(?:Balance B\/F)[:\s]+([\d,]+\.\d{2})/i,
        ];
        for (const pattern of openingPatterns) {
            const match = text.match(pattern);
            if (match) {
                balances.opening = parseFloat(match[1].replace(/,/g, ''));
                break;
            }
        }
        const closingPatterns = [
            /(?:Closing Balance|Current Balance)[:\s]+([\d,]+\.\d{2})/i,
            /(?:Balance C\/F)[:\s]+([\d,]+\.\d{2})/i,
        ];
        for (const pattern of closingPatterns) {
            const match = text.match(pattern);
            if (match) {
                balances.closing = parseFloat(match[1].replace(/,/g, ''));
                break;
            }
        }
        const availablePattern = /(?:Available Balance)[:\s]+([\d,]+\.\d{2})/i;
        const availableMatch = text.match(availablePattern);
        if (availableMatch) {
            balances.available = parseFloat(availableMatch[1].replace(/,/g, ''));
        }
        const minimumPattern = /(?:Minimum Balance)[:\s]+([\d,]+\.\d{2})/i;
        const minimumMatch = text.match(minimumPattern);
        if (minimumMatch) {
            balances.minimum = parseFloat(minimumMatch[1].replace(/,/g, ''));
        }
        return balances;
    }
    extractInterestEarned(text) {
        const patterns = [
            /(?:Interest Earned|Interest Credited)[:\s]+([\d,]+\.\d{2})/i,
            /(?:Int\. Cr)[:\s]+([\d,]+\.\d{2})/i,
        ];
        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match) {
                return parseFloat(match[1].replace(/,/g, ''));
            }
        }
        return undefined;
    }
    extractServiceCharges(text) {
        const patterns = [
            /(?:Service Charges|Bank Charges)[:\s]+([\d,]+\.\d{2})/i,
            /(?:Charges)[:\s]+([\d,]+\.\d{2})/i,
        ];
        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match) {
                return parseFloat(match[1].replace(/,/g, ''));
            }
        }
        return undefined;
    }
    extractContactInfo(text) {
        const contactInfo = {};
        const phonePattern = /(?:Phone|Tel|Contact)[:\s]+([\d\s\-\+\(\)]{10,20})/i;
        const phoneMatch = text.match(phonePattern);
        if (phoneMatch) {
            contactInfo.phone = phoneMatch[1].trim();
        }
        const emailPattern = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/;
        const emailMatch = text.match(emailPattern);
        if (emailMatch) {
            contactInfo.email = emailMatch[1];
        }
        const websitePattern = /(www\.[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/;
        const websiteMatch = text.match(websitePattern);
        if (websiteMatch) {
            contactInfo.website = websiteMatch[1];
        }
        return contactInfo;
    }
    extractPANNumber(text) {
        const pattern = /\b([A-Z]{5}\d{4}[A-Z])\b/;
        const match = text.match(pattern);
        return match ? match[1] : undefined;
    }
    extractHeader(text) {
        const lines = text.split('\n').slice(0, 10);
        return lines.join('\n').substring(0, 500);
    }
    extractFooter(text) {
        const lines = text.split('\n').slice(-10);
        return lines.join('\n').substring(0, 500);
    }
    detectLanguage(text) {
        const hindiPattern = /[अ-ह]/;
        const arabicPattern = /[\u0600-\u06FF]/;
        const chinesePattern = /[\u4E00-\u9FFF]/;
        if (hindiPattern.test(text))
            return 'Hindi';
        if (arabicPattern.test(text))
            return 'Arabic';
        if (chinesePattern.test(text))
            return 'Chinese';
        return 'English';
    }
};
exports.StatementMetadataExtractorService = StatementMetadataExtractorService;
exports.StatementMetadataExtractorService = StatementMetadataExtractorService = StatementMetadataExtractorService_1 = __decorate([
    (0, common_1.Injectable)()
], StatementMetadataExtractorService);
//# sourceMappingURL=statement-metadata-extractor.service.js.map