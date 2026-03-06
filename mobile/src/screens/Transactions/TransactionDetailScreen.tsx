import React from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, ActivityIndicator, Button, Chip, Divider } from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTransaction, useDeleteTransaction } from '../../hooks/useData';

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
  const isExpense = ['expense', 'lend', 'borrow', 'group', 'transfer'].includes(transaction.type);
  const amountPrefix = transaction.type === 'income' ? '+' : '-';

  return (
    <ScrollView style={styles.container}>
      {/* Amount Hero */}
      <View style={[styles.hero, { backgroundColor: typeColor }]}>
        <Text style={styles.heroLabel}>{transaction.type.toUpperCase()}</Text>
        <Text style={styles.heroAmount}>
          {amountPrefix}${transaction.amount.toFixed(2)}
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
        {/* Merchant / Description */}
        <View style={styles.row}>
          <Text style={styles.label}>Merchant</Text>
          <Text style={styles.value}>{transaction.merchant || '—'}</Text>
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
          <Text style={styles.label}>Type</Text>
          <Chip
            style={{ backgroundColor: typeColor + '20' }}
            textStyle={{ color: typeColor, fontWeight: '600' }}
            compact
          >
            {transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1)}
          </Chip>
        </View>

        {/* Multi-product items */}
        {transaction.items && transaction.items.length > 0 && (
          <>
            <Divider style={styles.divider} />
            <Text style={styles.itemsTitle}>Items</Text>
            {transaction.items.map((item: any) => (
              <View key={item.id} style={styles.itemRow}>
                <Text style={styles.itemName}>{item.name}</Text>
                <View style={styles.itemRight}>
                  {item.category && (
                    <Text style={styles.itemCategory}>{item.category.name}</Text>
                  )}
                  <Text style={styles.itemAmount}>${item.amount.toFixed(2)}</Text>
                </View>
              </View>
            ))}
          </>
        )}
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
          icon="account-group"
          onPress={() =>
            navigation.navigate('More', {
              screen: 'AddGroupExpense',
              params: {
                prefill: {
                  amount: transaction.amount,
                  description: transaction.merchant || transaction.description,
                },
              },
            })
          }
          style={styles.groupBtn}
        >
          Group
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
  label: {
    fontSize: 14,
    color: '#64748B',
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
  divider: {
    backgroundColor: '#F1F5F9',
  },
  itemsTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E293B',
    marginTop: 4,
    marginBottom: 8,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  itemName: {
    fontSize: 14,
    color: '#1E293B',
    flex: 1,
  },
  itemRight: {
    alignItems: 'flex-end',
  },
  itemCategory: {
    fontSize: 11,
    color: '#94A3B8',
  },
  itemAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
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
