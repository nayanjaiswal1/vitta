import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ReportSchedule, ReportScheduleFrequency } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/design-system/Card';
import { Label } from '@/design-system/Label';
import { Input } from '@/design-system/Input';
import { Switch } from '@/design-system/Switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/design-system/Select';
import { Calendar, Clock } from 'lucide-react';

const scheduleSchema = z.object({
  enabled: z.boolean(),
  frequency: z.nativeEnum(ReportScheduleFrequency),
  dayOfWeek: z.number().optional(),
  dayOfMonth: z.number().optional(),
  time: z.string(),
  emailRecipients: z.string(),
});

type ScheduleFormData = z.infer<typeof scheduleSchema>;

interface ReportSchedulerProps {
  schedule?: ReportSchedule;
  onChange: (schedule: ReportSchedule) => void;
}

const daysOfWeek = [
  { value: 0, label: 'Sunday' },
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
];

export default function ReportScheduler({ schedule, onChange }: ReportSchedulerProps) {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ScheduleFormData>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: {
      enabled: schedule?.enabled ?? false,
      frequency: schedule?.frequency ?? ReportScheduleFrequency.MONTHLY,
      dayOfWeek: schedule?.dayOfWeek ?? 1,
      dayOfMonth: schedule?.dayOfMonth ?? 1,
      time: schedule?.time ?? '09:00',
      emailRecipients: schedule?.emailRecipients?.join(', ') ?? '',
    },
  });

  const [enabled, frequency, dayOfWeek, dayOfMonth, time, emailRecipients] = watch([
    'enabled',
    'frequency',
    'dayOfWeek',
    'dayOfMonth',
    'time',
    'emailRecipients',
  ]);

  useEffect(() => {
    const newSchedule: ReportSchedule = {
      enabled,
      frequency,
      dayOfWeek: frequency === ReportScheduleFrequency.WEEKLY ? dayOfWeek : undefined,
      dayOfMonth: frequency === ReportScheduleFrequency.MONTHLY ? dayOfMonth : undefined,
      time,
      emailRecipients: emailRecipients
        .split(',')
        .map((e) => e.trim())
        .filter((e) => e),
    };
    onChange(newSchedule);
  }, [enabled, frequency, dayOfWeek, dayOfMonth, time, emailRecipients, onChange]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Report Schedule
        </CardTitle>
        <CardDescription>
          Automatically generate and email this report on a recurring basis
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="schedule-enabled" className="text-base">
              Enable Schedule
            </Label>
            <p className="text-sm text-muted-foreground">Turn on automatic report generation</p>
          </div>
          <Switch
            id="schedule-enabled"
            checked={enabled}
            onCheckedChange={(checked) => setValue('enabled', checked)}
          />
        </div>

        {enabled && (
          <>
            <div className="space-y-2">
              <Label htmlFor="frequency">Frequency</Label>
              <Select
                value={frequency}
                onValueChange={(value) => setValue('frequency', value as ReportScheduleFrequency)}
              >
                <SelectTrigger id="frequency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ReportScheduleFrequency.DAILY}>Daily</SelectItem>
                  <SelectItem value={ReportScheduleFrequency.WEEKLY}>Weekly</SelectItem>
                  <SelectItem value={ReportScheduleFrequency.MONTHLY}>Monthly</SelectItem>
                  <SelectItem value={ReportScheduleFrequency.QUARTERLY}>Quarterly</SelectItem>
                  <SelectItem value={ReportScheduleFrequency.YEARLY}>Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {frequency === ReportScheduleFrequency.WEEKLY && (
              <div className="space-y-2">
                <Label htmlFor="dayOfWeek">Day of Week</Label>
                <Select
                  value={dayOfWeek?.toString() ?? '1'}
                  onValueChange={(value) => setValue('dayOfWeek', parseInt(value))}
                >
                  <SelectTrigger id="dayOfWeek">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {daysOfWeek.map((day) => (
                      <SelectItem key={day.value} value={day.value.toString()}>
                        {day.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {frequency === ReportScheduleFrequency.MONTHLY && (
              <div className="space-y-2">
                <Label htmlFor="dayOfMonth">Day of Month</Label>
                <Select
                  value={dayOfMonth?.toString() ?? '1'}
                  onValueChange={(value) => setValue('dayOfMonth', parseInt(value))}
                >
                  <SelectTrigger id="dayOfMonth">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[...Array(28)].map((_, i) => (
                      <SelectItem key={i + 1} value={(i + 1).toString()}>
                        {i + 1}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground">
                  Maximum day is 28 to ensure validity across all months
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="time" className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Time
              </Label>
              <Input id="time" type="time" {...register('time')} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="emailRecipients">Email Recipients</Label>
              <Input
                id="emailRecipients"
                type="text"
                placeholder="email1@example.com, email2@example.com"
                {...register('emailRecipients')}
              />
              {errors.emailRecipients && (
                <p className="text-sm text-destructive">{errors.emailRecipients.message}</p>
              )}
              <p className="text-sm text-muted-foreground">
                Separate multiple email addresses with commas
              </p>
            </div>

            {schedule?.lastRun && (
              <div className="pt-4 border-t">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Last Run:</span>
                    <span className="font-medium">
                      {new Date(schedule.lastRun).toLocaleString()}
                    </span>
                  </div>
                  {schedule.nextRun && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Next Run:</span>
                      <span className="font-medium">
                        {new Date(schedule.nextRun).toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
