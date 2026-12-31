import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AiConfig, AIProvider } from '@database/entities';
import { ModelParametersDto, UpdateAiConfigDto } from './dto/ai-config.dto';
import { OllamaService } from './ollama.service';
import { redactPii } from '@common/utils/redact';
import axios from 'axios';

export interface ExtractedTransactionData {
  transactions: Array<{
    amount: number;
    currency?: string;
    date: string;
    description: string;
    merchant?: string;
    type: 'income' | 'expense';
    confidence: number;
  }>;
  orders: Array<{
    orderId?: string;
    amount?: number;
    items?: string[];
    trackingNumber?: string;
  }>;
}

@Injectable()
export class AiProviderService {
  private readonly logger = new Logger(AiProviderService.name);

  constructor(
    @InjectRepository(AiConfig)
    private aiConfigRepository: Repository<AiConfig>,
    private ollamaService: OllamaService,
  ) {}

  /**
   * Get or create AI config for user
   */
  async getOrCreateUserConfig(userId: string): Promise<AiConfig> {
    let config = await this.aiConfigRepository.findOne({
      where: { userId },
    });

    if (!config) {
      // Create default config (no AI, pattern matching only)
      config = this.aiConfigRepository.create({
        userId,
        provider: AIProvider.NONE,
        apiKey: '',
        extraConfig: {
          features: { emailParsing: true },
        },
      });
      // Parallel first requests race here; the loser reads the winner's row.
      await this.aiConfigRepository
        .createQueryBuilder()
        .insert()
        .values(config)
        .orIgnore()
        .execute();
      config = await this.aiConfigRepository.findOne({ where: { userId } });
    }

    return config;
  }

  /**
   * Extract transaction data from email using user's configured AI provider
   */
  async extractTransactionData(
    userId: string,
    emailContent: {
      from: string;
      subject: string;
      body: string;
      html?: string;
    },
  ): Promise<ExtractedTransactionData> {
    const config = await this.getOrCreateUserConfig(userId);

    // Check if email parsing is enabled
    if (!(config.extraConfig as any)?.features?.emailParsing) {
      this.logger.debug(`Email parsing disabled for user ${userId}`);
      return { transactions: [], orders: [] };
    }

    // Check if AI provider is active
    if (!config.isActive) {
      this.logger.warn(`AI config is inactive for user ${userId}`);
      return { transactions: [], orders: [] };
    }

    // Scrub account numbers/IFSC/card/phone/UPI details before any of this leaves the
    // server for a third-party AI provider. Amounts, dates, and merchant names survive
    // since they're the extraction target.
    const redactedContent = {
      from: redactPii(emailContent.from),
      subject: redactPii(emailContent.subject),
      body: redactPii(emailContent.body),
    };

    try {
      let result: ExtractedTransactionData;

      switch (config.provider) {
        case AIProvider.OPENAI:
          result = await this.extractWithOpenAI(config, redactedContent);
          break;

        case AIProvider.OLLAMA:
          result = await this.extractWithOllama(config, redactedContent);
          break;

        case AIProvider.NONE:
        default:
          // Use pattern matching fallback (from existing AiService)
          this.logger.debug('Using pattern matching for email parsing');
          return { transactions: [], orders: [] }; // Pattern matching handled elsewhere
      }

      // Update usage stats
      await this.updateUsageStats(config.id);

      return result;
    } catch (error) {
      this.logger.error(`Failed to extract transaction data for user ${userId}`, error);

      // Store error in extraConfig (errorMessage removed from entity)
      config.extraConfig = { ...(config.extraConfig ?? {}), lastError: (error as Error).message };
      await this.aiConfigRepository.save(config);

      return { transactions: [], orders: [] };
    }
  }

  /**
   * Extract data using OpenAI
   */
  private async extractWithOpenAI(
    config: AiConfig,
    emailContent: { from: string; subject: string; body: string },
  ): Promise<ExtractedTransactionData> {
    if (!config.apiKey) {
      throw new Error('OpenAI API key not configured');
    }

    const prompt = `Extract transaction and order data from this email:

From: ${emailContent.from}
Subject: ${emailContent.subject}

Body:
${emailContent.body}

Return a JSON object with this structure:
{
  "transactions": [
    {
      "amount": number,
      "currency": "USD" | "INR" | "EUR" etc,
      "date": "YYYY-MM-DD",
      "description": "string",
      "merchant": "string",
      "type": "income" | "expense",
      "confidence": number (0-1)
    }
  ],
  "orders": [
    {
      "orderId": "string",
      "amount": number,
      "items": ["string"],
      "trackingNumber": "string" (optional)
    }
  ]
}`;

    try {
      // Use the existing OpenAI client (would need to pass API key)
      const response = await this.callOpenAI(config, prompt);
      return this.parseAIResponse(response);
    } catch (error) {
      this.logger.error('OpenAI extraction failed', error);
      throw error;
    }
  }

