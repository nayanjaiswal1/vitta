import { useForm } from 'react-hook-form';
import { Check, X, CheckCircle2 } from 'lucide-react';
import { extractedDataConfig, ExtractedDataFormData } from '@/form-config/extractedData.config';
import { HStack } from '@/components/ui/Stack';
import { ConfigurableForm } from '@/components/form/ConfigurableForm';
import { HStack } from '@/components/ui/Stack';

export interface ExtractedData {
  merchantName: string | null;
  amount: number;
  date: string | null;
  category: string;
  categoryId: string | null;
  description: string;
  confidence: 'high' | 'medium' | 'low' | number;
  type?: string;
  items?: string[];
  paymentMethod?: string | null;
}

interface ExtractedDataCardProps {
  data: ExtractedData;
  onConfirm: (data: ExtractedData) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

export default function ExtractedDataCard({
  data,
  onConfirm,
  onCancel,
  isSubmitting,
}: ExtractedDataCardProps) {
  const { reset } = useForm<ExtractedDataFormData>({
    defaultValues: {
      merchantName: data.merchantName || '',
      amount: data.amount,
      date: data.date || '',
      category: data.category,
      description: data.description,
    },
  });

  const onFormSubmit = (formData: ExtractedDataFormData) => {
    onConfirm({
      ...data,
      merchantName: formData.merchantName,
      amount: formData.amount || 0,
      date: formData.date,
      category: formData.category || '',
      description: formData.description || '',
    });
  };

  const handleCancel = () => {
    reset();
    onCancel();
  };

  const getConfidenceBadge = (confidence: string | number) => {
    const confidenceStr =
      typeof confidence === 'number'
        ? confidence > 70
          ? 'high'
          : confidence > 40
            ? 'medium'
            : 'low'
        : confidence;
    const colors = {
      high: 'bg-success/10 text-success',
      medium: 'bg-warning/10 text-warning',
      low: 'bg-error/10 text-error',
    };
    return colors[confidenceStr as keyof typeof colors] || colors.medium;
  };

  return (
    <div className="rounded-lg border-2 border-primary/20 bg-primary/10 p-4">
      {/* Header */}
      <div className="mb-3 flex items-start justify-between">
        <div className={cn("flex items-center gap-2")}>
          <CheckCircle2 className="h-5 w-5 text-primary" />
          <h3 className="font-semibold text-primary">Data Extracted</h3>
        </div>
        <div className={cn("flex items-center gap-2")}>
          <span
            className={`rounded-full px-2 py-1 text-xs font-medium ${getConfidenceBadge(data.confidence)}`}
          >
            {data.confidence} confidence
          </span>
        </div>
      </div>

      <ConfigurableForm
        config={extractedDataConfig}
        onSubmit={onFormSubmit}
        isLoading={isSubmitting}
        submitLabel="Confirm"
        cancelLabel="Cancel"
        onCancel={handleCancel}
        showCancel={true}
      />
    </div>
  );
}
