import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { DocumentProcessingRequest } from './document-processing-request.entity';

@Entity('bank_statement_training_data')
export class BankStatementTrainingData {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  userId: string;

  @Column('uuid', { nullable: true })
  documentRequestId: string;

  // Input data - Raw extracted content from PDF
  @Column({ type: 'text' })
  rawPdfText: string;

  @Column({ type: 'jsonb', nullable: true })
  extractedTables: Record<string, unknown>; // Structured table data from PDF

  @Column({ type: 'jsonb', nullable: true })
  pdfMetadata: Record<string, unknown>; // PDF metadata (page count, creation date, etc.)

  // AI extraction results
  @Column({ type: 'text', nullable: true })
  extractionMethod: string; // 'regex', 'gemini', 'openai', 'ocr'

  @Column({ type: 'jsonb', nullable: true })
  aiExtractedData: Record<string, unknown>; // Raw AI extraction output

  @Column({ type: 'float', nullable: true })
  aiConfidence: number; // AI confidence score (0-100)

  // User corrections - Gold standard data
  @Column({ type: 'jsonb', nullable: true })
  userCorrectedData: Record<string, unknown>; // User-edited/verified data

  @Column({ type: 'jsonb', nullable: true })
  correctedFields: string[]; // List of fields that were corrected

  @Column({ default: false })
  wasEdited: boolean;

  @Column({ nullable: true })
  editedAt: Date;

  // Bank statement metadata - Basic Info
  @Column({ type: 'varchar', length: 255, nullable: true })
  bankName: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  statementFormat: string; // 'table', 'list', 'mixed', 'scanned'

  @Column({ type: 'date', nullable: true })
  statementStartDate: Date;

  @Column({ type: 'date', nullable: true })
  statementEndDate: Date;

  @Column({ type: 'varchar', length: 255, nullable: true })
  accountNumber: string; // Masked for privacy

  // Extended Bank Statement Metadata
  @Column({ type: 'jsonb', nullable: true })
  extendedMetadata: {
    // Account holder information
    accountHolderName?: string;
    accountHolderAddress?: string;

    // Bank details
    branchName?: string;
    branchAddress?: string;
    branchCode?: string;
    ifscCode?: string; // India
    swiftCode?: string; // International
    sortCode?: string; // UK
    routingNumber?: string; // US
    bsbNumber?: string; // Australia
    iban?: string; // International Bank Account Number

    // Account details
    accountType?: string; // Savings, Current, Credit Card, Loan, etc.
    accountStatus?: string; // Active, Dormant, etc.
    customerIdNumber?: string;
    cardNumber?: string; // For credit card statements (masked)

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
    panNumber?: string; // India
    taxId?: string;

    // Additional metadata
    statementLanguage?: string;
    statementPages?: number;
    containsCheckImages?: boolean;
    containsAnnotations?: boolean;

    // Extracted raw sections (for training)
    headerText?: string;
    footerText?: string;
    noticesAndAlerts?: string[];
    advertisementsFound?: boolean;
  };

  // Training quality metrics
  @Column({ type: 'float', default: 0 })
  overallConfidence: number; // Combined confidence score

  @Column({ default: false })
  isValidForTraining: boolean; // Manually marked or automatically determined

  @Column({ type: 'float', default: 1.0 })
  trainingWeight: number; // Weight for training (higher = more important)

  @Column({ type: 'varchar', length: 50, nullable: true })
  qualityLevel: string; // 'low', 'medium', 'high', 'gold'

  // Processing metadata
  @Column({ nullable: true })
  processingTimeMs: number;

  @Column({ nullable: true })
  tokensUsed: number; // For AI-based extraction

  @Column({ type: 'decimal', precision: 10, scale: 4, nullable: true })
  processingCost: number; // Cost in USD

  // Privacy and consent
  @Column({ default: true })
  userConsentedToTraining: boolean;

  @Column({ default: false })
  dataAnonymized: boolean;

  // Extraction statistics
  @Column({ type: 'int', nullable: true })
  transactionCount: number; // Number of transactions extracted

  @Column({ type: 'int', nullable: true })
  correctTransactionCount: number; // After user correction

  @Column({ type: 'float', nullable: true })
  extractionAccuracy: number; // Percentage of correctly extracted transactions

  // Error tracking
  @Column({ type: 'text', nullable: true })
  extractionErrors: string; // JSON string of errors encountered

  @Column({ type: 'text', nullable: true })
  parserNotes: string; // Notes from parser about challenges

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToOne(() => DocumentProcessingRequest, { nullable: true })
  @JoinColumn({ name: 'documentRequestId' })
  documentRequest: DocumentProcessingRequest;
}
