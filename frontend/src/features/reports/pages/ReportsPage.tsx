import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useReports, useGeneratedReports } from '../hooks/useReports';
import { Report, ReportFormat, CreateReportDto, UpdateReportDto } from '../types';
import { Button } from '@/design-system/Button';
import { Input } from '@/design-system/Input';
import { Modal } from '@/design-system/Modal';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/design-system/Select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/design-system/AlertDialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/design-system/Tabs';
import { Badge } from '@/design-system/Badge';
import ReportList from '../components/ReportList';
import ReportBuilder from '../components/ReportBuilder';
import ReportTemplates from '../components/ReportTemplates';
import ReportPreview from '../components/ReportPreview';
import { Plus, Search, Star, FileText, Download, Trash2, Eye } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';
import { PageHeader } from '@/components/ui/PageHeader';
import { reportsApi } from '@services/api';

export default function ReportsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'favorites'>('all');
  const [showBuilder, setShowBuilder] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showGeneratedReports, setShowGeneratedReports] = useState(false);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [selectedFormat, setSelectedFormat] = useState<ReportFormat>(ReportFormat.PDF);

  const queryClient = useQueryClient();

  const {
    reports,
    isLoading,
    createReport,
    updateReport,
    deleteReport,
    duplicateReport,
    toggleFavorite,
    isCreating,
    isUpdating,
  } = useReports({
    search: searchQuery,
    isFavorite: filterType === 'favorites' ? true : undefined,
  });

  const { generatedReports, downloadReport, deleteGeneratedReport } = useGeneratedReports(
    selectedReport?.id || '',
  );

  const generateMutation = useMutation({
    mutationFn: ({ reportId, format }: { reportId: string; format: ReportFormat }) =>
      reportsApi.generateReport(reportId, { format }),
    onSuccess: () => {
      toast.success('Report generation started');
      queryClient.invalidateQueries({ queryKey: ['generated-reports'] });
      setShowGenerateDialog(false);
      setShowGeneratedReports(true);
    },
    onError: (error: any) => {
      const errorMessage =
        error.response?.data?.message || error.message || 'Failed to generate report';
      toast.error(errorMessage);
    },
  });

  const handleCreateReport = (data: CreateReportDto) => {
    createReport(data, {
      onSuccess: () => {
        setShowBuilder(false);
        setSelectedReport(null);
      },
    });
  };

  const handleUpdateReport = (data: UpdateReportDto) => {
    if (selectedReport) {
      updateReport(
        { id: selectedReport.id, data },
        {
          onSuccess: () => {
            setShowBuilder(false);
            setSelectedReport(null);
          },
        },
      );
    }
  };

  const handleGenerate = (report: Report) => {
    setSelectedReport(report);
    setShowGenerateDialog(true);
  };

  const confirmGenerate = () => {
    if (selectedReport) {
      generateMutation.mutate({ reportId: selectedReport.id, format: selectedFormat });
    }
  };

  const handleEdit = (report: Report) => {
    setSelectedReport(report);
    setShowBuilder(true);
  };

  const handleDuplicate = (report: Report) => {
    duplicateReport(report.id);
  };

  const handleDelete = (report: Report) => {
    setSelectedReport(report);
    setShowDeleteDialog(true);
  };

  const confirmDelete = () => {
    if (selectedReport) {
      deleteReport(selectedReport.id);
      setShowDeleteDialog(false);
      setSelectedReport(null);
    }
  };

  const handleToggleFavorite = (report: Report) => {
    toggleFavorite(report.id);
  };

  const handleViewGenerated = (report: Report) => {
    setSelectedReport(report);
    setShowGeneratedReports(true);
  };

  const handlePreview = (report: Report) => {
    setSelectedReport(report);
    setShowPreview(true);
  };

  return (
    <div className="space-y-6">
      {/* Page Header with Search and Buttons */}
      <PageHeader
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Reports' }]}
        showSearch={true}
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search reports..."
        buttons={[
          {
            label: filterType === 'all' ? 'All Reports' : 'Favorites',
            icon: filterType === 'favorites' ? Star : FileText,
            onClick: () => setFilterType(filterType === 'all' ? 'favorites' : 'all'),
            variant: 'outline' as const,
          },
          {
            label: 'Templates',
            icon: FileText,
            onClick: () => setShowTemplates(true),
            variant: 'outline' as const,
          },
          {
            label: 'Create Report',
            icon: Plus,
            onClick: () => setShowBuilder(true),
            variant: 'primary' as const,
          },
        ]}
      />

      <ReportList
        reports={reports}
        isLoading={isLoading}
        onGenerate={handleGenerate}
        onEdit={handleEdit}
        onDuplicate={handleDuplicate}
        onDelete={handleDelete}
        onToggleFavorite={handleToggleFavorite}
        onViewGenerated={handleViewGenerated}
      />

      {/* Report Builder Dialog */}
      <Modal
        isOpen={showBuilder}
        onClose={() => setShowBuilder(false)}
        title={selectedReport ? 'Edit Report' : 'Create New Report'}
        description="Configure your report settings and filters"
        size="4xl"
      >
        <ReportBuilder
          report={selectedReport || undefined}
          onSave={selectedReport ? handleUpdateReport : handleCreateReport}
          onCancel={() => {
            setShowBuilder(false);
            setSelectedReport(null);
          }}
          isLoading={isCreating || isUpdating}
        />
      </Modal>

      {/* Templates Dialog */}
      <Modal
        isOpen={showTemplates}
        onClose={() => setShowTemplates(false)}
        title="Report Templates"
        description="Choose from pre-built report templates to get started quickly"
        size="6xl"
      >
        <ReportTemplates onClose={() => setShowTemplates(false)} />
      </Modal>

      {/* Preview Dialog */}
      <Modal
        isOpen={showPreview}
        onClose={() => setShowPreview(false)}
        title="Report Preview"
        description={selectedReport?.name}
        size="6xl"
      >
        {selectedReport && <ReportPreview reportId={selectedReport.id} />}
      </Modal>

      {/* Generate Report Dialog */}
      <Modal
        isOpen={showGenerateDialog}
        onClose={() => setShowGenerateDialog(false)}
        title="Generate Report"
        description={`Choose the export format for ${selectedReport?.name}`}
        footer={
          <div className="flex justify-end gap-2 w-full">
            <Button variant="outline" onClick={() => setShowGenerateDialog(false)}>
              Cancel
            </Button>
            <Button onClick={confirmGenerate} disabled={generateMutation.isPending}>
              {generateMutation.isPending ? 'Generating...' : 'Generate'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Export Format</label>
            <Select
              value={selectedFormat}
              onValueChange={(value) => setSelectedFormat(value as ReportFormat)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ReportFormat.PDF}>PDF</SelectItem>
                <SelectItem value={ReportFormat.EXCEL}>Excel</SelectItem>
                <SelectItem value={ReportFormat.CSV}>CSV</SelectItem>
                <SelectItem value={ReportFormat.JSON}>JSON</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Modal>

      {/* Generated Reports Dialog */}
      <Modal
        isOpen={showGeneratedReports}
        onClose={() => setShowGeneratedReports(false)}
        title="Generated Reports"
        description={`View and download previously generated reports for ${selectedReport?.name}`}
        size="4xl"
      >
        <div className="space-y-4 overflow-y-auto max-h-[60vh]">
          {generatedReports.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No generated reports yet</div>
          ) : (
            generatedReports.map((genReport) => (
              <div
                key={genReport.id}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{genReport.fileName}</p>
                    <Badge
                      variant={
                        genReport.status === 'completed'
                          ? 'default'
                          : genReport.status === 'failed'
                            ? 'destructive'
                            : 'secondary'
                      }
                    >
                      {genReport.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    Generated {format(new Date(genReport.createdAt), 'PPp')}
                    {genReport.fileSize && <> · {(genReport.fileSize / 1024).toFixed(2)} KB</>}
                  </p>
                </div>
                <div className="flex gap-2">
                  {genReport.status === 'completed' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => downloadReport(genReport.id, genReport.fileName || 'report')}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => deleteGeneratedReport(genReport.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Report</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{selectedReport?.name}"? This action cannot be undone
              and will also delete all generated reports.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
