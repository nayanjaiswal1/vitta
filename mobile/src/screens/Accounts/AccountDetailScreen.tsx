import React from 'react';
import { View, StyleSheet, ScrollView, Alert, FlatList } from 'react-native';
import { Text, ActivityIndicator, Button, Chip, Divider, IconButton } from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAccount, useDeleteAccount, useTransactions } from '../../hooks/useData';
import { TransactionItem } from '../../components/transactions/TransactionItem';

const ACCOUNT_COLORS: Record<string, string> = {
  bank: '#2563EB',
  wallet: '#10B981',
  cash: '#F59E0B',
  card: '#EF4444',
  investment: '#8B5CF6',
};

const ACCOUNT_ICONS: Record<string, string> = {
  bank: '🏦',
  wallet: '👛',
  cash: '💵',
  card: '💳',
  investment: '📈',
};

export const AccountDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { id } = route.params;

  const { data: account, isLoading } = useAccount(id);
  const { data: transactions } = useTransactions({ accountId: id, limit: 20 });
  const deleteAccount = useDeleteAccount();

  const handleDelete = () => {
    Alert.alert('Delete Account', 'This will delete the account and all its data. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteAccount.mutate(id, {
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

  if (!account) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Account not found.</Text>
      </View>
    );
  }

  const color = ACCOUNT_COLORS[account.type] || '#64748B';
  const icon = ACCOUNT_ICONS[account.type] || '💰';

  return (
    <ScrollView style={styles.container}>
      {/* Hero */}
      <View style={[styles.hero, { backgroundColor: color }]}>
        <Text style={styles.heroIcon}>{icon}</Text>
        <Text style={styles.heroName}>{account.name}</Text>
        {account.bankName && (
          <Text style={styles.heroBankName}>{account.bankName}</Text>
        )}
        <Text style={styles.heroBalance}>
          ${account.balance.toFixed(2)}
        </Text>
        <Chip style={styles.typeChip}>
          {account.type.charAt(0).toUpperCase() + account.type.slice(1)}
        </Chip>
      </View>

      {/* Details Card */}
      <View style={styles.detailsCard}>
        {account.accountNumber && (
          <>
            <View style={styles.row}>
              <Text style={styles.label}>Account Number</Text>
              <Text style={styles.value}>
                ••••{account.accountNumber.slice(-4)}
              </Text>
            </View>
            <Divider style={styles.divider} />
          </>
        )}
        <View style={styles.row}>
          <Text style={styles.label}>Currency</Text>
          <Text style={styles.value}>{account.currency}</Text>
        </View>
        {account.isAutoCreated && (
          <>
            <Divider style={styles.divider} />
            <View style={styles.row}>
              <Text style={styles.label}>Created by</Text>
              <Chip compact>AI Auto-detected</Chip>
            </View>
          </>
        )}
      </View>

      {/* Recent Transactions */}
      <View style={styles.transactionsSection}>
        <Text style={styles.sectionTitle}>Recent Transactions</Text>
        {transactions && transactions.length > 0 ? (
          transactions.slice(0, 10).map((tx: any) => (
            <TransactionItem
              key={tx.id}
              transaction={tx}
              onPress={() => navigation.navigate('TransactionDetail', { id: tx.id })}
            />
          ))
        ) : (
          <View style={styles.emptyTx}>
            <Text style={styles.emptyTxText}>No transactions for this account yet.</Text>
          </View>
        )}
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <Button
          mode="outlined"
          icon="delete"
          onPress={handleDelete}
          textColor="#EF4444"
          style={styles.deleteBtn}
        >
          Delete Account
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
  heroIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  heroName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  heroBankName: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 16,
  },
  heroBalance: {
    fontSize: 40,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 16,
  },
  typeChip: {
    backgroundColor: 'rgba(255,255,255,0.2)',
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
  label: {
    fontSize: 14,
    color: '#64748B',
  },
  value: {
    fontSize: 14,
    color: '#1E293B',
    fontWeight: '500',
  },
  divider: {
    backgroundColor: '#F1F5F9',
  },
  transactionsSection: {
    paddingHorizontal: 0,
    paddingBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1E293B',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  emptyTx: {
    paddingHorizontal: 16,
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyTxText: {
    color: '#94A3B8',
    fontSize: 14,
  },
  actions: {
    padding: 16,
    paddingBottom: 40,
  },
  deleteBtn: {
    borderColor: '#FEE2E2',
  },
});

export default AccountDetailScreen;
