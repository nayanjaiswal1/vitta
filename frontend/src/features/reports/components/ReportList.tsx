import { Report } from '../types';
import ReportCard from './ReportCard';
import { QueryBoundary } from '@/design-system';

interface ReportListProps {
  reports: Report[];
  isLoading: boolean;
  onGenerate: (report: Report) => void;
  onEdit: (report: Report) => void;
  onDuplicate: (report: Report) => void;
  onDelete: (report: Report) => void;
  onToggleFavorite: (report: Report) => void;
  onViewGenerated: (report: Report) => void;
  onPreview: (report: Report) => void;
}

export default function ReportList({
  reports,
  isLoading,
  onGenerate,
  onEdit,
  onDuplicate,
  onDelete,
  onToggleFavorite,
  onViewGenerated,
  onPreview,
}: ReportListProps) {
  return (
    <QueryBoundary
      isLoading={isLoading}
      data={reports}
      loadingFallback={
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-64 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      }
      empty={{
        title: 'No reports found',
        description: 'Create a new report or use a template to get started',
      }}
    >
      {(list) => (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map((report) => (
            <ReportCard
              key={report.id}
              report={report}
              onGenerate={onGenerate}
              onEdit={onEdit}
              onDuplicate={onDuplicate}
              onDelete={onDelete}
              onToggleFavorite={onToggleFavorite}
              onViewGenerated={onViewGenerated}
              onPreview={onPreview}
            />
          ))}
        </div>
      )}
    </QueryBoundary>
  );
}
