import { Injectable, Logger } from '@nestjs/common';
import { UserSettings } from '@database/entities/user-settings.entity';
import Bottleneck from 'bottleneck';
import CircuitBreaker from 'opossum';

@Injectable()
export class GmailService {
  private readonly logger = new Logger(GmailService.name);

  // Rate limiter: 250 requests per user per minute (Gmail API quota)
  private readonly rateLimiter = new Bottleneck({
    minTime: 200, // Min 200ms between requests
    maxConcurrent: 5, // Max 5 concurrent requests per instance
    reservoir: 250, // 250 requests
    reservoirRefreshAmount: 250,
    reservoirRefreshInterval: 60 * 1000, // Per minute
  });

  // Circuit breaker for Gmail API calls
  private readonly breaker: CircuitBreaker;

  constructor() {
    // Initialize circuit breaker
    this.breaker = new CircuitBreaker(this.callGmailAPI.bind(this), {
      timeout: 30000, // 30 second timeout
      errorThresholdPercentage: 50, // Open circuit after 50% failures
      resetTimeout: 60000, // Try again after 1 minute
      volumeThreshold: 10, // Min 10 requests before checking error rate
    });

    // Log circuit breaker events
    this.breaker.on('open', () => {
      this.logger.error('Gmail API circuit breaker OPENED - too many failures');
    });

    this.breaker.on('halfOpen', () => {
      this.logger.warn('Gmail API circuit breaker HALF-OPEN - testing...');
    });

    this.breaker.on('close', () => {
      this.logger.log('Gmail API circuit breaker CLOSED - recovered');
    });
  }

  /**
   * Fetch messages using Gmail API with rate limiting and circuit breaker
   */
  async fetchMessages(
    accessToken: string,
    query: string,
    maxResults: number = 50,
    pageToken?: string,
  ): Promise<{ messages: any[]; nextPageToken?: string }> {
    // Apply rate limiting and circuit breaker
    return this.rateLimiter.schedule(() =>
      this.breaker.fire(accessToken, query, maxResults, pageToken),
    );
  }

  /**
   * Internal method for actual Gmail API call
   */
  private async callGmailAPI(
    accessToken: string,
    query: string,
    maxResults: number,
    pageToken?: string,
  ): Promise<{ messages: any[]; nextPageToken?: string }> {
    const url = new URL('https://gmail.googleapis.com/gmail/v1/users/me/messages');
    url.searchParams.set('q', query);
    url.searchParams.set('maxResults', maxResults.toString());
    if (pageToken) url.searchParams.set('pageToken', pageToken);

    const response = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
      const error = await response.text();
      this.logger.error(`Gmail API error: ${response.status} ${response.statusText}`);
      throw new Error(`Gmail API error: ${response.statusText} - ${error}`);
    }

    return response.json();
  }

  /**
   * Fetch full message details
   */
  async getMessage(accessToken: string, messageId: string): Promise<any> {
    return this.rateLimiter.schedule(async () => {
      const url = `https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}`;
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (!response.ok) {
        const error = await response.text();
        this.logger.error(`Gmail API error fetching message ${messageId}: ${response.status}`);
        throw new Error(`Gmail API error: ${response.statusText} - ${error}`);
      }

      return response.json();
    });
  }

  /**
   * Use History API for incremental sync
   */
  async getHistory(
    accessToken: string,
    startHistoryId: string,
    historyTypes: string[] = ['messageAdded'],
  ): Promise<any> {
    const url = new URL('https://gmail.googleapis.com/gmail/v1/users/me/history');
    url.searchParams.set('startHistoryId', startHistoryId);
    url.searchParams.set('historyTypes', historyTypes.join(','));

    const response = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Gmail API error: ${response.statusText} - ${error}`);
    }

    return response.json();
  }

  /**
   * Build search query from settings
   */
  buildSearchQuery(settings: UserSettings | null, lastSyncDate?: Date): string {
    const parts: string[] = [];

    // Date range
    const startDate = settings?.emailStartDate || this.getCurrentMonthStart();
    const endDate = settings?.emailEndDate || new Date();

    if (lastSyncDate && lastSyncDate > startDate) {
      parts.push(`after:${this.formatDate(lastSyncDate)}`);
    } else {
      parts.push(`after:${this.formatDate(startDate)}`);
    }
    parts.push(`before:${this.formatDate(endDate)}`);

    // Sender filter
    if (settings?.trackedSenderEmails && settings.trackedSenderEmails.length > 0) {
      const senders = settings.trackedSenderEmails.map((e) => `from:${e}`).join(' OR ');
      parts.push(`(${senders})`);
    } else {
      // Default known banks/merchants
      parts.push(this.getDefaultSenderFilter());
    }

    return parts.join(' ');
  }

  /**
   * Get default sender filter for known banks and merchants
   */
  private getDefaultSenderFilter(): string {
    const knownSenders = [
      // Banks
      'statements@chase.com',
      'alerts@chase.com',
      'alerts@bankofamerica.com',
      'noreply@wellsfargo.com',
      'notify@citi.com',
      'alerts@usbank.com',
      'alerts@pnc.com',
      'alerts@capitalone.com',
      'alerts@discover.com',
      'alerts@americanexpress.com',
      // Merchants
      'ship-confirm@amazon.com',
      'auto-confirm@amazon.com',
      'order-update@amazon.com',
      'store-news@amazon.com',
      'ebay@ebay.com',
      'paypal@paypal.com',
      'venmo@venmo.com',
      'no-reply@walmart.com',
      'orders@target.com',
      'orders@bestbuy.com',
      // Payment processors
      'stripe@stripe.com',
      'square@square.com',
      'donotreply@apple.com',
      'no_reply@email.apple.com',
    ];
    return '(' + knownSenders.map((s) => `from:${s}`).join(' OR ') + ')';
  }

  /**
   * Format date for Gmail search (YYYY/MM/DD)
   */
  private formatDate(date: Date): string {
    return date.toISOString().split('T')[0].replace(/-/g, '/');
  }

  /**
   * Get current month start date
   */
  private getCurrentMonthStart(): Date {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }

  /**
   * Extract email parts from Gmail message response
   */
  extractEmailParts(gmailMessage: any): {
    from: string;
    subject: string;
    body: string;
    date: Date;
    to: string;
  } {
    const headers = gmailMessage.payload?.headers || [];
    const from = headers.find((h) => h.name === 'From')?.value || '';
    const to = headers.find((h) => h.name === 'To')?.value || '';
    const subject = headers.find((h) => h.name === 'Subject')?.value || '';
    const dateStr = headers.find((h) => h.name === 'Date')?.value || '';

    // Decode body (Gmail uses base64url)
    let body = '';
    if (gmailMessage.payload?.body?.data) {
      body = Buffer.from(gmailMessage.payload.body.data, 'base64').toString('utf-8');
    } else if (gmailMessage.payload?.parts) {
      // Find text/plain part
      const textPart = gmailMessage.payload.parts.find((p) => p.mimeType === 'text/plain');
      if (textPart?.body?.data) {
        body = Buffer.from(textPart.body.data, 'base64').toString('utf-8');
      } else {
        // Fallback to text/html if no plain text
        const htmlPart = gmailMessage.payload.parts.find((p) => p.mimeType === 'text/html');
        if (htmlPart?.body?.data) {
          body = Buffer.from(htmlPart.body.data, 'base64').toString('utf-8');
        }
      }
    }

    return {
      from,
      to,
      subject,
      body,
      date: dateStr ? new Date(dateStr) : new Date(),
    };
  }
}
