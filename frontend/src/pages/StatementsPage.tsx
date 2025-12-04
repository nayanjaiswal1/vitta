import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  FileText,
  Download,
  Eye,
  RefreshCw,
  Filter,
  Search,
  Calendar,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  MoreVertical,
  Trash2,
} from 'lucide-react';
import { format } from 'date-fns';
import { apiClient } from '@/services/api';
import { useToast } from '@/hooks/use-toast';

interface StatementHistoryItem {
  id: string;
  fileName: string;
  originalFileName: string;
  fileSize: number;
  provider: string;
  status: string;
  subscriptionTier: string;
  createdAt: string;
  responses?: Array<{
    id: string;
    provider: string;
    extractedData: {
      transactions?: any[];
      accountNumber?: string;
      bankName?: string;
      openingBalance?: number;
      closingBalance?: number;
      statementPeriod?: {
        from: string;
        to: string;
      };
    };
    confidence: number;
    processingTimeMs: number;
    tokensUsed?: number;
    cost?: number;
  }>;
}

export function StatementsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('date-desc');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [statementToDelete, setStatementToDelete] = useState<string | null>(null);
  const [deleteTransactions, setDeleteTransactions] = useState(false);

  // Fetch statements history
  const { data: statementsData, isLoading, refetch } = useQuery({
    queryKey: ['statements-history'],
    queryFn: async () => {
      const response = await apiClient.get('/document-processing/history');
      return response.data.data as StatementHistoryItem[];
    },
  });

  const statements = statementsData || [];

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiClient.delete(
        `/document-processing/${id}?deleteTransactions=${deleteTransactions}`
      );
      return response.data;
    },
    onSuccess: (data) => {
      toast({
        title: 'Statement Deleted',
        description: `Statement deleted successfully. ${data.data.deletedTransactionsCount} transactions removed.`,
      });
      queryClient.invalidateQueries({ queryKey: ['statements-history'] });
      setDeleteDialogOpen(false);
      setStatementToDelete(null);
      setDeleteTransactions(false);
    },
    onError: (error: any) => {
      toast({
        title: 'Delete Failed',
        description: error.response?.data?.message || 'Failed to delete statement',
        variant: 'destructive',
      });
    },
  });

  const handleDeleteClick = (statementId: string) => {
    setStatementToDelete(statementId);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (statementToDelete) {
      deleteMutation.mutate(statementToDelete);
    }
  };

  // Filter and sort statements
  const filteredStatements = statements
    .filter((stmt) => {
      // Search filter
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch =
        !searchTerm ||
        stmt.originalFileName.toLowerCase().includes(searchLower) ||
        stmt.responses?.[0]?.extractedData?.bankName?.toLowerCase().includes(searchLower) ||
        stmt.responses?.[0]?.extractedData?.accountNumber?.toLowerCase().includes(searchLower);

      // Status filter
      const matchesStatus = statusFilter === 'all' || stmt.status === statusFilter;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'date-desc':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'date-asc':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'name-asc':
          return a.originalFileName.localeCompare(b.originalFileName);
        case 'name-desc':
          return b.originalFileName.localeCompare(a.originalFileName);
        default:
          return 0;
      }
    });

  const getStatusBadge = (status: string) => {
    switch (status.toUpperCase()) {
      case 'COMPLETED':
        return (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Completed
          </Badge>
        );
      case 'FAILED':
        return (
          <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
            <XCircle className="h-3 w-3 mr-1" />
            Failed
          </Badge>
        );
      case 'PROCESSING':
        return (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
            Processing
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">
            {status}
          </Badge>
        );
    }
  };

  const getMethodBadge = (method?: string) => {
    if (!method) return null;

    const colors = {
      ai: 'bg-purple-50 text-purple-700 border-purple-200',
      regex: 'bg-blue-50 text-blue-700 border-blue-200',
      hybrid: 'bg-green-50 text-green-700 border-green-200',
    };

    return (
      <Badge variant="outline" className={colors[method.toLowerCase()] || ''}>
        {method.toUpperCase()}
      </Badge>
    );
  };

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Statement History</h1>
          <p className="text-muted-foreground">
            View and manage all your uploaded bank statements
          </p>
        </div>
        <Button onClick={() => refetch()} variant="outline">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div className="space-y-2">
              <Label htmlFor="search">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="File name, bank, account..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            {/* Status Filter */}
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="FAILED">Failed</SelectItem>
                  <SelectItem value="PROCESSING">Processing</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Sort */}
            <div className="space-y-2">
              <Label htmlFor="sort">Sort By</Label>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger id="sort">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date-desc">Date (Newest First)</SelectItem>
                  <SelectItem value="date-asc">Date (Oldest First)</SelectItem>
                  <SelectItem value="name-asc">Name (A-Z)</SelectItem>
                  <SelectItem value="name-desc">Name (Z-A)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Statements Table */}
      <Card>
        <CardHeader>
          <CardTitle>Statements ({filteredStatements.length})</CardTitle>
          <CardDescription>
            All uploaded statements with processing details
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : filteredStatements.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium">No statements found</p>
              <p className="text-sm">Try adjusting your filters or upload a new statement</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>File Name</TableHead>
                    <TableHead>Bank / Account</TableHead>
                    <TableHead>Transactions</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Confidence</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStatements.map((statement) => {
                    const response = statement.responses?.[0];
                    const extractedData = response?.extractedData;

                    return (
                      <TableRow key={statement.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <p className="font-medium text-sm">
                                {statement.originalFileName}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {(statement.fileSize / 1024).toFixed(1)} KB
                              </p>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell>
                          {extractedData?.bankName || extractedData?.accountNumber ? (
                            <div>
                              <p className="font-medium text-sm">
                                {extractedData.bankName || 'Unknown Bank'}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {extractedData.accountNumber || 'No account number'}
                              </p>
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-sm">-</span>
                          )}
                        </TableCell>

                        <TableCell>
                          {extractedData?.transactions ? (
                            <div className="flex items-center gap-1">
                              <TrendingUp className="h-3 w-3 text-muted-foreground" />
                              <span className="font-medium">
                                {extractedData.transactions.length}
                              </span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>

                        <TableCell>
                          {getMethodBadge(response?.provider || statement.provider)}
                        </TableCell>

                        <TableCell>
                          {response?.confidence !== undefined ? (
                            <div className="flex items-center gap-1">
                              <div
                                className={`h-2 w-16 rounded-full bg-gray-200 overflow-hidden`}
                              >
                                <div
                                  className={`h-full ${
                                    response.confidence >= 80
                                      ? 'bg-green-500'
                                      : response.confidence >= 60
                                      ? 'bg-yellow-500'
                                      : 'bg-red-500'
                                  }`}
                                  style={{ width: `${response.confidence}%` }}
                                />
                              </div>
                              <span className="text-xs">{response.confidence}%</span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>

                        <TableCell>{getStatusBadge(statement.status)}</TableCell>

                        <TableCell>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {format(new Date(statement.createdAt), 'MMM dd, yyyy')}
                          </div>
                        </TableCell>

                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => {
                                  window.location.href = `/statements/${statement.id}`;
                                }}
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                View Details
                              </DropdownMenuItem>
                              {statement.status === 'COMPLETED' && (
                                <DropdownMenuItem>
                                  <Download className="h-4 w-4 mr-2" />
                                  Download
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-red-600 focus:text-red-600"
                                onClick={() => handleDeleteClick(statement.id)}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Statement</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this statement? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4 space-y-4">
            <div className="flex items-start gap-3 p-3 rounded-lg bg-orange-50 border border-orange-200">
              <AlertTriangle className="h-5 w-5 text-orange-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-orange-900">
                  Delete associated transactions?
                </p>
                <p className="text-xs text-orange-700 mt-1">
                  If you've already imported transactions from this statement, you can choose to delete them as well.
                </p>
                <div className="flex items-center gap-2 mt-3">
                  <input
                    type="checkbox"
                    id="deleteTransactionsCheckbox"
                    checked={deleteTransactions}
                    onChange={(e) => setDeleteTransactions(e.target.checked)}
                    className="rounded border-orange-300"
                  />
                  <label htmlFor="deleteTransactionsCheckbox" className="text-sm text-orange-900 cursor-pointer">
                    Also delete all imported transactions
                  </label>
                </div>
              </div>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setDeleteTransactions(false);
                setStatementToDelete(null);
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={deleteMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteMutation.isPending ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Statement
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
