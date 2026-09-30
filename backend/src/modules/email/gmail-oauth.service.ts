import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { gmail, gmail_v1 } from '@googleapis/gmail';
import { OAuth2Client } from 'google-auth-library';

@Injectable()
export class GmailOAuthService {
  private readonly logger = new Logger(GmailOAuthService.name);
  private oauth2Client: OAuth2Client;

  constructor(private configService: ConfigService) {
    // Use Gmail-specific OAuth credentials if available, otherwise fall back to Google OAuth
    const clientId =
      this.configService.get<string>('GMAIL_CLIENT_ID') ||
      this.configService.get<string>('GOOGLE_CLIENT_ID');
    const clientSecret =
      this.configService.get<string>('GMAIL_CLIENT_SECRET') ||
      this.configService.get<string>('GOOGLE_CLIENT_SECRET');
    const redirectUri =
      this.configService.get<string>('GMAIL_REDIRECT_URI') ||
      this.configService.get<string>('GOOGLE_REDIRECT_URI') ||
      `${this.configService.get<string>('FRONTEND_URL')}/email/callback`;

    if (!clientId || !clientSecret) {
      this.logger.warn(
        'Gmail OAuth credentials not configured. Please set GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET in .env',
      );
    }

    this.logger.log(`Gmail OAuth initialized with redirect URI: ${redirectUri}`);

    this.oauth2Client = new OAuth2Client(clientId, clientSecret, redirectUri);
  }

