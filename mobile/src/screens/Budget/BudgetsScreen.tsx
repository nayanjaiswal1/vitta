import React, { useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { FAB, ActivityIndicator, Text, Portal, Modal, TextInput, Button, SegmentedButtons } from 'react-native-paper';
import { useBudgets, useCreateBudget, useCategories } from '../../hooks/useData';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/Card';
import { useNavigation } from '@react-navigation/native';
import { Budget, BudgetPeriod } from '../../types';

export const BudgetsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { data: budgets, isLoading, refetch } = useBudgets();
  const { data: categories } = useCategories();
  const createBudget = useCreateBudget();
  
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    amount: '',
    period: 'monthly' as BudgetPeriod,
    categoryId: '',
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleCreate = () => {
    if (!formData.name || !formData.amount) return;
    
    const now = new Date();
    let startDate = now.toISOString();
    let endDate = new Date();
    
    switch (formData.period) {
      case 'weekly':
        endDate.setDate(now.getDate() + 7);
        break;
      case 'monthly':
        endDate.setMonth(now.getMonth() + 1);
        break;
      case 'quarterly':
        endDate.setMonth(now.getMonth() + 3);
        break;
      case 'yearly':
        endDate.setFullYear(now.getFullYear() + 1);
        break;
    }

    createBudget.mutate({
      name: formData.name,
      amount: parseFloat(formData.amount),
      period: formData.period,
      categoryId: formData.categoryId || null,
      startDate,
      endDate: endDate.toISOString(),
    });
    
    setModalVisible(false);
    setFormData({ name: '', amount: '', period: 'monthly', categoryId: '' });
  };

  const renderBudgetItem = ({ item }: { item: Budget }) => {
    const percentage = (item.spent / item.amount) * 100;
    const isOverBudget = percentage > 100;
    const remaining = item.amount - item.spent;
    
    return (
      <Card 
        style={styles.budgetCard}
        onPress={() => navigation.navigate('BudgetDetail', { id: item.id })}
      >
        <View style={styles.budgetHeader}>
          <Text style={styles.budgetName}>{item.name}</Text>
          <Text style={styles.budgetPeriod}>
            {item.period.charAt(0).toUpperCase() + item.period.slice(1)}
          </Text>
        </View>
        
        <View style={styles.budgetAmounts}>
          <Text style={[styles.spentAmount, isOverBudget && styles.overBudget]}>
            ${item.spent.toFixed(2)}
          </Text>
          <Text style={styles.separator}> / </Text>
          <Text style={styles.totalAmount}>${item.amount.toFixed(2)}</Text>
        </View>

        <View style={styles.progressBar}>
          <View 
            style={[
              styles.progressFill, 
              { 
                width: `${Math.min(percentage, 100)}%`,
                backgroundColor: isOverBudget ? '#EF4444' : remaining > item.amount * 0.2 ? '#10B981' : '#F59E0B'
              }
            ]} 
          />
        </View>

        <View style={styles.budgetFooter}>
          <Text style={[styles.remaining, isOverBudget && styles.overBudget]}>
            {isOverBudget 
              ? `Over by $${Math.abs(remaining).toFixed(2)}`
              : `$${remaining.toFixed(2)} remaining`
            }
          </Text>
          <Text style={styles.percentage}>{percentage.toFixed(0)}%</Text>
        </View>
      </Card>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={budgets}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={renderBudgetItem}
        ListEmptyComponent={
          <EmptyState
            title="No budgets"
            message="Create a budget to track your spending"
            action={{
              label: 'Create Budget',
              onPress: () => setModalVisible(true),
            }}
          />
        }
        contentContainerStyle={styles.listContent}
      />

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => setModalVisible(true)}
      />

      <Portal>
        <Modal
          visible={modalVisible}
          onDismiss={() => setModalVisible(false)}
          contentContainerStyle={styles.modal}
        >
          <Text style={styles.modalTitle}>Create Budget</Text>
          
          <TextInput
            label="Budget Name"
            value={formData.name}
            onChangeText={(text) => setFormData({ ...formData, name: text })}
            mode="outlined"
            style={styles.input}
          />

          <TextInput
            label="Budget Amount"
            value={formData.amount}
            onChangeText={(text) => setFormData({ ...formData, amount: text })}
            mode="outlined"
            keyboardType="numeric"
            left={<TextInput.Affix text="$" />}
            style={styles.input}
          />

          <Text style={styles.label}>Period</Text>
          <SegmentedButtons
            value={formData.period}
            onValueChange={(v) => setFormData({ ...formData, period: v as BudgetPeriod })}
            buttons={[
              { value: 'weekly', label: 'Weekly' },
              { value: 'monthly', label: 'Monthly' },
              { value: 'yearly', label: 'Yearly' },
            ]}
            style={styles.segmented}
          />

          {categories && categories.length > 0 && (
            <>
              <Text style={styles.label}>Category (optional)</Text>
              <FlatList
                horizontal
                data={[{ id: '', name: 'All' }, ...categories.slice(0, 5)]}
                keyExtractor={(item) => item.id || 'all'}
                showsHorizontalScrollIndicator={false}
                renderItem={({ item }) => (
                  <Button
                    mode={formData.categoryId === item.id ? 'contained' : 'outlined'}
                    onPress={() => setFormData({ ...formData, categoryId: item.id })}
                    style={styles.categoryChip}
                    compact
                  >
                    {item.name}
                  </Button>
                )}
              />
            </>
          )}

          <Button 
            mode="contained" 
            onPress={handleCreate}
            disabled={!formData.name || !formData.amount}
            style={styles.createButton}
          >
            Create Budget
          </Button>
        </Modal>
      </Portal>
    </View>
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
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  budgetCard: {
    marginBottom: 12,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  budgetName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1E293B',
  },
  budgetPeriod: {
    fontSize: 12,
    color: '#64748B',
  },
  budgetAmounts: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  spentAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1E293B',
  },
  overBudget: {
    color: '#EF4444',
  },
  separator: {
    color: '#64748B',
  },
  totalAmount: {
    fontSize: 16,
    color: '#64748B',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  budgetFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  remaining: {
    fontSize: 13,
    color: '#10B981',
  },
  percentage: {
    fontSize: 13,
    color: '#64748B',
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: '#2563EB',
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
  },
  input: {
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  label: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 8,
  },
  segmented: {
    marginBottom: 16,
  },
  categoryChip: {
    marginRight: 8,
  },
  createButton: {
    marginTop: 16,
  },
});

export default BudgetsScreen;
