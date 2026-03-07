import React from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, ActivityIndicator, Button, Chip, Divider, Surface } from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTransaction, useDeleteTransaction } from '../../hooks/useData';
import api from '../../api';

const TYPE_COLORS: Record<string, string> = {
  income: '#10B981',
  expense: '#EF4444',
  transfer: '#6366F1',
  lend: '#F59E0B',
  borrow: '#8B5CF6',
  group: '#EC4899',
};

export const TransactionDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { id } = route.params;

  const { data: transaction, isLoading } = useTransaction(id);
  const deleteTransaction = useDeleteTransaction();
  const queryClient = useQueryClient();
  const recordSettlement = useMutation({
    mutationFn: (settlement: {
      fromParticipantId: string;
      toParticipantId: string;
      amount: number;
      note?: string;
      recordedAt?: string;
    }) => api.recordTransactionSettlement(id, settlement),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transaction', id] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });

  const handleDelete = () => {
    Alert.alert('Delete Transaction', 'Are you sure you want to delete this transaction?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteTransaction.mutate(id, {
            onSuccess: () => navigation.goBack(),
          });
        },
      },
    ]);
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!transaction) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Transaction not found.</Text>
      </View>
    );
  }

  const typeColor = TYPE_COLORS[transaction.type] || '#64748B';
  const amountPrefix = transaction.type === 'income' ? '+' : '-';
  const participants = transaction.collaboration?.participants || [];
  const activity = transaction.activity || [];
  const balanceSummary = transaction.collaboration?.balanceSummary;
  const settlementSuggestions = transaction.collaboration?.settlementSuggestions || [];
  const settlementRecords = transaction.collaboration?.settlementRecords || [];
  const participantNames = Object.fromEntries(
    participants.map((participant: any) => [participant.id, participant.displayName]),
  );

  const handleRecordSettlement = (suggestion: any) => {
    recordSettlement.mutate({
      ...suggestion,
      note: `Suggested settlement for ${transaction.description}`,
      recordedAt: new Date().toISOString(),
    });
  };

  return (
    <ScrollView style={styles.container}>
      <View style={[styles.hero, { backgroundColor: typeColor }]}>
        <Text style={styles.heroLabel}>
          {(transaction.scope || transaction.type).toUpperCase()}
        </Text>
        <Text style={styles.heroAmount}>
          {amountPrefix}
          {transaction.account?.currency || '$'}
          {Number(transaction.amount).toFixed(2)}
        </Text>
        <Text style={styles.heroDate}>
          {new Date(transaction.date).toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </Text>
      </View>

      <View style={styles.detailsCard}>
        <View style={styles.row}>
          <Text style={styles.label}>Status</Text>
          <Chip compact>{transaction.status || 'confirmed'}</Chip>
        </View>
        <Divider style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.label}>Scope</Text>
          <Chip compact>{transaction.scope || 'personal'}</Chip>
        </View>
        <Divider style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.label}>Merchant</Text>
          <Text style={styles.value}>
            {transaction.merchant || transaction.merchantName || '—'}
          </Text>
        </View>
        <Divider style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.label}>Description</Text>
          <Text style={styles.value}>{transaction.description || '—'}</Text>
        </View>
        <Divider style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.label}>Category</Text>
          {transaction.category ? (
            <Chip compact>{transaction.category.name}</Chip>
          ) : (
            <Text style={styles.valueMuted}>Uncategorized</Text>
          )}
        </View>
        <Divider style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.label}>Account</Text>
          <Text style={styles.value}>{transaction.account?.name || '—'}</Text>
        </View>
        <Divider style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.label}>Payment Mode</Text>
          <Text style={styles.value}>{transaction.paymentMode || 'Not set'}</Text>
        </View>

        {transaction.reviewNotes ? (
          <>
            <Divider style={styles.divider} />
            <View style={styles.columnRow}>
              <Text style={styles.sectionTitle}>Review Notes</Text>
              <Text style={styles.bodyText}>{transaction.reviewNotes}</Text>
            </View>
          </>
        ) : null}

        {transaction.documentSummary ? (
          <>
            <Divider style={styles.divider} />
            <View style={styles.columnRow}>
              <Text style={styles.sectionTitle}>Document Summary</Text>
              <Surface style={styles.infoCard}>
                <Text style={styles.cardText}>
                  Merchant: {transaction.documentSummary.merchantName || 'Not detected'}
                </Text>
                <Text style={styles.cardText}>
                  Invoice: {transaction.documentSummary.invoiceNumber || 'Not detected'}
                </Text>
                <Text style={styles.cardText}>
                  Confidence: {String(transaction.documentSummary.confidence ?? 'Unknown')}
                </Text>
              </Surface>
            </View>
          </>
        ) : null}

        {participants.length > 0 ? (
          <>
            <Divider style={styles.divider} />
            <View style={styles.columnRow}>
              <Text style={styles.sectionTitle}>Participants</Text>
              {participants.map((participant: any) => (
                <Surface key={participant.id} style={styles.infoCard}>
                  <Text style={styles.participantName}>{participant.displayName}</Text>
                  <Text style={styles.cardText}>{participant.kind}</Text>
                </Surface>
              ))}
            </View>
          </>
        ) : null}

        {balanceSummary ? (
          <>
            <Divider style={styles.divider} />
            <View style={styles.columnRow}>
              <Text style={styles.sectionTitle}>Balances</Text>
              {balanceSummary.participants.map((summary: any) => (
                <Surface key={summary.participantId} style={styles.infoCard}>
                  <Text style={styles.participantName}>{summary.displayName}</Text>
                  <Text style={styles.cardText}>Paid: {Number(summary.paidAmount).toFixed(2)}</Text>
                  <Text style={styles.cardText}>Owes: {Number(summary.owedAmount).toFixed(2)}</Text>
                  <Text style={styles.cardText}>
                    {summary.outstandingBalance >= 0 ? 'Receives' : 'Pays'}:{' '}
                    {Math.abs(Number(summary.outstandingBalance)).toFixed(2)}
                  </Text>
                </Surface>
              ))}
            </View>
          </>
        ) : null}

        {settlementSuggestions.length > 0 ? (
          <>
            <Divider style={styles.divider} />
            <View style={styles.columnRow}>
              <Text style={styles.sectionTitle}>Settlement Suggestions</Text>
              {settlementSuggestions.map((suggestion: any, index: number) => (
                <Surface
                  key={`${suggestion.fromParticipantId}-${suggestion.toParticipantId}-${index}`}
                  style={styles.infoCard}
                >
                  <Text style={styles.cardText}>
                    {participantNames[suggestion.fromParticipantId] || suggestion.fromParticipantId}{' '}
                    pays{' '}
                    {participantNames[suggestion.toParticipantId] || suggestion.toParticipantId}
                  </Text>
                  <Text style={styles.participantName}>
                    {suggestion.currency || transaction.currency || '$'}{' '}
                    {Number(suggestion.amount).toFixed(2)}
                  </Text>
                  <Button
                    mode="outlined"
                    compact
                    loading={recordSettlement.isPending}
                    disabled={recordSettlement.isPending}
                    onPress={() => handleRecordSettlement(suggestion)}
                    style={styles.inlineButton}
                  >
                    Record Settlement
                  </Button>
                </Surface>
              ))}
            </View>
          </>
        ) : null}

        {settlementRecords.length > 0 ? (
          <>
            <Divider style={styles.divider} />
            <View style={styles.columnRow}>
              <Text style={styles.sectionTitle}>Recorded Settlements</Text>
              {settlementRecords.map((record: any) => (
                <Surface key={record.id} style={styles.infoCard}>
                  <Text style={styles.cardText}>
                    {participantNames[record.fromParticipantId] || record.fromParticipantId} paid{' '}
                    {participantNames[record.toParticipantId] || record.toParticipantId}
                  </Text>
                  <Text style={styles.participantName}>
                    {record.currency || transaction.currency || '$'}{' '}
                    {Number(record.amount).toFixed(2)}
                  </Text>
                  {record.note ? <Text style={styles.cardText}>{record.note}</Text> : null}
                </Surface>
              ))}
            </View>
          </>
        ) : null}

        {activity.length > 0 ? (
          <>
            <Divider style={styles.divider} />
            <View style={styles.columnRow}>
              <Text style={styles.sectionTitle}>Activity</Text>
              {activity.slice(0, 5).map((item: any) => (
                <Surface key={item.id} style={styles.infoCard}>
                  <Text style={styles.participantName}>{item.description || item.action}</Text>
                  <Text style={styles.cardText}>{new Date(item.createdAt).toLocaleString()}</Text>
                </Surface>
              ))}
            </View>
          </>
        ) : null}
      </View>

      <View style={styles.actions}>
        <Button
          mode="outlined"
          icon="pencil"
          onPress={() => navigation.navigate('EditTransaction', { id })}
          style={styles.editBtn}
        >
          Edit
        </Button>
        <Button
          mode="outlined"
          icon="message-text-outline"
          onPress={() => navigation.navigate('TransactionChat')}
          style={styles.groupBtn}
        >
          Chat
        </Button>
        <Button
          mode="outlined"
          icon="delete"
          onPress={handleDelete}
          style={styles.deleteBtn}
          textColor="#EF4444"
        >
          Delete
        </Button>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hero: {
    padding: 32,
    alignItems: 'center',
  },
  heroLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 2,
    marginBottom: 8,
  },
  heroAmount: {
    fontSize: 44,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  heroDate: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  detailsCard: {
    backgroundColor: '#fff',
    margin: 16,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  columnRow: {
    gap: 10,
    paddingVertical: 12,
  },
  label: {
    fontSize: 14,
    color: '#64748B',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E293B',
  },
  value: {
    fontSize: 14,
    color: '#1E293B',
    fontWeight: '500',
    maxWidth: '60%',
    textAlign: 'right',
  },
  valueMuted: {
    fontSize: 14,
    color: '#94A3B8',
  },
  bodyText: {
    fontSize: 14,
    color: '#1E293B',
  },
  divider: {
    backgroundColor: '#F1F5F9',
  },
  infoCard: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
  },
  cardText: {
    fontSize: 13,
    color: '#475569',
  },
  inlineButton: {
    marginTop: 10,
    alignSelf: 'flex-start',
    borderColor: '#CBD5E1',
  },
  participantName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  editBtn: {
    flex: 1,
    borderColor: '#E2E8F0',
  },
  groupBtn: {
    flex: 1,
    borderColor: '#E2E8F0',
  },
  deleteBtn: {
    flex: 1,
    borderColor: '#FEE2E2',
  },
});

export default TransactionDetailScreen;
