import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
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
  FileText,
  Upload,
  Eye,
  RefreshCw,
  Search,
  Calendar,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react';
import { format } from 'date-fns';
import { apiClient } from '@/services/api';
import { StatementUpload } from '@/components/statements/StatementUpload';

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

interface Account {
  id: string;
  name: string;
  accountNumber?: string;
  bankName?: string;
  type: string;
  balance: number;
}

export function AccountStatementsPage() {
  const { accountId } = useParams<{ accountId: string }>();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('date-desc');
  const [showUpload, setShowUpload] = useState(false);

  // Fetch account details
  const { data: account, isLoading: accountLoading } = useQuery({
    queryKey: ['account', accountId],
    queryFn: async () => {
      const response = await apiClient.get(`/accounts/${accountId}`);
      return response.data as Account;
    },
    enabled: !!accountId,
  });

  // Fetch statements for this account
  const { data: statementsData, isLoading: statementsLoading, refetch } = useQuery({
    queryKey: ['account-statements', accountId],
    queryFn: async () => {
      const response = await apiClient.get('/document-processing/history', {
        params: { accountId },
      });
      console.log('[AccountStatementsPage] Fetched statements:', response.data);
      return response.data.data as StatementHistoryItem[];
    },
    enabled: !!accountId,
    staleTime: 0, // Always fetch fresh data
  });

  const statements = statementsData || [];

  console.log('[AccountStatementsPage] statements:', statements);
  console.log('[AccountStatementsPage] statements.length:', statements.length);

  // Filter and sort statements
  const filteredStatements = statements
    .filter((stmt) => {
      // Search filter
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch =
        !searchTerm ||
        stmt.originalFileName.toLowerCase().includes(searchLower) ||
        stmt.responses?.[0]?.extractedData?.bankName?.toLowerCase().includes(searchLower);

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
      case 'ACTIVE':
      case 'WAITING':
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
      gemini: 'bg-purple-50 text-purple-700 border-purple-200',
      ai: 'bg-purple-50 text-purple-700 border-purple-200',
      regex: 'bg-blue-50 text-blue-700 border-blue-200',
      hybrid: 'bg-green-50 text-green-700 border-green-200',
      ocr_space: 'bg-orange-50 text-orange-700 border-orange-200',
    };

    const methodLower = method.toLowerCase();
    return (
      <Badge variant="outline" className={colors[methodLower] || ''}>
        {method.toUpperCase()}
      </Badge>
    );
  };

  if (accountLoading) {
    return (
      <div className="container mx-auto py-8 flex items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!account) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardContent className="py-8 text-center">
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-lg font-medium">Account not found</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/accounts')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Accounts
          </Button>
          <div>
            <h1 className="text-3xl font-bold">{account.name}</h1>
            <p className="text-muted-foreground">
              {account.bankName && `${account.bankName} • `}
              {account.accountNumber && `Account ${account.accountNumber} • `}
              {account.type}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => refetch()} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={() => setShowUpload(!showUpload)}>
            <Upload className="h-4 w-4 mr-2" />
            Upload Statement
          </Button>
        </div>
      </div>

      {/* Account Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Total Statements</CardDescription>
          </CardHeader>
          <CardContent className="pb-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-blue-600" />
              <span className="text-xl font-bold">{statements.length}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Completed</CardDescription>
          </CardHeader>
          <CardContent className="pb-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <span className="text-xl font-bold">
                {statements.filter((s) => s.status === 'COMPLETED').length}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Processing</CardDescription>
          </CardHeader>
          <CardContent className="pb-3">
            <div className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4 text-blue-600" />
              <span className="text-xl font-bold">
                {statements.filter((s) => s.status === 'PROCESSING').length}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Current Balance</CardDescription>
          </CardHeader>
          <CardContent className="pb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-600" />
              <span className="text-xl font-bold">${account.balance?.toFixed(2) || '0.00'}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Upload Section */}
      {showUpload && (
        <StatementUpload
          accountId={accountId!}
          accountName={account.name}
          onSuccess={() => {
            setShowUpload(false);
            refetch();
          }}
        />
      )}

      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Filters</CardTitle>
        </CardHeader>
        <CardContent className="pb-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Search */}
            <div className="space-y-1.5">
              <Label htmlFor="search" className="text-xs">Search</Label>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="File name, bank..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 h-9 text-sm"
                />
              </div>
            </div>

            {/* Status Filter */}
            <div className="space-y-1.5">
              <Label htmlFor="status" className="text-xs">Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger id="status" className="h-9 text-sm">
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
            <div className="space-y-1.5">
              <Label htmlFor="sort" className="text-xs">Sort By</Label>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger id="sort" className="h-9 text-sm">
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
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Statements ({filteredStatements.length})</CardTitle>
          <CardDescription className="text-xs">
            All statements uploaded for this account
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-4">
          {statementsLoading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : filteredStatements.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium mb-2">No statements found</p>
              <p className="text-sm mb-4">
                {statements.length === 0
                  ? 'Upload your first statement to get started'
                  : 'Try adjusting your filters'}
              </p>
              {statements.length === 0 && (
                <Button onClick={() => setShowUpload(true)}>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Statement
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>File Name</TableHead>
                    <TableHead>Statement Period</TableHead>
                    <TableHead>Transactions</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Confidence</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Uploaded</TableHead>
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
                          {extractedData?.statementPeriod ? (
                            <div className="text-sm">
                              <p className="font-medium">
                                {format(new Date(extractedData.statementPeriod.from), 'MMM dd')} -{' '}
                                {format(new Date(extractedData.statementPeriod.to), 'MMM dd, yyyy')}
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
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/statements/${statement.id}`)}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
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
    </div>
  );
}
