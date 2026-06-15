import React from 'react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Report,
  CreateReportDto,
  UpdateReportDto,
  ReportType,
  ReportDataSource,
  ReportMetric,
  ReportGroupBy,
} from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/design-system/Card';
import { Button } from '@/components/ui/button';
import { Input } from '@/design-system/Input';
import { Label } from '@/design-system/Label';
import { Textarea } from '@/design-system/Textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/design-system/Select';
import { Checkbox } from '@/design-system/Checkbox';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/design-system/Popover';
import { format } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const reportSchema = z.object({
  name: z.string().min(1, 'Report name is required'),
  description: z.string().optional(),
  type: z.nativeEnum(ReportType),
  config: z.object({
    dataSources: z.array(z.nativeEnum(ReportDataSource)).optional(),
    metrics: z.array(z.nativeEnum(ReportMetric)).optional(),
    groupBy: z.array(z.nativeEnum(ReportGroupBy)).optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
    includeCharts: z.boolean().optional(),
    filters: z.record(z.any()).optional(),
  }),
});

type ReportFormData = z.infer<typeof reportSchema>;

interface ReportBuilderProps {
  report?: Report;
  onSave: (data: CreateReportDto | UpdateReportDto) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export default function ReportBuilder({ report, onSave, onCancel, isLoading }: ReportBuilderProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ReportFormData>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      name: report?.name || '',
      description: report?.description || '',
      type: report?.type || ReportType.CUSTOM,
      config: report?.config || {
        dataSources: [ReportDataSource.TRANSACTIONS],
        metrics: [ReportMetric.SUM],
        filters: {},
        includeCharts: true,
      },
    },
  });

  const [startDate, setStartDate] = React.useState<Date>();
  const [endDate, setEndDate] = React.useState<Date>();

  const config = watch('config');

  useEffect(() => {
    if (report?.config.filters?.dateRange) {
      setStartDate(new Date(report.config.filters.dateRange.start));
      setEndDate(new Date(report.config.filters.dateRange.end));
    }
  }, [report]);

  const onSubmit = (data: ReportFormData) => {
    const submitData: CreateReportDto = {
      name: data.name,
      description: data.description,
      type: data.type,
      config: {
        dataSources: data.config.dataSources ?? [],
        metrics: data.config.metrics ?? [],
        filters: {
          ...data.config.filters,
          dateRange:
            startDate && endDate
              ? {
                  start: startDate.toISOString(),
                  end: endDate.toISOString(),
                }
              : undefined,
        },
        groupBy: data.config.groupBy,
        sortOrder: data.config.sortOrder,
        includeCharts: data.config.includeCharts,
      },
    };
    onSave(submitData);
  };

  const toggleDataSource = (source: ReportDataSource) => {
    const current = config.dataSources || [];
    const updated = current.includes(source)
      ? current.filter((s) => s !== source)
      : [...current, source];
    setValue('config.dataSources', updated);
  };

  const toggleMetric = (metric: ReportMetric) => {
    const current = config.metrics || [];
    const updated = current.includes(metric)
      ? current.filter((m) => m !== metric)
      : [...current, metric];
    setValue('config.metrics', updated);
  };

  const toggleGroupBy = (groupBy: ReportGroupBy) => {
    const current = config.groupBy || [];
    const updated = current.includes(groupBy)
      ? current.filter((g) => g !== groupBy)
      : [...current, groupBy];
    setValue('config.groupBy', updated);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Report Details</CardTitle>
          <CardDescription>Basic information about your report</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Report Name</Label>
            <Input id="name" {...register('name')} required />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" {...register('description')} rows={3} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="type">Report Type</Label>
            <Select
              value={watch('type')}
              onValueChange={(value) => setValue('type', value as ReportType)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.values(ReportType).map((type) => (
                  <SelectItem key={type} value={type}>
                    {type
                      .split('_')
                      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                      .join(' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Data Sources</CardTitle>
          <CardDescription>Select the data sources for your report</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Object.values(ReportDataSource).map((source) => (
              <div key={source} className="flex items-center space-x-2">
                <Checkbox
                  id={source}
                  checked={config.dataSources?.includes(source)}
                  onCheckedChange={() => toggleDataSource(source)}
                />
                <Label htmlFor={source} className="font-normal cursor-pointer">
                  {source.charAt(0).toUpperCase() + source.slice(1).replace('_', ' ')}
                </Label>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Metrics</CardTitle>
          <CardDescription>Choose metrics to calculate</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Object.values(ReportMetric).map((metric) => (
              <div key={metric} className="flex items-center space-x-2">
                <Checkbox
                  id={metric}
                  checked={config.metrics?.includes(metric)}
                  onCheckedChange={() => toggleMetric(metric)}
                />
                <Label htmlFor={metric} className="font-normal cursor-pointer">
                  {metric.charAt(0).toUpperCase() + metric.slice(1)}
                </Label>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
          <CardDescription>Apply filters to your report data</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Date Range</Label>
            <div className="flex gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-full justify-start text-left font-normal',
                      !startDate && 'text-muted-foreground',
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {startDate ? format(startDate, 'PPP') : 'Start date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={(date) => setStartDate(date as Date | undefined)}
                  />
                </PopoverContent>
              </Popover>

              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-full justify-start text-left font-normal',
                      !endDate && 'text-muted-foreground',
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {endDate ? format(endDate, 'PPP') : 'End date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={(date) => setEndDate(date as Date | undefined)}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Grouping & Sorting</CardTitle>
          <CardDescription>Organize your report data</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Group By</Label>
            <div className="space-y-3">
              {Object.values(ReportGroupBy).map((groupBy) => (
                <div key={groupBy} className="flex items-center space-x-2">
                  <Checkbox
                    id={`group-${groupBy}`}
                    checked={config.groupBy?.includes(groupBy)}
                    onCheckedChange={() => toggleGroupBy(groupBy)}
                  />
                  <Label htmlFor={`group-${groupBy}`} className="font-normal cursor-pointer">
                    {groupBy.charAt(0).toUpperCase() + groupBy.slice(1)}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sortOrder">Sort Order</Label>
            <Select
              value={config.sortOrder || 'desc'}
              onValueChange={(value) => setValue('config.sortOrder', value as 'asc' | 'desc')}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="asc">Ascending</SelectItem>
                <SelectItem value="desc">Descending</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="includeCharts"
              checked={config.includeCharts}
              onCheckedChange={(checked) => setValue('config.includeCharts', !!checked)}
            />
            <Label htmlFor="includeCharts" className="font-normal cursor-pointer">
              Include charts and visualizations
            </Label>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Saving...' : report ? 'Update Report' : 'Create Report'}
        </Button>
      </div>
    </form>
  );
}
