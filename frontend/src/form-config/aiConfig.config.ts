import { z } from 'zod';
import { FormConfig } from '@/types/form.types';

export const aiConfigSchema = z.object({
  provider: z.enum(['openai', 'ollama', 'anthropic', 'none']),
  model: z.string().optional(),
  apiKey: z.string().optional(),
  apiEndpoint: z.string().optional(),
  timeout: z.number().min(1000).max(120000).optional(),
  temperature: z.number().min(0).max(1).optional(),
  maxTokens: z.number().min(1).optional(),
  systemPrompt: z.string().optional(),
  emailParsing: z.boolean().optional(),
  categorization: z.boolean().optional(),
  insights: z.boolean().optional(),
  chat: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export type AIConfigFormData = z.infer<typeof aiConfigSchema>;

export const aiConfigConfig: FormConfig<AIConfigFormData> = {
  sections: [
    {
      title: 'AI Provider',
      description: 'Choose your AI provider for email parsing, categorization, and insights',
      fields: [
        {
          name: 'provider',
          label: 'Provider',
          type: 'select',
          required: true,
          options: [
            { value: 'none', label: 'None (Pattern Matching Only)' },
            { value: 'ollama', label: 'Ollama (Local, Free)' },
            { value: 'openai', label: 'OpenAI (Paid)' },
            { value: 'anthropic', label: 'Anthropic Claude (Paid)' },
          ],
        },
      ],
    },
    {
      title: 'Model Settings',
      description: 'Configure the AI model to use',
      condition: (values) => values.provider !== 'none',
      fields: [
        {
          name: 'model',
          label: 'Model',
          type: 'text',
          placeholder: 'e.g., gpt-3.5-turbo or llama3.1',
        },
        {
          name: 'apiEndpoint',
          label: 'API Endpoint',
          type: 'text',
          placeholder: 'http://localhost:11434',
          description: 'Ollama server endpoint. Default: http://localhost:11434',
          condition: (values) => values.provider === 'ollama',
        },
        {
          name: 'apiKey',
          label: 'API Key',
          type: 'password',
          placeholder: 'sk-...',
          description: 'Your API key is encrypted and stored securely',
          condition: (values) => values.provider === 'openai' || values.provider === 'anthropic',
        },
      ],
    },
    {
      title: 'Model Parameters',
      description: 'Fine-tune the AI model behavior',
      condition: (values) => values.provider !== 'none',
      fields: [
        {
          name: 'temperature',
          label: 'Temperature',
          type: 'percentage',
          description: 'Higher = more creative, Lower = more consistent',
        },
        {
          name: 'maxTokens',
          label: 'Max Tokens',
          type: 'number',
          min: 1,
        },
        {
          name: 'systemPrompt',
          label: 'System Prompt',
          type: 'textarea',
          placeholder: 'Custom instructions for the AI...',
          rows: 3,
        },
        {
          name: 'timeout',
          label: 'Timeout (ms)',
          type: 'number',
          min: 1000,
          max: 120000,
        },
      ],
    },
    {
      title: 'Enabled Features',
      fields: [
        {
          name: 'emailParsing',
          label: 'Email Parsing',
          type: 'checkbox',
        },
        {
          name: 'categorization',
          label: 'Transaction Categorization',
          type: 'checkbox',
        },
        {
          name: 'insights',
          label: 'Financial Insights',
          type: 'checkbox',
        },
        {
          name: 'chat',
          label: 'AI Chat Assistant',
          type: 'checkbox',
        },
      ],
    },
    {
      title: 'Status',
      fields: [
        {
          name: 'isActive',
          label: 'Active',
          type: 'checkbox',
        },
      ],
    },
  ],
  schema: aiConfigSchema,
  defaultValues: {
    provider: 'none',
    model: '',
    apiKey: '',
    apiEndpoint: 'http://localhost:11434',
    timeout: 30000,
    temperature: 0.7,
    maxTokens: 500,
    systemPrompt: '',
    emailParsing: true,
    categorization: true,
    insights: false,
    chat: false,
    isActive: true,
  },
};
