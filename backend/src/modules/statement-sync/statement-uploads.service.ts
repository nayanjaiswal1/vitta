import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';
import { createHash, randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { Account, DocumentUpload, User } from '@database/entities';
import { decrypt } from '@/common/utils/encryption.util';
import { AiService } from '../ai/ai.service';
import { PdfParserService } from '../import/pdf-parser.service';
import { PasswordHandlerService } from '../import/password-handler.service';
import { StatementSyncService } from './statement-sync.service';
import { parseStatementFile, StatementFormatError } from './statement-format';

const SHEET_EXTENSIONS = ['json', 'csv', 'xlsx', 'xls'];
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
/** ponytail: a long statement's text is cut here; split the PDF if a model's context is smaller. */
const MAX_DOCUMENT_CHARS = 200_000;
const HISTORY_LIMIT = 100;

const isPasswordError = (error: unknown) =>
  ['PASSWORD_REQUIRED', 'INVALID_PASSWORD'].includes((error as any)?.response?.error);

/**
 * "Upload files": reads statements, invoices and receipts (PDF — unlocked with the user's
 * passwords — images, or the JSON/Excel/CSV format) into the statement-sync JSON shape, and
 * keeps each file and its extraction as upload history. One row per file content (hash), so
 * the same file uploaded twice is read once.
 */
@Injectable()
export class StatementUploadsService {
  constructor(
    @InjectRepository(DocumentUpload) private readonly uploadRepository: Repository<DocumentUpload>,
    @InjectRepository(Account) private readonly accountRepository: Repository<Account>,
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    private readonly statementSyncService: StatementSyncService,
    private readonly aiService: AiService,
    private readonly pdfParser: PdfParserService,
    private readonly passwordHandler: PasswordHandlerService,
  ) {}

  list(userId: string) {
    return this.uploadRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: HISTORY_LIMIT,
    });
  }

  async remove(userId: string, id: string) {
    const { affected } = await this.uploadRepository.delete({ id, userId });
    if (!affected) throw new NotFoundException('Upload not found');
  }

  async extract(userId: string, file: Express.Multer.File, passwords: string[], reread: boolean) {
    const fileHash = createHash('sha256').update(file.buffer).digest('hex');
    const existing = await this.uploadRepository.findOne({ where: { userId, fileHash } });
    if (existing?.status === 'done' && !reread) return { ...existing, cached: true };

    const upload = existing ?? this.uploadRepository.create({ userId, fileHash });
    Object.assign(upload, {
      fileName: file.originalname.slice(0, 255),
      mimeType: file.mimetype.slice(0, 120),
      sizeBytes: file.size,
    });
    try {
      upload.statements = (await this.read(userId, file, passwords)) as any;
      upload.status = 'done';
      upload.error = null;
    } catch (error) {
      upload.status = isPasswordError(error) ? 'needs_password' : 'failed';
      upload.error = isPasswordError(error)
        ? passwords.length
          ? 'None of the passwords opened this PDF. Enter its password.'
          : 'This PDF is password-protected. Enter its password.'
        : errorMessage(error);
      upload.statements = [];
    }
    return { ...(await this.uploadRepository.save(upload)), cached: false };
  }

  private async read(userId: string, file: Express.Multer.File, passwords: string[]) {
    const ext = file.originalname.toLowerCase().split('.').pop() ?? '';
    if (SHEET_EXTENSIONS.includes(ext)) return parseStatementFile(file.buffer, file.originalname);

    const { prompt } = await this.statementSyncService.getKit(userId);
    let reply: string;
    if (ext === 'pdf' || file.mimetype === 'application/pdf') {
      const text = (await this.pdfText(userId, file.buffer, passwords)).trim();
      if (text.length < 20) {
        throw new BadRequestException(
          'This PDF has no readable text (it is a scan). Upload a photo or screenshot of it instead.',
        );
      }
      reply = await this.aiService.readDocument(userId, prompt, {
        text: text.slice(0, MAX_DOCUMENT_CHARS),
      });
    } else if (IMAGE_TYPES.includes(file.mimetype)) {
      reply = await this.aiService.readDocument(userId, prompt, {
        imageDataUrl: `data:${file.mimetype};base64,${file.buffer.toString('base64')}`,
      });
    } else {
      throw new BadRequestException('Upload a PDF, an image, or a JSON/Excel/CSV file');
    }
    return parseStatementFile(Buffer.from(reply), 'ai-reply.json');
  }

  /** The PDF's text; a locked PDF is tried with the given passwords, saved ones, then guesses. */
  private async pdfText(userId: string, buffer: Buffer, passwords: string[]): Promise<string> {
    // The PDF readers take a path, not a buffer.
    const path = join(tmpdir(), `fms-upload-${randomUUID()}.pdf`);
    await fs.writeFile(path, buffer);
    try {
      try {
        return (await this.pdfParser.parsePdf(path)).text;
      } catch (error) {
        if (!isPasswordError(error)) throw error;
      }
      const [user, accounts] = await Promise.all([
        this.userRepository.findOne({ where: { id: userId } }),
        this.accountRepository.find({
          where: { userId, statementPassword: Not(IsNull()) },
          select: { id: true, statementPassword: true },
        }),
      ]);
      const saved = accounts.flatMap((a) => {
        try {
          return [decrypt(a.statementPassword!)];
        } catch {
          return [];
        }
      });
      const { text } = await this.passwordHandler.attemptUnlock(path, {
        passwordHints: [...new Set([...passwords, ...saved])],
        user: user ?? undefined,
        enableAutoGeneration: true,
        maxAttempts: passwords.length + saved.length + 20,
      });
      return text;
    } finally {
      await fs.unlink(path).catch(() => undefined);
    }
  }
}

function errorMessage(error: unknown): string {
  if (error instanceof StatementFormatError) return `The AI's reply was unusable: ${error.message}`;
  const response = (error as any)?.response;
  const message = response?.message ?? (error as Error)?.message;
  return typeof message === 'string' ? message : 'Could not read this file';
}