  /**
   * Generate OAuth consent URL for Gmail access
   */
  getAuthUrl(): string {
    const scopes = [
      'https://www.googleapis.com/auth/gmail.readonly',
      'https://www.googleapis.com/auth/gmail.modify',
      'https://www.googleapis.com/auth/userinfo.email',
    ];

    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      prompt: 'consent', // Force consent to get refresh token
    });
  }

  /**
   * Exchange authorization code for tokens
   */
  async getTokensFromCode(code: string): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresAt: Date;
    email: string;
  }> {
    try {
      const { tokens } = await this.oauth2Client.getToken(code);

      if (!tokens.access_token) {
        throw new BadRequestException('Failed to obtain access token');
      }

      this.oauth2Client.setCredentials(tokens);

      // Get user email
      const userInfo = await this.oauth2Client.request<{ email?: string }>({
        url: 'https://www.googleapis.com/oauth2/v2/userinfo',
      });

      return {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token || '',
        expiresAt: new Date(tokens.expiry_date || Date.now() + 3600 * 1000),
        email: userInfo.data.email || '',
      };
    } catch (error) {
      this.logger.error('Failed to exchange code for tokens', error);
      throw new BadRequestException('Invalid authorization code');
    }
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshAccessToken(refreshToken: string): Promise<{
    accessToken: string;
    expiresAt: Date;
  }> {
    try {
      this.oauth2Client.setCredentials({
        refresh_token: refreshToken,
      });

      const { credentials } = await this.oauth2Client.refreshAccessToken();

      return {
        accessToken: credentials.access_token || '',
        expiresAt: new Date(credentials.expiry_date || Date.now() + 3600 * 1000),
      };
    } catch (error) {
      this.logger.error('Failed to refresh access token', error);
      throw new BadRequestException('Failed to refresh access token');
    }
  }

  /**
   * Get Gmail client with authentication
   */
  getGmailClient(accessToken: string): gmail_v1.Gmail {
    const oauth = new OAuth2Client();
    oauth.setCredentials({ access_token: accessToken });

    return gmail({ version: 'v1', auth: oauth });
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private isQuotaExceededError(error: any): boolean {
    return (
      error?.code === 429 ||
      error?.response?.status === 429 ||
      /quota exceeded/i.test(error?.message || '')
    );
  }

  /**
   * Run fn, retrying with backoff if Gmail reports its per-minute quota exceeded. A burst of
   * concurrent requests can trip this even at modest total volume — worth a short wait-and-retry
   * rather than failing the whole sync outright.
   */
  private async withQuotaRetry<T>(fn: () => Promise<T>, retries = 3): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      try {
        return await fn();
      } catch (error) {
        if (!this.isQuotaExceededError(error) || attempt >= retries) throw error;
        const delayMs = 2000 * Math.pow(2, attempt); // 2s, 4s, 8s
        this.logger.warn(`Gmail quota hit, retrying in ${delayMs}ms (attempt ${attempt + 1})`);
        await this.sleep(delayMs);
      }
    }
  }

  /**
   * Fetch full message details for a batch of message stubs, with bounded concurrency
   * instead of one request at a time — cuts sync time significantly — while pacing batches
   * and retrying on quota errors to stay under Gmail's per-user-per-minute limit.
   */
  private async fetchMessageDetails(
    gmail: gmail_v1.Gmail,
    stubs: { id?: string | null }[],
  ): Promise<gmail_v1.Schema$Message[]> {
    const CONCURRENCY = 5;
    const BATCH_DELAY_MS = 300;
    const results: gmail_v1.Schema$Message[] = [];

    for (let i = 0; i < stubs.length; i += CONCURRENCY) {
      const batch = stubs.slice(i, i + CONCURRENCY);
      const settled = await Promise.all(
        batch.map(async (stub) => {
          if (!stub.id) return null;
          try {
            const detail = await this.withQuotaRetry(() =>
              gmail.users.messages.get({ userId: 'me', id: stub.id!, format: 'full' }),
            );
            return detail.data;
          } catch (error) {
            this.logger.warn(`Failed to fetch message ${stub.id}`, error);
            return null;
          }
        }),
      );
      results.push(...settled.filter((m): m is gmail_v1.Schema$Message => m !== null));

      if (i + CONCURRENCY < stubs.length) {
        await this.sleep(BATCH_DELAY_MS);
      }
    }

    return results;
  }

  /**
   * Fetch emails from Gmail
   */
  async fetchEmails(
    accessToken: string,
    options: {
      maxResults?: number;
      query?: string;
      labelIds?: string[];
      pageToken?: string;
    } = {},
  ): Promise<{
    messages: any[];
    nextPageToken?: string;
    historyId?: string;
  }> {
    try {
      const gmail = this.getGmailClient(accessToken);

      // Default query: emails from last 30 days
      const defaultQuery = options.query || 'newer_than:30d';

      const response = await this.withQuotaRetry(() =>
        gmail.users.messages.list({
          userId: 'me',
          q: defaultQuery,
          maxResults: options.maxResults || 100,
          labelIds: options.labelIds,
          pageToken: options.pageToken,
        }),
      );

      const messages = response.data.messages || [];
      // Limit to 50 to avoid quota issues; fetched concurrently (bounded) rather than one at a
      // time — sequential awaits here were the dominant cost of a sync (hundreds of round-trips).
      const detailedMessages = await this.fetchMessageDetails(gmail, messages.slice(0, 50));

      return {
        messages: detailedMessages,
        nextPageToken: response.data.nextPageToken,
        historyId: detailedMessages[0]?.historyId,
      };
    } catch (error) {
      this.logger.error('Failed to fetch emails from Gmail', error);
      throw new BadRequestException('Failed to fetch emails');
    }
  }

  /**
   * Fetch emails since last sync using history API (more efficient)
   */
  async fetchEmailsSinceHistory(
    accessToken: string,
    historyId: string,
  ): Promise<{
    messages: any[];
    historyId?: string;
  }> {
    try {
      const gmail = this.getGmailClient(accessToken);

      const response = await gmail.users.history.list({
        userId: 'me',
        startHistoryId: historyId,
        historyTypes: ['messageAdded'],
      });

      const history = response.data.history || [];
      const addedIds = history
        .flatMap((item) => item.messagesAdded || [])
        .map((added) => added.message?.id)
        .filter((id): id is string => !!id);

      const messages = await this.fetchMessageDetails(
        gmail,
        addedIds.map((id) => ({ id })),
      );

      return {
        messages,
        historyId: response.data.historyId,
      };
    } catch (error) {
      this.logger.error('Failed to fetch email history', error);
      // If history is invalid, fall back to full sync
      return this.fetchEmails(accessToken, { maxResults: 50 });
    }
  }

  /**
   * Extract email body from Gmail message
   */
  extractEmailBody(message: gmail_v1.Schema$Message): { text: string; html: string } {
    let text = '';
    let html = '';

    const extractPart = (part: gmail_v1.Schema$MessagePart) => {
      if (part.mimeType === 'text/plain' && part.body?.data) {
        text += Buffer.from(part.body.data, 'base64').toString('utf-8');
      } else if (part.mimeType === 'text/html' && part.body?.data) {
        html += Buffer.from(part.body.data, 'base64').toString('utf-8');
      }

      if (part.parts) {
        part.parts.forEach(extractPart);
      }
    };

    if (message.payload) {
      extractPart(message.payload);
    }

    return { text, html };
  }

  /**
   * Find PDF attachment parts in a Gmail message (e.g. bank/card e-statements).
   */
  findPdfAttachments(
    message: gmail_v1.Schema$Message,
  ): { filename: string; attachmentId: string }[] {
    const attachments: { filename: string; attachmentId: string }[] = [];

    const walk = (part: gmail_v1.Schema$MessagePart) => {
      const isPdf =
        part.mimeType === 'application/pdf' || part.filename?.toLowerCase().endsWith('.pdf');
      if (isPdf && part.body?.attachmentId && part.filename) {
        attachments.push({ filename: part.filename, attachmentId: part.body.attachmentId });
      }
      if (part.parts) {
        part.parts.forEach(walk);
      }
    };

    if (message.payload) {
      walk(message.payload);
    }

    return attachments;
  }

  /**
   * Download a message attachment's raw bytes.
   */
  async fetchAttachment(
    accessToken: string,
    messageId: string,
    attachmentId: string,
  ): Promise<Buffer> {
    const gmail = this.getGmailClient(accessToken);
    const response = await gmail.users.messages.attachments.get({
      userId: 'me',
      messageId,
      id: attachmentId,
    });

    const data = response.data.data;
    if (!data) {
      throw new BadRequestException('Attachment has no data');
    }

    // Gmail attachment bytes are base64url-encoded.
    return Buffer.from(data, 'base64url');
  }

  /**
   * Extract headers from Gmail message
   */
  extractHeaders(message: gmail_v1.Schema$Message): {
    from: string;
    to: string;
    subject: string;
    date: string;
    isBulkMail: boolean;
  } {
    const headers = message.payload?.headers || [];

    const getHeader = (name: string) => {
      const header = headers.find((h) => h.name?.toLowerCase() === name.toLowerCase());
      return header?.value || '';
    };

    // RFC 2369 List-Unsubscribe is near-universal on newsletters/digests and never present on
    // personal transaction alerts — a reliable signal to keep amount-pattern matching from
    // treating "Company X paid ₹Y to investors" news copy as the user's own transaction.
    const isBulkMail = headers.some((h) => h.name?.toLowerCase() === 'list-unsubscribe');

    return {
      from: getHeader('From'),
      to: getHeader('To'),
      subject: getHeader('Subject'),
      date: getHeader('Date'),
      isBulkMail,
    };
  }
}
