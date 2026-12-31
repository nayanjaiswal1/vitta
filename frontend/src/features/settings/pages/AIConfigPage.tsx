import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/design-system';
import { QueryBoundary } from '@/design-system';
import { toast } from 'sonner';
import api from '@/services/api';
import { ConfigurableForm } from '@/components/form/ConfigurableForm';
import { aiConfigConfig, AIConfigFormData } from '@/form-config/aiConfig.config';

const AIConfigPage: React.FC = () => {
  const queryClient = useQueryClient();

  const {
    data: config,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['ai-config'],
    queryFn: async () => {
      const response: any = await api.get<any>('/ai/config');
      return response;
    },
  });

  const configWithDefaults: AIConfigFormData = {
    provider: config?.provider ?? 'none',
    model: config?.model ?? '',
    apiKey: '',
    timeout: config?.timeout ?? 30000,
    temperature: config?.modelParameters?.temperature ?? 0.7,
    maxTokens: config?.modelParameters?.maxTokens ?? 500,
    systemPrompt: config?.modelParameters?.systemPrompt ?? '',
    emailParsing: config?.features.emailParsing ?? true,
    isActive: config?.isActive ?? true,
  };

  const updateConfigMutation = useMutation({
    mutationFn: async (data: AIConfigFormData) => {
      const response: any = await api.patch('/ai/config', {
        provider: data.provider,
        model: data.model,
        apiKey: data.apiKey,
        timeout: data.timeout,
        modelParameters: {
          temperature: data.temperature,
          maxTokens: data.maxTokens,
          systemPrompt: data.systemPrompt,
        },
        features: {
          emailParsing: data.emailParsing,
        },
        isActive: data.isActive,
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-config'] });
      toast.success('AI configuration updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update configuration');
    },
  });

  const testConfigMutation = useMutation({
    mutationFn: async () => {
      const response: any = await api.post<{
        success: boolean;
        message: string;
        models?: string[];
      }>('/ai/config/test');
      return response;
    },
    onSuccess: (data) => {
      if (data.success) {
        toast.success(data.message);
      } else {
        toast.error(data.message);
      }
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Configuration test failed');
    },
  });

  const onSubmit = async (data: AIConfigFormData) => {
    await updateConfigMutation.mutateAsync(data);
  };

  const configWithData = {
    ...aiConfigConfig,
    defaultValues: configWithDefaults,
  };

  return (
    <QueryBoundary
      isLoading={isLoading}
      isFetching={isFetching}
      isError={isError}
      data={config ?? {}}
      onRetry={refetch}
      isEmpty={() => false}
      loadingMessage="Loading AI configuration..."
      errorTitle="Failed to load AI configuration"
    >
      <div className="p-6 max-w-4xl mx-auto">
        <div className="mb-6">
          <h2 className="text-3xl font-bold">AI Configuration</h2>
          <p className="text-muted-foreground mt-2">
            Choose which AI reads your imported emails, or turn it off
          </p>
        </div>

        <ConfigurableForm
          config={configWithData}
          onSubmit={onSubmit}
          submitLabel="Save Configuration"
          showCancel={false}
        >
          <div className="pt-4">
            <Button
              type="button"
              onClick={() => testConfigMutation.mutate()}
              disabled={testConfigMutation.isPending}
              variant="outline"
            >
              {testConfigMutation.isPending ? 'Testing...' : 'Test Connection'}
            </Button>
          </div>
        </ConfigurableForm>
      </div>
    </QueryBoundary>
  );
};

export default AIConfigPage;
