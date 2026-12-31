import { z } from 'zod';
import { FormConfig } from '@/types/form.types';

export const aiConfigSchema = z.object({
  provider: z.enum(['openai', 'ollama', 'none'], { message: 'Choose a provider' }),
  model: z.string().optional(),
  apiKey: z.string().optional(),
  timeout: z.number().min(1000).max(120000).optional(),
  temperature: z.number().min(0).max(1).optional(),
  maxTokens: z.number().min(1).optional(),
  systemPrompt: z.string().optional(),
  emailParsing: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export type AIConfigFormData = z.infer<typeof aiConfigSchema>;

export const aiConfigConfig: FormConfig<AIConfigFormData> = {
  sections: [
    {
      title: 'AI Provider',
      description: 'Choose what reads your imported emails',
      fields: [
        {
          name: 'provider',
          label: 'Provider',
          type: 'select',
          required: true,
          options: [
            { value: 'none', label: 'None (built-in rules only)' },
            { value: 'ollama', label: 'Ollama (on the Vitta server)' },
            { value: 'openai', label: 'OpenAI (Paid)' },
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
          name: 'apiKey',
          label: 'API Key',
          type: 'password',
          placeholder: 'sk-...',
          description:
            'Stored encrypted and never shown again. Leave blank to keep the saved key; choose None as provider to delete it.',
          condition: (values) => values.provider === 'openai',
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
          type: 'number',
          min: 0,
          max: 1,
          step: 0.1,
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
      title: 'Features',
      fields: [
        {
          name: 'emailParsing',
          label: 'Use AI to read emails',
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
    timeout: 30000,
    temperature: 0.7,
    maxTokens: 500,
    systemPrompt: '',
    emailParsing: true,
    isActive: true,
  },
};
