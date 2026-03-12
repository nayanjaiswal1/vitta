import React, { useState, useEffect } from 'react';
import { X, History, Download } from 'lucide-react';
import { Modal } from '@/design-system/Modal';
import { auditApi } from '@services/api';
import { AuditTrail } from '@components/audit/AuditTrail';
import { useCurrency } from '@/hooks/useCurrency';

interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: string;
  date: string;
  category?: {
    id: string;
    name: string;
  };
  account?: {
    id: string;
    name: string;
  };
}

interface TransactionHistoryModalProps {
  transaction: Transaction;
  isOpen: boolean;
  onClose: () => void;
}

export const TransactionHistoryModal: React.FC<TransactionHistoryModalProps> = ({
  transaction,
  isOpen,
  onClose,
}) => {
  const { symbol } = useCurrency();
  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <History className="w-5 h-5 text-primary" />
          </div>
          <div>
            <div className="text-lg font-semibold text-foreground">Transaction History</div>
            <div className="text-sm text-muted-foreground mt-1 font-normal">
              {transaction.description || 'Untitled Transaction'}
            </div>
          </div>
        </div>
      }
      size="3xl"
      footer={
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-foreground bg-white border border-border rounded-lg hover:bg-muted transition-colors"
        >
          Close
        </button>
      }
    >
      {/* Transaction Summary */}
      <div className="-mx-5 px-5 py-4 bg-muted border-b border-border">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Current Amount</p>
            <p className="text-lg font-semibold text-foreground">
              {symbol()}
              {transaction.amount.toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Type</p>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                transaction.type === 'income'
                  ? 'bg-success/10 text-success'
                  : 'bg-danger/10 text-danger'
              }`}
            >
              {transaction.type}
            </span>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Category</p>
            <p className="text-sm font-medium text-foreground">
              {transaction.category?.name || 'Uncategorized'}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Account</p>
            <p className="text-sm font-medium text-foreground">
              {transaction.account?.name || 'Unknown'}
            </p>
          </div>
        </div>
      </div>

      {/* Audit Trail */}
      <div className="py-6">
        <AuditTrail
          entityType="Transaction"
          entityId={transaction.id}
          showExport={true}
          maxHeight="none"
        />
      </div>
    </Modal>
  );
};

export default TransactionHistoryModal;
