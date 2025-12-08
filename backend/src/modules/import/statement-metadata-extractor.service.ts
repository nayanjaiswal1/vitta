import { Injectable, Logger } from '@nestjs/common';

export interface ExtractedStatementMetadata {
  // Account holder information
  accountHolderName?: string;
  accountHolderAddress?: string;

  // Bank details
  branchName?: string;
  branchAddress?: string;
  branchCode?: string;
  ifscCode?: string;
  swiftCode?: string;
  sortCode?: string;
  routingNumber?: string;
  bsbNumber?: string;
  iban?: string;

  // Account details
  accountType?: string;
  accountStatus?: string;
  customerIdNumber?: string;
  cardNumber?: string;

  // Statement details
  statementNumber?: string;
  statementGeneratedDate?: Date;
  statementPeriodDays?: number;
  currency?: string;

  // Balance information
  openingBalance?: number;
  closingBalance?: number;
  availableBalance?: number;
  minimumBalance?: number;
  averageDailyBalance?: number;

  // Interest and charges
  interestEarned?: number;
  interestRate?: number;
  serviceCharges?: number;
  totalDebitAmount?: number;
  totalCreditAmount?: number;

  // Transaction summary
  totalDebits?: number;
  totalCredits?: number;
  totalTransactions?: number;
  largestDebit?: number;
  largestCredit?: number;

  // Contact information
  bankPhoneNumber?: string;
  bankEmail?: string;
  bankWebsite?: string;
  customerServiceNumber?: string;

  // Regulatory information
  nomineeDetails?: string;
  kycStatus?: string;
  panNumber?: string;
  taxId?: string;

  // Additional metadata
  statementLanguage?: string;
  statementPages?: number;
  containsCheckImages?: boolean;
  containsAnnotations?: boolean;

  // Extracted raw sections
  headerText?: string;
  footerText?: string;
  noticesAndAlerts?: string[];
  advertisementsFound?: boolean;

  // Index signature for compatibility with Record<string, unknown>
  [key: string]: unknown;
}

@Injectable()
export class StatementMetadataExtractorService {
  private readonly logger = new Logger(StatementMetadataExtractorService.name);

  /**
   * Extract comprehensive metadata from statement text
   */
  extractMetadata(text: string, pdfMetadata?: any): ExtractedStatementMetadata {
    const metadata: ExtractedStatementMetadata = {};

    // Extract account holder name
    metadata.accountHolderName = this.extractAccountHolderName(text);

    // Extract bank branch information
    const branchInfo = this.extractBranchInfo(text);
    metadata.branchName = branchInfo.branchName;
    metadata.branchCode = branchInfo.branchCode;

    // Extract bank codes
    metadata.ifscCode = this.extractIFSCCode(text);
    metadata.swiftCode = this.extractSWIFTCode(text);
    metadata.sortCode = this.extractSortCode(text);
    metadata.routingNumber = this.extractRoutingNumber(text);
    metadata.iban = this.extractIBAN(text);

    // Extract account type
    metadata.accountType = this.extractAccountType(text);

    // Extract customer ID
    metadata.customerIdNumber = this.extractCustomerID(text);

    // Extract currency
    metadata.currency = this.extractCurrency(text);

    // Extract statement number
    metadata.statementNumber = this.extractStatementNumber(text);

    // Extract balances with labels
    const balances = this.extractBalances(text);
    metadata.openingBalance = balances.opening;
    metadata.closingBalance = balances.closing;
    metadata.availableBalance = balances.available;
    metadata.minimumBalance = balances.minimum;

    // Extract interest and charges
    metadata.interestEarned = this.extractInterestEarned(text);
    metadata.serviceCharges = this.extractServiceCharges(text);

    // Extract contact information
    const contactInfo = this.extractContactInfo(text);
    metadata.bankPhoneNumber = contactInfo.phone;
    metadata.bankEmail = contactInfo.email;
    metadata.bankWebsite = contactInfo.website;

    // Extract regulatory info
    metadata.panNumber = this.extractPANNumber(text);

    // Extract header/footer
    metadata.headerText = this.extractHeader(text);
    metadata.footerText = this.extractFooter(text);

    // Detect language
    metadata.statementLanguage = this.detectLanguage(text);

    // PDF specific metadata
    if (pdfMetadata) {
      metadata.statementPages = pdfMetadata.numPages;
      metadata.statementGeneratedDate = pdfMetadata.creationDate;
    }

    this.logger.log(
      'Extracted metadata fields: ' + Object.keys(metadata).filter((k) => metadata[k]).length,
    );

    return metadata;
  }

