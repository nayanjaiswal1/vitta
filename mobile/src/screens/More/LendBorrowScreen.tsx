import React, { useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { FAB, ActivityIndicator, Text, Portal, Modal, TextInput, Button, Chip, SegmentedButtons, IconButton } from 'react-native-paper';
import { useLendBorrow, useCreateLendBorrow, useMarkAsRepaid } from '../../hooks/useData';
import { Card, EmptyState } from '../../components/common/Card';
import { useNavigation } from '@react-navigation/native';
import { LendBorrow } from '../../types';

export const LendBorrowScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { data: items, isLoading, refetch } = useLendBorrow();
  const createItem = useCreateLendBorrow();
  const markRepaid = useMarkAsRepaid();
  
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [filter, setFilter] = useState<'all' | 'lend' | 'borrow'>('all');
  const [formData, setFormData] = useState({
    personName: '',
    amount: '',
    type: 'lend' as 'lend' | 'borrow',
    notes: '',
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleCreate = () => {
    if (!formData.personName || !formData.amount) return;
    createItem.mutate({
      personName: formData.personName,
      amount: parseFloat(formData.amount),
      type: formData.type,
      notes: formData.notes,
      status: 'pending',
      date: new Date().toISOString(),
    });
    setModalVisible(false);
    setFormData({ personName: '', amount: '', type: 'lend', notes: '' });
  };

  const handleMarkRepaid = (id: string) => {
    markRepaid.mutate(id);
  };

  const filteredItems = items?.filter((item: LendBorrow) => {
    if (filter === 'all') return true;
    return item.type === filter;
  }) || [];

  const totalLent = items?.filter((i: LendBorrow) => i.type === 'lend' && i.status === 'pending')
    .reduce((sum: number, i: LendBorrow) => sum + i.amount, 0) || 0;
  
  const totalBorrowed = items?.filter((i: LendBorrow) => i.type === 'borrow' && i.status === 'pending')
    .reduce((sum: number, i: LendBorrow) => sum + i.amount, 0) || 0;

  const renderItem = ({ item }: { item: LendBorrow }) => (
    <Card style={styles.itemCard}>
      <View style={styles.itemHeader}>
        <View style={styles.personInfo}>
          <View style={[
            styles.avatar, 
            { backgroundColor: item.type === 'lend' ? '#DCFCE7' : '#FEE2E2' }
          ]}>
            <Text style={styles.avatarText}>
              {item.personName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={styles.personName}>{item.personName}</Text>
            <Text style={styles.date}>
              {new Date(item.date).toLocaleDateString()}
            </Text>
          </View>
        </View>
        <Chip 
          style={[
            styles.typeChip,
            { backgroundColor: item.type === 'lend' ? '#DCFCE7' : '#FEE2E2' }
          ]}
        >
          <Text style={{ color: item.type === 'lend' ? '#166534' : '#991B1B' }}>
            {item.type === 'lend' ? 'Lent' : 'Borrowed'}
          </Text>
        </Chip>
      </View>

      <View style={styles.amountRow}>
        <Text style={[
          styles.amount,
          { color: item.type === 'lend' ? '#10B981' : '#EF4444' }
        ]}>
          {item.type === 'lend' ? '+' : '-'}${item.amount.toFixed(2)}
        </Text>
        {item.status === 'repaid' && (
          <Chip style={styles.repaidChip}>Repaid</Chip>
        )}
      </View>

      {item.notes && (
        <Text style={styles.notes}>{item.notes}</Text>
      )}

      {item.status === 'pending' && (
        <View style={styles.actions}>
          <Button 
            mode="contained" 
            onPress={() => handleMarkRepaid(item.id)}
            compact
          >
            Mark as Repaid
          </Button>
        </View>
      )}
    </Card>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Total Lent</Text>
            <Text style={[styles.summaryAmount, { color: '#10B981' }]}>
              +${totalLent.toFixed(2)}
            </Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Total Borrowed</Text>
            <Text style={[styles.summaryAmount, { color: '#EF4444' }]}>
              -${totalBorrowed.toFixed(2)}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.filterContainer}>
        <SegmentedButtons
          value={filter}
          onValueChange={(v) => setFilter(v as 'all' | 'lend' | 'borrow')}
          buttons={[
            { value: 'all', label: 'All' },
            { value: 'lend', label: 'Lent' },
            { value: 'borrow', label: 'Borrowed' },
          ]}
        />
      </View>

      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={renderItem}
        ListEmptyComponent={
          <EmptyState
            title="No records"
            message="Track money you lend or borrow from friends"
            action={{
              label: 'Add Record',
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
          <Text style={styles.modalTitle}>Add Lend/Borrow</Text>
          
          <SegmentedButtons
            value={formData.type}
            onValueChange={(v) => setFormData({ ...formData, type: v as 'lend' | 'borrow' })}
            buttons={[
              { value: 'lend', label: 'I Lent' },
              { value: 'borrow', label: 'I Borrowed' },
            ]}
            style={styles.segmented}
          />

          <TextInput
            label="Person Name"
            value={formData.personName}
            onChangeText={(text) => setFormData({ ...formData, personName: text })}
            mode="outlined"
            style={styles.input}
          />

          <TextInput
            label="Amount"
            value={formData.amount}
            onChangeText={(text) => setFormData({ ...formData, amount: text })}
            mode="outlined"
            keyboardType="numeric"
            left={<TextInput.Affix text="$" />}
            style={styles.input}
          />

          <TextInput
            label="Notes (optional)"
            value={formData.notes}
            onChangeText={(text) => setFormData({ ...formData, notes: text })}
            mode="outlined"
            multiline
            style={styles.input}
          />

          <Button 
            mode="contained" 
            onPress={handleCreate}
            disabled={!formData.personName || !formData.amount}
          >
            Add Record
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
  summaryCard: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#64748B',
  },
  summaryAmount: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 4,
  },
  filterContainer: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  listContent: {
    paddingBottom: 100,
  },
  itemCard: {
    marginHorizontal: 16,
    marginBottom: 8,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  personInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1E293B',
  },
  personName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  date: {
    fontSize: 12,
    color: '#64748B',
  },
  typeChip: {
    height: 28,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  amount: {
    fontSize: 24,
    fontWeight: '700',
  },
  repaidChip: {
    marginLeft: 12,
    backgroundColor: '#E2E8F0',
  },
  notes: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 8,
  },
  actions: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: '#F59E0B',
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
  segmented: {
    marginBottom: 16,
  },
  input: {
    marginBottom: 12,
    backgroundColor: '#fff',
  },
});

export default LendBorrowScreen;