  /**
   * Extract data using Ollama
   */
  private async extractWithOllama(
    config: AiConfig,
    emailContent: { from: string; subject: string; body: string },
  ): Promise<ExtractedTransactionData> {
    if (!config.modelOverride) {
      throw new Error('Ollama model not configured');
    }

    const result = await this.ollamaService.extractTransactionData(
      config.modelOverride,
      emailContent,
      { ...this.parameters(config), timeout: config.timeout ?? undefined },
    );

    return result;
  }

  private parameters(config: AiConfig): ModelParametersDto {
    return (config.modelParameters ?? {}) as ModelParametersDto;
  }

  /**
   * Call OpenAI API with user's API key
   */
  private async callOpenAI(config: AiConfig, prompt: string): Promise<string> {
    const { systemPrompt, temperature, maxTokens } = this.parameters(config);
    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: config.modelOverride || 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: systemPrompt || 'You are an expert at extracting financial data from emails.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: temperature ?? 0.3,
        max_tokens: maxTokens ?? 500,
      },
      {
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: config.timeout ?? 30000,
      },
    );

    return response.data.choices[0].message.content;
  }

  /**
   * Parse AI response to extract transaction data
   */
  private parseAIResponse(response: string): ExtractedTransactionData {
    try {
      // Extract JSON from response (in case there's markdown or extra text)
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const data = JSON.parse(jsonMatch[0]);
        return {
          transactions: data.transactions || [],
          orders: data.orders || [],
        };
      }

      this.logger.warn('No valid JSON found in AI response');
      return { transactions: [], orders: [] };
    } catch (error) {
      this.logger.error('Failed to parse AI response', error);
      return { transactions: [], orders: [] };
    }
  }

  /**
   * Update usage statistics
   */
  private async updateUsageStats(configId: string): Promise<void> {
    // requestCount and lastUsedAt removed from entity; track via extraConfig if needed
    const config = await this.aiConfigRepository.findOne({ where: { id: configId } });
    if (config) {
      const extra = (config.extraConfig as Record<string, unknown>) ?? {};
      config.extraConfig = {
        ...extra,
        requestCount: ((extra.requestCount as number) || 0) + 1,
        lastUsedAt: new Date().toISOString(),
      };
      await this.aiConfigRepository.save(config);
    }
  }

  /** The settings as the browser may see them: the API key never leaves the server. */
  async getSettings(userId: string) {
    return this.toSettings(await this.getOrCreateUserConfig(userId));
  }

  async updateSettings(userId: string, dto: UpdateAiConfigDto) {
    const config = await this.getOrCreateUserConfig(userId);
    const { model, apiKey, features, ...columns } = dto;

    Object.assign(config, columns);
    if (model !== undefined) config.modelOverride = model.trim() || null;
    // Blank means "keep the saved key"; the form can't show it.
    if (apiKey?.trim()) config.apiKey = apiKey.trim();
    // Turning AI off is how a user removes their key.
    if (dto.provider === AIProvider.NONE) config.apiKey = '';

    const { lastError: _cleared, ...extra } = (config.extraConfig ?? {}) as Record<string, any>;
    config.extraConfig = { ...extra, features: { ...extra.features, ...features } };

    return this.toSettings(await this.aiConfigRepository.save(config));
  }

  private toSettings(config: AiConfig) {
    return {
      provider: config.provider,
      model: config.modelOverride,
      hasApiKey: !!config.apiKey,
      timeout: config.timeout,
      modelParameters: config.modelParameters,
      features: { emailParsing: !!(config.extraConfig as any)?.features?.emailParsing },
      isActive: config.isActive,
    };
  }

  /**
   * Test AI configuration
   */
  async testConfiguration(userId: string): Promise<{
    success: boolean;
    message: string;
    models?: string[];
  }> {
    const config = await this.getOrCreateUserConfig(userId);

    if (!config.isActive) {
      return { success: false, message: 'AI configuration is inactive' };
    }

    try {
      switch (config.provider) {
        case AIProvider.OPENAI:
          if (!config.apiKey) return { success: false, message: 'Add an OpenAI API key first' };
          await this.callOpenAI(config, 'Test connection');
          return { success: true, message: 'OpenAI connection successful' };

        case AIProvider.OLLAMA: {
          // Test Ollama connection
          const isHealthy = await this.ollamaService.healthCheck();
          if (!isHealthy) {
            return { success: false, message: 'Ollama server is not responding' };
          }

          const models = await this.ollamaService.listModels();
          return {
            success: true,
            message: 'Ollama connection successful',
            models,
          };
        }

        case AIProvider.NONE:
          return {
            success: true,
            message: 'Using pattern matching (no AI)',
          };

        default:
          return { success: false, message: 'Unknown AI provider' };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  }
}
