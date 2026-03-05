import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { Text, SegmentedButtons, ActivityIndicator } from 'react-native-paper';
import { PieChart, BarChart } from 'react-native-chart-kit';
import { useSpendingBreakdown } from '../../hooks/useData';
import { Card } from '../../components/common/Card';

const screenWidth = Dimensions.get('window').width;

export const AnalyticsScreen: React.FC = () => {
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('month');
  const { data, isLoading } = useSpendingBreakdown({ period });

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const categoryData = data?.spendingByCategory?.map((item: any, index: number) => ({
    name: item.category?.name || 'Other',
    amount: item.amount,
    percentage: item.percentage,
    color: ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'][index % 8],
    legendFontColor: '#64748B',
    legendFontSize: 12,
  })) || [];

  const merchantData = data?.spendingByMerchant?.slice(0, 10).map((item: any) => ({
    merchant: item.merchant,
    amount: item.amount,
  })) || [];

  const barData = {
    labels: merchantData.slice(0, 6).map((m: any) => m.merchant?.slice(0, 8) || 'Other'),
    datasets: [{ data: merchantData.slice(0, 6).map((m: any) => m.amount) }],
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Spending Analytics</Text>
        <Text style={styles.subtitle}>Where your money goes</Text>
      </View>

      <View style={styles.filterContainer}>
        <SegmentedButtons
          value={period}
          onValueChange={(v) => setPeriod(v as 'week' | 'month' | 'year')}
          buttons={[
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month' },
            { value: 'year', label: 'Year' },
          ]}
        />
      </View>

      {/* Summary Cards */}
      <View style={styles.summaryRow}>
        <Card style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Income</Text>
          <Text style={[styles.summaryAmount, { color: '#10B981' }]}>
            ${(data?.totalIncome || 0).toFixed(2)}
          </Text>
        </Card>
        <Card style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Expense</Text>
          <Text style={[styles.summaryAmount, { color: '#EF4444' }]}>
            ${(data?.totalExpense || 0).toFixed(2)}
          </Text>
        </Card>
      </View>

      <Card style={styles.chartCard}>
        <Text style={styles.sectionTitle}>Spending by Category</Text>
        {categoryData.length > 0 ? (
          <PieChart
            data={categoryData}
            width={screenWidth - 64}
            height={200}
            chartConfig={{
              color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
            }}
            accessor="amount"
            backgroundColor="transparent"
            paddingLeft="15"
            absolute
          />
        ) : (
          <Text style={styles.noData}>No spending data available</Text>
        )}
      </Card>

      {/* Category Breakdown List */}
      <Card style={styles.breakdownCard}>
        <Text style={styles.sectionTitle}>Category Breakdown</Text>
        {categoryData.map((item: any, index: number) => (
          <View key={index} style={styles.breakdownItem}>
            <View style={styles.breakdownLeft}>
              <View style={[styles.colorDot, { backgroundColor: item.color }]} />
              <Text style={styles.categoryName}>{item.name}</Text>
            </View>
            <View style={styles.breakdownRight}>
              <Text style={styles.categoryAmount}>${item.amount.toFixed(2)}</Text>
              <Text style={styles.categoryPercentage}>{item.percentage?.toFixed(1)}%</Text>
            </View>
          </View>
        ))}
      </Card>

      {/* Top Merchants */}
      {merchantData.length > 0 && (
        <Card style={styles.merchantCard}>
          <Text style={styles.sectionTitle}>Top Merchants</Text>
          <BarChart
            data={barData}
            width={screenWidth - 64}
            height={220}
            chartConfig={{
              backgroundColor: '#fff',
              backgroundGradientFrom: '#fff',
              backgroundGradientTo: '#fff',
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(37, 99, 235, ${opacity})`,
              labelColor: (opacity = 1) => `rgba(100, 116, 139, ${opacity})`,
              style: { borderRadius: 16 },
              propsForLabels: {
                fontSize: 10,
              },
            }}
            style={styles.barChart}
            showValuesOnTopOfBars
            fromZero
            yAxisLabel="$"
            yAxisSuffix=""
          />
        </Card>
      )}

      {/* Merchant List */}
      <Card style={styles.merchantListCard}>
        <Text style={styles.sectionTitle}>All Merchants</Text>
        {data?.spendingByMerchant?.map((item: any, index: number) => (
          <View key={index} style={styles.merchantItem}>
            <Text style={styles.merchantName}>{item.merchant}</Text>
            <View style={styles.merchantRight}>
              <Text style={styles.merchantAmount}>${item.amount.toFixed(2)}</Text>
              <Text style={styles.merchantCount}>{item.count} transactions</Text>
            </View>
          </View>
        ))}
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
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1E293B',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  filterContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    padding: 16,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#64748B',
  },
  summaryAmount: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 4,
  },
  chartCard: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
  },
  breakdownCard: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 16,
  },
  breakdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  breakdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  categoryName: {
    fontSize: 14,
    color: '#1E293B',
  },
  breakdownRight: {
    alignItems: 'flex-end',
  },
  categoryAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  categoryPercentage: {
    fontSize: 12,
    color: '#64748B',
  },
  merchantCard: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
  },
  barChart: {
    marginLeft: -16,
    borderRadius: 16,
  },
  merchantListCard: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 24,
    padding: 16,
  },
  merchantItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  merchantName: {
    fontSize: 14,
    color: '#1E293B',
    flex: 1,
  },
  merchantRight: {
    alignItems: 'flex-end',
  },
  merchantAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  merchantCount: {
    fontSize: 12,
    color: '#64748B',
  },
  noData: {
    textAlign: 'center',
    color: '#64748B',
    paddingVertical: 40,
  },
});

export default AnalyticsScreen;
