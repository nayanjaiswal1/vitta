import React from 'react';
import { View, StyleSheet, ScrollView, Dimensions, RefreshControl } from 'react-native';
import { Text, Card, IconButton, ActivityIndicator } from 'react-native-paper';
import { PieChart } from 'react-native-chart-kit';
import { useDashboardStats, useBudgets, useTransactions } from '../../hooks/useData';
import { Card as AppCard, Amount, EmptyState } from '../../components/common/Card';
import { TransactionItem } from '../../components/transactions/TransactionItem';
import { useNavigation } from '@react-navigation/native';

const screenWidth = Dimensions.get('window').width;

export const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { data: stats, isLoading, refetch } = useDashboardStats();
  const { data: budgets } = useBudgets();
  const { data: transactions } = useTransactions({ limit: 5 });

  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const chartData = stats?.spendingByCategory?.slice(0, 5).map((item: any, index: number) => ({
    name: item.category?.name || 'Other',
    amount: item.amount,
    color: ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'][index],
    legendFontColor: '#64748B',
    legendFontSize: 12,
  })) || [];

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Text style={styles.greeting}>Good Morning!</Text>
        <Text style={styles.subtitle}>Here's your financial overview</Text>
      </View>

      {/* Balance Card */}
      <Card style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Total Balance</Text>
        <Amount amount={stats?.totalBalance || 0} size="large" />
        <View style={styles.balanceRow}>
          <View style={styles.balanceItem}>
            <IconButton icon="arrow-down" iconColor="#10B981" size={20} />
            <View>
              <Text style={styles.balanceItemLabel}>Income</Text>
              <Text style={styles.balanceItemValue}>+${(stats?.totalIncome || 0).toFixed(2)}</Text>
            </View>
          </View>
          <View style={styles.balanceItem}>
            <IconButton icon="arrow-up" iconColor="#EF4444" size={20} />
            <View>
              <Text style={styles.balanceItemLabel}>Expense</Text>
              <Text style={styles.balanceItemValue}>-${(stats?.totalExpense || 0).toFixed(2)}</Text>
            </View>
          </View>
        </View>
      </Card>

      {/* Spending Chart */}
      {chartData.length > 0 && (
        <Card style={styles.chartCard}>
          <Text style={styles.sectionTitle}>Spending by Category</Text>
          <PieChart
            data={chartData}
            width={screenWidth - 64}
            height={180}
            chartConfig={{
              color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
            }}
            accessor="amount"
            backgroundColor="transparent"
            paddingLeft="15"
            absolute
          />
        </Card>
      )}

      {/* Budget Status */}
      {budgets && budgets.length > 0 && (
        <Card style={styles.budgetCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Budget Status</Text>
            <IconButton 
              icon="chevron-right" 
              size={20} 
              onPress={() => navigation.navigate('Budget')}
            />
          </View>
          {budgets.slice(0, 3).map((budget: any) => {
            const percentage = (budget.spent / budget.amount) * 100;
            const isOverBudget = percentage > 100;
            return (
              <View key={budget.id} style={styles.budgetItem}>
                <View style={styles.budgetInfo}>
                  <Text style={styles.budgetName}>{budget.name}</Text>
                  <Text style={styles.budgetAmount}>
                    ${budget.spent.toFixed(0)} / ${budget.amount.toFixed(0)}
                  </Text>
                </View>
                <View style={styles.progressBar}>
                  <View 
                    style={[
                      styles.progressFill, 
                      { 
                        width: `${Math.min(percentage, 100)}%`,
                        backgroundColor: isOverBudget ? '#EF4444' : '#2563EB'
                      }
                    ]} 
                  />
                </View>
              </View>
            );
          })}
        </Card>
      )}

      {/* Recent Transactions */}
      <Card style={styles.transactionsCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          <IconButton 
            icon="chevron-right" 
            size={20} 
            onPress={() => navigation.navigate('Transactions')}
          />
        </View>
        {transactions && transactions.length > 0 ? (
          transactions.slice(0, 5).map((transaction: any) => (
            <TransactionItem
              key={transaction.id}
              transaction={transaction}
              onPress={() => navigation.navigate('TransactionDetail', { id: transaction.id })}
            />
          ))
        ) : (
          <EmptyState 
            title="No transactions yet"
            message="Add your first transaction to get started"
          />
        )}
      </Card>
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
  header: {
    padding: 20,
    paddingTop: 16,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1E293B',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  balanceCard: {
    marginHorizontal: 16,
    padding: 20,
    backgroundColor: '#2563EB',
    borderRadius: 16,
  },
  balanceLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  balanceRow: {
    flexDirection: 'row',
    marginTop: 20,
  },
  balanceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 24,
  },
  balanceItemLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  balanceItemValue: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
  },
  chartCard: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 12,
  },
  budgetCard: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
  },
  budgetItem: {
    marginBottom: 12,
  },
  budgetInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  budgetName: {
    fontSize: 14,
    color: '#1E293B',
  },
  budgetAmount: {
    fontSize: 14,
    color: '#64748B',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  transactionsCard: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 24,
    padding: 16,
  },
});

export default DashboardScreen;