  private extractAccountHolderName(text: string): string | undefined {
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

  private extractBranchInfo(text: string): { branchName?: string; branchCode?: string } {
    const branchNamePattern = /(?:Branch|Branch Name)[:\s]+([A-Za-z\s]+(?:Branch)?)/i;
    const branchCodePattern = /(?:Branch Code|Branch ID)[:\s]+([A-Z0-9]{3,10})/i;

    const branchNameMatch = text.match(branchNamePattern);
    const branchCodeMatch = text.match(branchCodePattern);

    return {
      branchName: branchNameMatch ? branchNameMatch[1].trim() : undefined,
      branchCode: branchCodeMatch ? branchCodeMatch[1].trim() : undefined,
    };
  }

  private extractIFSCCode(text: string): string | undefined {
    // IFSC code format: 4 letters + 7 digits/letters (Indian banks)
    const pattern = /\b([A-Z]{4}0[A-Z0-9]{6})\b/;
    const match = text.match(pattern);
    return match ? match[1] : undefined;
  }

  private extractSWIFTCode(text: string): string | undefined {
    // SWIFT code format: 8 or 11 alphanumeric characters
    const pattern = /(?:SWIFT|BIC)[:\s]+([A-Z]{6}[A-Z0-9]{2}(?:[A-Z0-9]{3})?)/i;
    const match = text.match(pattern);
    return match ? match[1] : undefined;
  }

  private extractSortCode(text: string): string | undefined {
    // UK sort code format: 12-34-56
    const pattern = /(?:Sort Code)[:\s]+(\d{2}-\d{2}-\d{2})/i;
    const match = text.match(pattern);
    return match ? match[1] : undefined;
  }

  private extractRoutingNumber(text: string): string | undefined {
    // US routing number format: 9 digits
    const pattern = /(?:Routing Number|ABA)[:\s]+(\d{9})/i;
    const match = text.match(pattern);
    return match ? match[1] : undefined;
  }

  private extractIBAN(text: string): string | undefined {
    // IBAN format: 2 letters + 2 digits + up to 30 alphanumeric
    const pattern = /\b([A-Z]{2}\d{2}[A-Z0-9]{1,30})\b/;
    const match = text.match(pattern);
    return match ? match[1] : undefined;
  }

  private extractAccountType(text: string): string | undefined {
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

  private extractCustomerID(text: string): string | undefined {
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

  private extractCurrency(text: string): string | undefined {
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

  private extractStatementNumber(text: string): string | undefined {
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

  private extractBalances(text: string): {
    opening?: number;
    closing?: number;
    available?: number;
    minimum?: number;
  } {
    const balances: any = {};

    // Opening balance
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

    // Closing balance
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

    // Available balance
    const availablePattern = /(?:Available Balance)[:\s]+([\d,]+\.\d{2})/i;
    const availableMatch = text.match(availablePattern);
    if (availableMatch) {
      balances.available = parseFloat(availableMatch[1].replace(/,/g, ''));
    }

    // Minimum balance
    const minimumPattern = /(?:Minimum Balance)[:\s]+([\d,]+\.\d{2})/i;
    const minimumMatch = text.match(minimumPattern);
    if (minimumMatch) {
      balances.minimum = parseFloat(minimumMatch[1].replace(/,/g, ''));
    }

    return balances;
  }

  private extractInterestEarned(text: string): number | undefined {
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

  private extractServiceCharges(text: string): number | undefined {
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

  private extractContactInfo(text: string): {
    phone?: string;
    email?: string;
    website?: string;
  } {
    const contactInfo: any = {};

    // Phone number
    const phonePattern = /(?:Phone|Tel|Contact)[:\s]+([\d\s\-\+\(\)]{10,20})/i;
    const phoneMatch = text.match(phonePattern);
    if (phoneMatch) {
      contactInfo.phone = phoneMatch[1].trim();
    }

    // Email
    const emailPattern = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/;
    const emailMatch = text.match(emailPattern);
    if (emailMatch) {
      contactInfo.email = emailMatch[1];
    }

    // Website
    const websitePattern =
      /(www\.[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/;
    const websiteMatch = text.match(websitePattern);
    if (websiteMatch) {
      contactInfo.website = websiteMatch[1];
    }

    return contactInfo;
  }

  private extractPANNumber(text: string): string | undefined {
    // Indian PAN format: 5 letters + 4 digits + 1 letter
    const pattern = /\b([A-Z]{5}\d{4}[A-Z])\b/;
    const match = text.match(pattern);
    return match ? match[1] : undefined;
  }

  private extractHeader(text: string): string | undefined {
    // Extract first 500 characters as header
    const lines = text.split('\n').slice(0, 10);
    return lines.join('\n').substring(0, 500);
  }

  private extractFooter(text: string): string | undefined {
    // Extract last 500 characters as footer
    const lines = text.split('\n').slice(-10);
    return lines.join('\n').substring(0, 500);
  }

  private detectLanguage(text: string): string {
    // Simple language detection based on common words
    const hindiPattern = /[अ-ह]/;
    const arabicPattern = /[\u0600-\u06FF]/;
    const chinesePattern = /[\u4E00-\u9FFF]/;

    if (hindiPattern.test(text)) return 'Hindi';
    if (arabicPattern.test(text)) return 'Arabic';
    if (chinesePattern.test(text)) return 'Chinese';

    return 'English';
  }
}
