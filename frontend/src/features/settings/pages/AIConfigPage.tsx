import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { QueryBoundary } from '@/design-system';
import { toast } from 'react-hot-toast';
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
      const response = await api.get<any>('/ai/config');
      return response.data;
    },
  });

  const configWithDefaults: AIConfigFormData = {
    provider: config?.provider || 'none',
    model: config?.model || '',
    apiKey: config?.apiKey || '',
    apiEndpoint: config?.apiEndpoint || 'http://localhost:11434',
    timeout: config?.timeout || 30000,
    temperature: config?.modelParameters?.temperature || 0.7,
    maxTokens: config?.modelParameters?.maxTokens || 500,
    systemPrompt: config?.modelParameters?.systemPrompt || '',
    emailParsing: config?.features?.emailParsing !== false,
    categorization: config?.features?.categorization !== false,
    insights: config?.features?.insights || false,
    chat: config?.features?.chat || false,
    isActive: config?.isActive !== false,
  };

  const updateConfigMutation = useMutation({
    mutationFn: async (data: AIConfigFormData) => {
      const response = await api.patch('/ai/config', {
        provider: data.provider,
        model: data.model,
        apiKey: data.apiKey,
        apiEndpoint: data.apiEndpoint,
        timeout: data.timeout,
        modelParameters: {
          temperature: data.temperature,
          maxTokens: data.maxTokens,
          systemPrompt: data.systemPrompt,
        },
        features: {
          emailParsing: data.emailParsing,
          categorization: data.categorization,
          insights: data.insights,
          chat: data.chat,
        },
        isActive: data.isActive,
      });
      return response.data;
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
      const response = await api.post<{ success: boolean; message: string; models?: string[] }>(
        '/ai/config/test',
      );
      return response.data;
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
          <h1 className="text-3xl font-bold">AI Configuration</h1>
          <p className="text-muted-foreground mt-2">
            Configure your AI provider for email parsing, categorization, and insights
          </p>
        </div>

        <ConfigurableForm
          config={configWithData}
          onSubmit={onSubmit}
          submitLabel="Save Configuration"
          showCancel={false}
        >
          <div className="flex space-x-4 pt-4">
            <Button type="submit" disabled={updateConfigMutation.isPending} className="flex-1">
              {updateConfigMutation.isPending ? 'Saving...' : 'Save Configuration'}
            </Button>

            <Button
              type="button"
              onClick={() => testConfigMutation.mutate()}
              disabled={testConfigMutation.isPending}
              variant="outline"
              className="flex-1"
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
