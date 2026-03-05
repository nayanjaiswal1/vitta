import React, { useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { List, FAB, ActivityIndicator, Text, Portal, Modal, TextInput, Button, Chip } from 'react-native-paper';
import { useGroups, useCreateGroup, useAddGroupExpense, useSettleExpense } from '../../hooks/useData';
import { Card, EmptyState } from '../../components/common/Card';
import { useNavigation } from '@react-navigation/native';
import { Group, GroupExpense } from '../../types';

export const GroupsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { data: groups, isLoading, refetch } = useGroups();
  const createGroup = useCreateGroup();
  const addExpense = useAddGroupExpense();
  const settleExpense = useSettleExpense();
  
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  
  const [groupForm, setGroupForm] = useState({ name: '', members: '' });
  const [expenseForm, setExpenseForm] = useState({
    description: '',
    amount: '',
    paidBy: '',
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleCreateGroup = () => {
    if (!groupForm.name) return;
    const members = groupForm.members.split(',').map(m => m.trim()).filter(Boolean);
    createGroup.mutate({
      name: groupForm.name,
      members: members.map(name => ({ name })),
    });
    setModalVisible(false);
    setGroupForm({ name: '', members: '' });
  };

  const handleAddExpense = () => {
    if (!selectedGroup || !expenseForm.description || !expenseForm.amount) return;
    
    const memberNames = selectedGroup.members.map(m => m.name);
    const splits = memberNames.map(name => ({
      memberId: name,
      amount: parseFloat(expenseForm.amount) / memberNames.length,
      isPaid: name === expenseForm.paidBy,
    }));

    addExpense.mutate({
      groupId: selectedGroup.id,
      expense: {
        description: expenseForm.description,
        amount: parseFloat(expenseForm.amount),
        paidBy: expenseForm.paidBy || memberNames[0],
        splits,
      },
    });
    setShowExpenseModal(false);
    setExpenseForm({ description: '', amount: '', paidBy: '' });
  };

  const renderGroupItem = ({ item }: { item: Group }) => {
    const myBalance = item.expenses.reduce((sum: number, exp: GroupExpense) => {
      const mySplit = exp.splits.find(s => s.memberId === 'me');
      if (mySplit?.isPaid) return sum;
      return sum + (mySplit?.amount || 0);
    }, 0);

    return (
      <Card 
        style={styles.groupCard}
        onPress={() => navigation.navigate('GroupDetail', { id: item.id })}
      >
        <View style={styles.groupHeader}>
          <Text style={styles.groupName}>{item.name}</Text>
          <Chip 
            style={[
              styles.balanceChip, 
              { backgroundColor: myBalance >= 0 ? '#DCFCE7' : '#FEE2E2' }
            ]}
          >
            <Text style={{ color: myBalance >= 0 ? '#166534' : '#991B1B' }}>
              {myBalance >= 0 ? 'you are owed' : 'you owe'} ${Math.abs(myBalance).toFixed(2)}
            </Text>
          </Chip>
        </View>

        <View style={styles.groupInfo}>
          <Text style={styles.memberCount}>{item.members.length} members</Text>
          <Text style={styles.expenseCount}>{item.expenses.length} expenses</Text>
        </View>

        <View style={styles.quickActions}>
          <Button 
            mode="outlined" 
            icon="plus" 
            onPress={() => {
              setSelectedGroup(item);
              setShowExpenseModal(true);
            }}
            compact
          >
            Add Expense
          </Button>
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
        data={groups}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={renderGroupItem}
        ListEmptyComponent={
          <EmptyState
            title="No groups yet"
            message="Create a group to split expenses with friends"
            action={{
              label: 'Create Group',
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
          <Text style={styles.modalTitle}>Create Group</Text>
          
          <TextInput
            label="Group Name"
            value={groupForm.name}
            onChangeText={(text) => setGroupForm({ ...groupForm, name: text })}
            mode="outlined"
            style={styles.input}
          />

          <TextInput
            label="Members (comma separated)"
            value={groupForm.members}
            onChangeText={(text) => setGroupForm({ ...groupForm, members: text })}
            mode="outlined"
            placeholder="John, Jane, Bob"
            style={styles.input}
          />

          <Button 
            mode="contained" 
            onPress={handleCreateGroup}
            disabled={!groupForm.name}
          >
            Create Group
          </Button>
        </Modal>

        <Modal
          visible={showExpenseModal}
          onDismiss={() => setShowExpenseModal(false)}
          contentContainerStyle={styles.modal}
        >
          <Text style={styles.modalTitle}>Add Expense to {selectedGroup?.name}</Text>
          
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

          {selectedGroup && selectedGroup.members.length > 0 && (
            <>
              <Text style={styles.label}>Paid by</Text>
              <FlatList
                horizontal
                data={selectedGroup.members}
                keyExtractor={(item) => item.id}
                showsHorizontalScrollIndicator={false}
                renderItem={({ item }) => (
                  <Chip
                    selected={expenseForm.paidBy === item.name}
                    onPress={() => setExpenseForm({ ...expenseForm, paidBy: item.name })}
                    style={styles.memberChip}
                  >
                    {item.name}
                  </Chip>
                )}
              />
            </>
          )}

          <Button 
            mode="contained" 
            onPress={handleAddExpense}
            disabled={!expenseForm.description || !expenseForm.amount}
            style={styles.createButton}
          >
            Add Expense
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
  groupCard: {
    marginBottom: 12,
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  groupName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1E293B',
  },
  balanceChip: {
    height: 28,
  },
  groupInfo: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  memberCount: {
    fontSize: 13,
    color: '#64748B',
    marginRight: 16,
  },
  expenseCount: {
    fontSize: 13,
    color: '#64748B',
  },
  quickActions: {
    flexDirection: 'row',
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: '#EC4899',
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
  memberChip: {
    marginRight: 8,
  },
  createButton: {
    marginTop: 16,
  },
});

export default GroupsScreen;
