import { AIProvider } from '@database/entities';
import { AiProviderService } from './ai-provider.service';

describe('AiProviderService settings', () => {
  const stored = () => ({
    provider: AIProvider.OPENAI,
    apiKey: 'saved-key',
    modelOverride: null,
    modelParameters: null,
    timeout: null,
    isActive: true,
    extraConfig: { requestCount: 3, features: { emailParsing: true } },
  });
  const setup = () => {
    const row: any = stored();
    const repo: any = { findOne: async () => row, save: async (c: any) => c };
    return { row, service: new AiProviderService(repo, {} as any) };
  };

  it('stores the model and switches where the AI calls read them', async () => {
    const { row, service } = setup();
    const result = await service.updateSettings('u', {
      model: 'gpt-4o-mini',
      features: { emailParsing: false },
      modelParameters: { temperature: 0 },
    });

    expect(row.modelOverride).toBe('gpt-4o-mini');
    expect(row.extraConfig).toEqual({ requestCount: 3, features: { emailParsing: false } });
    expect(row.features).toBeUndefined();
    expect(result.modelParameters).toEqual({ temperature: 0 });
  });

  it('never returns the API key, and keeps it when the form sends a blank one', async () => {
    const { row, service } = setup();
    const result = await service.updateSettings('u', { apiKey: '' });

    expect(row.apiKey).toBe('saved-key');
    expect(result.hasApiKey).toBe(true);
    expect((await service.updateSettings('u', { provider: AIProvider.NONE })).hasApiKey).toBe(
      false,
    );
    expect(JSON.stringify([result, await service.getSettings('u')])).not.toContain('saved-key');
  });
});
