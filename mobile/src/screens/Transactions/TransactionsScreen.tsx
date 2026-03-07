import React, { useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, Alert, Share } from 'react-native';
import { Searchbar, FAB, Chip, ActivityIndicator, Text, IconButton, Menu, Divider } from 'react-native-paper';
import { useTransactions, useDeleteTransaction, useCategories } from '../../hooks/useData';
import { TransactionItem } from '../../components/transactions/TransactionItem';
import { EmptyState } from '../../components/common/Card';
import { useNavigation } from '@react-navigation/native';
import { Transaction } from '../../types';

export const TransactionsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { data: transactions, isLoading, refetch } = useTransactions();
  const { data: categories } = useCategories();
  const deleteMutation = useDeleteTransaction();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectMode, setSelectMode] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false    );
  };

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const selectAll = () => {
    if (filteredTransactions.length === selectedIds.size) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredTransactions.map((t: Transaction) => t.id)));
    }
  };

  const exportToCSV = async () => {
    const selectedTransactions = transactions?.filter((t: Transaction) => selectedIds.has(t.id)) || [];
    if (selectedTransactions.length === 0) {
      Alert.alert('No Selection', 'Please select transactions to export');
      return;
    }

    const headers = ['Date', 'Merchant', 'Description', 'Category', 'Account', 'Type', 'Amount'];
    const rows = selectedTransactions.map((t: Transaction) => [
      new Date(t.date).toLocaleDateString(),
      t.merchant || '',
      t.description || '',
      t.category?.name || '',
      t.account?.name || '',
      t.type,
      t.amount.toString(),
    ]);

    const csv = [headers, ...rows].map((row: string[]) => row.map((cell: string) => `"${cell}"`).join(',')).join('\n');
    
    try {
      await Share.share({
        message: csv,
        title: 'Transactions Export',
      });
    } catch (error) {
      console.error('Export error:', error);
    }
    
    setSelectMode(false);
    setSelectedIds(new Set());
  };

  const deleteSelected = () => {
    const count = selectedIds.size;
    Alert.alert(
      'Delete Transactions',
      `Are you sure you want to delete ${count} transaction(s)?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => {
            selectedIds.forEach(id => deleteMutation.mutate(id));
            setSelectMode(false);
            setSelectedIds(new Set());
          }
        },
      ]
    );
  };

  const filteredTransactions = React.useMemo(() => {
    if (!transactions) return [];
    
    return transactions.filter((t: Transaction) => {
      const query = searchQuery.toLowerCase();
      const matchesSearch = !query || 
        (t.merchant?.toLowerCase().includes(query)) ||
        (t.description?.toLowerCase().includes(query)) ||
        (t.category?.name?.toLowerCase().includes(query)) ||
        (t.account?.name?.toLowerCase().includes(query)) ||
        (t.amount?.toString().includes(query));
      const matchesType = !selectedType || t.type === selectedType;
      return matchesSearch && matchesType;
    });
  }, [transactions, searchQuery, selectedType]);

  const handleDelete = (id: string) => {
    deleteMutation.mutate(id);
  };

  const handleConvertToGroup = (transaction: Transaction) => {
    navigation.navigate('More', { 
      screen: 'AddGroupExpense', 
      params: { 
        prefill: {
          amount: transaction.amount,
          description: transaction.merchant || transaction.description,
        }
      } 
    });
  };

  const handleConvertToLendBorrow = (transaction: Transaction) => {
    navigation.navigate('More', { 
      screen: 'AddLendBorrow', 
      params: { 
        prefill: {
          amount: transaction.amount,
          notes: transaction.merchant || transaction.description,
        }
      } 
    });
  };

  const typeFilters = [
    { label: 'All', value: null },
    { label: 'Income', value: 'income' },
    { label: 'Expense', value: 'expense' },
    { label: 'Transfer', value: 'transfer' },
    { label: 'Lend', value: 'lend' },
    { label: 'Borrow', value: 'borrow' },
    { label: 'Group', value: 'group' },
  ];

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        {selectMode ? (
          <View style={styles.selectHeader}>
            <IconButton icon="close" onPress={() => { setSelectMode(false); setSelectedIds(new Set()); }} />
            <Text style={styles.selectCount}>{selectedIds.size} selected</Text>
            <IconButton icon="select-all" onPress={selectAll} />
            <Menu
              visible={menuVisible}
              onDismiss={() => setMenuVisible(false)}
              anchor={<IconButton icon="dots-vertical" onPress={() => setMenuVisible(true)} />}
            >
              <Menu.Item onPress={() => { setMenuVisible(false); exportToCSV(); }} title="Export CSV" leadingIcon="export" />
              <Divider />
              <Menu.Item onPress={() => { setMenuVisible(false); deleteSelected(); }} title="Delete" leadingIcon="delete" titleStyle={{ color: '#EF4444' }} />
            </Menu>
          </View>
        ) : (
          <View style={styles.normalHeader}>
            <Searchbar
              placeholder="Search transactions..."
              onChangeText={setSearchQuery}
              value={searchQuery}
              style={styles.searchbar}
            />
            <IconButton icon="checkbox-multiple-blank-outline" onPress={() => setSelectMode(true)} />
          </View>
        )}
      </View>

      <FlatList
        horizontal
        data={typeFilters}
        keyExtractor={(item) => item.value || 'all'}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterContainer}
        renderItem={({ item }) => (
          <Chip
            selected={selectedType === item.value}
            onPress={() => setSelectedType(item.value)}
            style={styles.filterChip}
            selectedColor="#2563EB"
          >
            {item.label}
          </Chip>
        )}
      />

      <FlatList
        data={filteredTransactions}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => (
          <TransactionItem
            transaction={item}
            selected={selectedIds.has(item.id)}
            onSelect={() => toggleSelect(item.id)}
            selectMode={selectMode}
            onPress={() => !selectMode && navigation.navigate('TransactionDetail', { id: item.id })}
            onEdit={() => navigation.navigate('EditTransaction', { id: item.id })}
            onDelete={() => handleDelete(item.id)}
            onConvertToGroup={() => handleConvertToGroup(item)}
            onConvertToLendBorrow={() => handleConvertToLendBorrow(item)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            title="No transactions"
            message="Start tracking your spending"
            action={{
              label: 'Add Transaction',
              onPress: () => navigation.navigate('AddTransaction'),
            }}
          />
        }
        contentContainerStyle={styles.listContent}
      />

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => navigation.navigate('AddTransaction')}
      />
      <FAB
        icon="message-text-outline"
        style={styles.chatFab}
        onPress={() => navigation.navigate('TransactionChat')}
      />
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
  searchContainer: {
    padding: 16,
    paddingBottom: 8,
  },
  normalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectCount: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  searchbar: {
    flex: 1,
    borderRadius: 12,
    elevation: 0,
    backgroundColor: '#fff',
  },
  filterContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  filterChip: {
    marginRight: 8,
  },
  listContent: {
    paddingBottom: 100,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: '#2563EB',
  },
  chatFab: {
    position: 'absolute',
    right: 16,
    bottom: 86,
    backgroundColor: '#0F172A',
  },
});

export default TransactionsScreen;
