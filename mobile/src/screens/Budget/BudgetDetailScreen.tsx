import React from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, ActivityIndicator, Button, Divider, ProgressBar } from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useBudget, useDeleteBudget } from '../../hooks/useData';

export const BudgetDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { id } = route.params;

  const { data: budget, isLoading } = useBudget(id);
  const deleteBudget = useDeleteBudget();

  const handleDelete = () => {
    Alert.alert('Delete Budget', 'Are you sure you want to delete this budget?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteBudget.mutate(id, {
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

  if (!budget) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Budget not found.</Text>
      </View>
    );
  }

  const percentage = (budget.spent / budget.amount) * 100;
  const isOverBudget = percentage > 100;
  const remaining = budget.amount - budget.spent;
  const progressColor = isOverBudget
    ? '#EF4444'
    : remaining > budget.amount * 0.2
    ? '#10B981'
    : '#F59E0B';

  const startDate = budget.startDate
    ? new Date(budget.startDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '—';

  const endDate = budget.endDate
    ? new Date(budget.endDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '—';

  return (
    <ScrollView style={styles.container}>
      {/* Hero */}
      <View style={[styles.hero, { backgroundColor: progressColor }]}>
        <Text style={styles.heroName}>{budget.name}</Text>
        <Text style={styles.heroPeriod}>
          {budget.period.charAt(0).toUpperCase() + budget.period.slice(1)}
        </Text>
        <Text style={styles.heroAmount}>${budget.amount.toFixed(2)}</Text>
        <Text style={styles.heroLabel}>Budget Limit</Text>
      </View>

      {/* Progress Card */}
      <View style={styles.card}>
        <View style={styles.progressHeader}>
          <View>
            <Text style={styles.spentLabel}>Spent</Text>
            <Text style={[styles.spentAmount, isOverBudget && { color: '#EF4444' }]}>
              ${budget.spent.toFixed(2)}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.spentLabel}>Remaining</Text>
            <Text style={[styles.remainingAmount, { color: progressColor }]}>
              {isOverBudget ? '-' : ''}${Math.abs(remaining).toFixed(2)}
            </Text>
          </View>
        </View>

        <ProgressBar
          progress={Math.min(percentage / 100, 1)}
          color={progressColor}
          style={styles.progressBar}
        />

        <Text style={styles.percentageText}>
          {percentage.toFixed(1)}% used
          {isOverBudget && ' — Over budget!'}
        </Text>
      </View>

      {/* Details */}
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.label}>Category</Text>
          <Text style={styles.value}>{budget.category?.name || 'All categories'}</Text>
        </View>
        <Divider style={styles.divider} />
        <View style={styles.row}>
          <Text style={styles.label}>Period</Text>
          <Text style={styles.value}>
            {budget.period.charAt(0).toUpperCase() + budget.period.slice(1)}
          </Text>
        </View>
        <Divider style={styles.divider} />
        <View style={styles.row}>
          <Text style={styles.label}>Start Date</Text>
          <Text style={styles.value}>{startDate}</Text>
        </View>
        <Divider style={styles.divider} />
        <View style={styles.row}>
          <Text style={styles.label}>End Date</Text>
          <Text style={styles.value}>{endDate}</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Button
          mode="outlined"
          icon="delete"
          onPress={handleDelete}
          textColor="#EF4444"
          style={styles.deleteBtn}
        >
          Delete Budget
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
  heroName: {
    fontSize: 26,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  heroPeriod: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 24,
  },
  heroAmount: {
    fontSize: 44,
    fontWeight: '700',
    color: '#fff',
  },
  heroLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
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
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  spentLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 4,
  },
  spentAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1E293B',
  },
  remainingAmount: {
    fontSize: 24,
    fontWeight: '700',
  },
  progressBar: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E2E8F0',
  },
  percentageText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 8,
    textAlign: 'center',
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
  actions: {
    padding: 16,
    paddingBottom: 40,
    marginTop: 8,
  },
  deleteBtn: {
    borderColor: '#FEE2E2',
  },
});

export default BudgetDetailScreen;
