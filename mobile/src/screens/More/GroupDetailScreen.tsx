import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { ScrollView as RNScrollView } from 'react-native';
import {
  Text,
  ActivityIndicator,
  Button,
  Chip,
  Divider,
  Portal,
  Modal,
  TextInput,
} from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useGroup, useAddGroupExpense, useSettleExpense } from '../../hooks/useData';

export const GroupDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { id } = route.params;

  const { data: group, isLoading } = useGroup(id);
  const addExpense = useAddGroupExpense();
  const settleExpense = useSettleExpense();

  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    description: '',
    amount: '',
    paidBy: '',
  });

  const handleAddExpense = () => {
    if (!expenseForm.description || !expenseForm.amount || !group) return;

    const memberNames = group.members.map((m: any) => m.name);
    const splits = memberNames.map((name: string) => ({
      memberId: name,
      amount: parseFloat(expenseForm.amount) / memberNames.length,
      isPaid: name === expenseForm.paidBy,
    }));

    addExpense.mutate(
      {
        groupId: group.id,
        expense: {
          description: expenseForm.description,
          amount: parseFloat(expenseForm.amount),
          paidBy: expenseForm.paidBy || memberNames[0],
          splits,
        },
      },
      {
        onSuccess: () => {
          setShowExpenseModal(false);
          setExpenseForm({ description: '', amount: '', paidBy: '' });
        },
      }
    );
  };

  const handleSettle = (expenseId: string) => {
    Alert.alert('Settle Expense', 'Mark this expense as settled?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Settle',
        onPress: () => settleExpense.mutate({ groupId: id, expenseId }),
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

  if (!group) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Group not found.</Text>
      </View>
    );
  }

  const totalExpenses = group.expenses?.reduce((sum: number, e: any) => sum + e.amount, 0) || 0;

  return (
    <ScrollView style={styles.container}>
      {/* Hero */}
      <View style={styles.hero}>
        <Text style={styles.heroName}>{group.name}</Text>
        <Text style={styles.heroStats}>
          {group.members?.length || 0} members · {group.expenses?.length || 0} expenses
        </Text>
        <Text style={styles.heroTotal}>Total: ${totalExpenses.toFixed(2)}</Text>
      </View>

      {/* Members */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Members</Text>
        <View style={styles.membersRow}>
          {group.members?.map((member: any) => (
            <Chip key={member.id} style={styles.memberChip} compact>
              {member.name}
            </Chip>
          ))}
        </View>
      </View>

      {/* Expenses */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.sectionTitle}>Expenses</Text>
          <Button
            mode="contained"
            icon="plus"
            onPress={() => setShowExpenseModal(true)}
            compact
            style={styles.addBtn}
          >
            Add
          </Button>
        </View>

        {group.expenses && group.expenses.length > 0 ? (
          group.expenses.map((expense: any, index: number) => (
            <View key={expense.id || index}>
              {index > 0 && <Divider style={styles.divider} />}
              <View style={styles.expenseRow}>
                <View style={styles.expenseInfo}>
                  <Text style={styles.expenseDesc}>{expense.description}</Text>
                  <Text style={styles.expenseMeta}>
                    Paid by {expense.paidBy} ·{' '}
                    {new Date(expense.date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </Text>
                  {expense.splits && (
                    <View style={styles.splitsRow}>
                      {expense.splits.map((split: any, si: number) => (
                        <Text key={si} style={styles.splitText}>
                          {split.memberId}: ${split.amount.toFixed(2)}
                          {split.isPaid ? ' ✓' : ''}
                        </Text>
                      ))}
                    </View>
                  )}
                </View>
                <View style={styles.expenseRight}>
                  <Text style={styles.expenseAmount}>${expense.amount.toFixed(2)}</Text>
                  <Button
                    mode="text"
                    compact
                    onPress={() => handleSettle(expense.id)}
                    style={styles.settleBtn}
                  >
                    Settle
                  </Button>
                </View>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.noExpenses}>No expenses yet. Add the first one!</Text>
        )}
      </View>

      <Portal>
        <Modal
          visible={showExpenseModal}
          onDismiss={() => setShowExpenseModal(false)}
          contentContainerStyle={styles.modal}
        >
          <Text style={styles.modalTitle}>Add Expense</Text>

          <TextInput
            label="Description"
            value={expenseForm.description}
            onChangeText={(text) => setExpenseForm({ ...expenseForm, description: text })}
            mode="outlined"
            style={styles.input}
          />

          <TextInput
            label="Amount"
            value={expenseForm.amount}
            onChangeText={(text) => setExpenseForm({ ...expenseForm, amount: text })}
            mode="outlined"
            keyboardType="numeric"
            left={<TextInput.Affix text="$" />}
            style={styles.input}
          />

          <Text style={styles.modalLabel}>Paid by</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {group.members?.map((member: any) => (
              <Chip
                key={member.id}
                selected={expenseForm.paidBy === member.name}
                onPress={() => setExpenseForm({ ...expenseForm, paidBy: member.name })}
                style={styles.memberPickChip}
                selectedColor="#2563EB"
              >
                {member.name}
              </Chip>
            ))}
          </ScrollView>

          <Button
            mode="contained"
            onPress={handleAddExpense}
            disabled={!expenseForm.description || !expenseForm.amount}
            loading={addExpense.isPending}
            style={styles.modalBtn}
          >
            Add Expense
          </Button>
        </Modal>
      </Portal>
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
    backgroundColor: '#EC4899',
    padding: 32,
    alignItems: 'center',
  },
  heroName: {
    fontSize: 26,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  heroStats: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 12,
  },
  heroTotal: {
    fontSize: 22,
    fontWeight: '600',
    color: '#fff',
  },
  card: {
    backgroundColor: '#fff',
    margin: 16,
    marginBottom: 0,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 12,
  },
  membersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  memberChip: {
    backgroundColor: '#EFF6FF',
  },
  addBtn: {
    backgroundColor: '#EC4899',
    marginBottom: 0,
  },
  expenseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  expenseInfo: {
    flex: 1,
    marginRight: 12,
  },
  expenseDesc: {
    fontSize: 15,
    fontWeight: '500',
    color: '#1E293B',
  },
  expenseMeta: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  splitsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 6,
  },
  splitText: {
    fontSize: 11,
    color: '#94A3B8',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  expenseRight: {
    alignItems: 'flex-end',
  },
  expenseAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
  settleBtn: {
    marginTop: 4,
  },
  divider: {
    backgroundColor: '#F1F5F9',
  },
  noExpenses: {
    textAlign: 'center',
    color: '#94A3B8',
    paddingVertical: 24,
  },
  modal: {
    backgroundColor: '#fff',
    margin: 20,
    padding: 20,
    borderRadius: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
    color: '#1E293B',
  },
  modalLabel: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 8,
  },
  input: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  memberPickChip: {
    marginRight: 8,
    marginBottom: 16,
  },
  modalBtn: {
    backgroundColor: '#EC4899',
    marginTop: 8,
  },
});

export default GroupDetailScreen;
