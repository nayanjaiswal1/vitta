import { Report } from '../types';
import { getFavoriteLabelForReport } from '../config/reportActionsConfig';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/design-system';
import { Button } from '@/components/ui/button';
import { Badge } from '@/design-system';
import { Eye, FileText, Star, Calendar, Play, Edit, Copy, Trash2, Download } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ConfigDrivenMenu, MenuActionItem } from '@/components/shared/ConfigDrivenMenu';

interface ReportCardProps {
  report: Report;
  onGenerate: (report: Report) => void;
  onEdit: (report: Report) => void;
  onDuplicate: (report: Report) => void;
  onDelete: (report: Report) => void;
  onToggleFavorite: (report: Report) => void;
  onViewGenerated: (report: Report) => void;
  onPreview: (report: Report) => void;
}

export default function ReportCard({
  report,
  onGenerate,
  onEdit,
  onDuplicate,
  onDelete,
  onToggleFavorite,
  onViewGenerated,
  onPreview,
}: ReportCardProps) {
  const getTypeLabel = (type: string) => {
    return type
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const getTypeBadgeColor = (type: string) => {
    const colors: Record<string, string> = {
      monthly_summary: 'bg-primary/10 text-primary',
      tax_report: 'bg-brand/10 text-brand',
      year_over_year: 'bg-success/10 text-success',
      month_over_month: 'bg-success/10 text-success',
      quarter_over_quarter: 'bg-success/10 text-success',
      budget_vs_actual: 'bg-warning/10 text-warning',
      category_spending: 'bg-warning/10 text-warning',
      investment_performance: 'bg-primary/10 text-primary',
      group_expense_settlement: 'bg-brand/10 text-brand',
      cash_flow: 'bg-primary/10 text-primary',
      net_worth: 'bg-success/10 text-success',
      profit_loss: 'bg-destructive/10 text-destructive',
      custom: 'bg-muted/10 text-muted-foreground',
    };
    return colors[type] || 'bg-muted/10 text-muted-foreground';
  };

  const menuActions: MenuActionItem[] = [
    {
      id: 'preview',
      icon: Eye,
      label: 'Preview',
      onClick: () => onPreview(report),
    },
    {
      id: 'generate',
      icon: Play,
      label: 'Generate Report',
      onClick: () => onGenerate(report),
    },
    {
      id: 'view-generated',
      icon: Download,
      label: 'View Generated',
      onClick: () => onViewGenerated(report),
      separator: 'after',
    },
    {
      id: 'edit',
      icon: Edit,
      label: 'Edit',
      onClick: () => onEdit(report),
    },
    {
      id: 'duplicate',
      icon: Copy,
      label: 'Duplicate',
      onClick: () => onDuplicate(report),
    },
    {
      id: 'toggle-favorite',
      icon: Star,
      label: getFavoriteLabelForReport(report.isFavorite),
      onClick: () => onToggleFavorite(report),
      separator: 'after',
    },
    {
      id: 'delete',
      icon: Trash2,
      label: 'Delete',
      onClick: () => onDelete(report),
      className: 'text-destructive focus:text-destructive focus:bg-destructive/10',
    },
  ];

  return (
    <Card className="hover:shadow-card transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg">{report.name}</CardTitle>
              {report.isFavorite && <Star className="h-4 w-4 fill-yellow-400 text-warning" />}
            </div>
            <CardDescription className="mt-1">{report.description}</CardDescription>
          </div>
          <ConfigDrivenMenu
            label="Actions"
            actions={menuActions}
            triggerAriaLabel={`Actions for ${report.name}`}
          />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge className={getTypeBadgeColor(report.kind)} variant="secondary">
              {getTypeLabel(report.kind)}
            </Badge>
            {report.schedule?.enabled && (
              <Badge variant="outline" className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Scheduled
              </Badge>
            )}
          </div>

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <div className="flex items-center gap-4">
              <span>Run count: {report.runCount}</span>
              {report.lastRunAt && (
                <span>
                  Last run: {formatDistanceToNow(new Date(report.lastRunAt), { addSuffix: true })}
                </span>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={() => onPreview(report)}
              variant="outline"
              className="flex-1"
              size="sm"
            >
              <Eye className="h-4 w-4 mr-2" />
              Preview
            </Button>
            <Button onClick={() => onGenerate(report)} className="flex-1" size="sm">
              <Play className="h-4 w-4 mr-2" />
              Download
            </Button>
            <Button
              onClick={() => onViewGenerated(report)}
              variant="outline"
              className="flex-1"
              size="sm"
            >
              <FileText className="h-4 w-4 mr-2" />
              History
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
