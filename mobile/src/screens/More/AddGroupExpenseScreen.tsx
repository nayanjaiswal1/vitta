import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import {
  Text,
  TextInput,
  Button,
  Chip,
  ActivityIndicator,
} from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useGroups, useCreateGroup, useAddGroupExpense } from '../../hooks/useData';

export const AddGroupExpenseScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const prefill = route.params?.prefill;

  const { data: groups, isLoading } = useGroups();
  const createGroup = useCreateGroup();
  const addExpense = useAddGroupExpense();

  const [step, setStep] = useState<'select' | 'new' | 'expense'>('select');
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupMembers, setNewGroupMembers] = useState('');

  const [description, setDescription] = useState(prefill?.description || '');
  const [amount, setAmount] = useState(prefill?.amount?.toString() || '');
  const [paidBy, setPaidBy] = useState('');

  const selectedGroup = groups?.find((g: any) => g.id === selectedGroupId);

  const handleCreateAndProceed = async () => {
    if (!newGroupName.trim()) return;
    const members = newGroupMembers
      .split(',')
      .map((m: string) => m.trim())
      .filter(Boolean);
    createGroup.mutate(
      { name: newGroupName, members: members.map((name: string) => ({ name })) },
      {
        onSuccess: (data: any) => {
          setSelectedGroupId(data.id);
          setStep('expense');
        },
      }
    );
  };

  const handleAddExpense = () => {
    if (!selectedGroup || !description || !amount) return;

    const memberNames = selectedGroup.members.map((m: any) => m.name);
    const parsedAmount = parseFloat(amount);
    const splits = memberNames.map((name: string) => ({
      memberId: name,
      amount: parsedAmount / memberNames.length,
      isPaid: name === paidBy,
    }));

    addExpense.mutate(
      {
        groupId: selectedGroupId,
        expense: {
          description,
          amount: parsedAmount,
          paidBy: paidBy || memberNames[0] || 'me',
          splits,
          date: new Date().toISOString(),
        },
      },
      {
        onSuccess: () => {
          navigation.goBack();
        },
        onError: () => Alert.alert('Error', 'Failed to add expense.'),
      }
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
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {step === 'select' && (
          <>
            <Text style={styles.title}>Select Group</Text>
            {groups && groups.length > 0 ? (
              <>
                {groups.map((group: any) => (
                  <Chip
                    key={group.id}
                    selected={selectedGroupId === group.id}
                    onPress={() => {
                      setSelectedGroupId(group.id);
                    }}
                    style={styles.groupChip}
                    selectedColor="#EC4899"
                  >
                    {group.name} ({group.members?.length || 0} members)
                  </Chip>
                ))}
                <Button
                  mode="contained"
                  onPress={() => setStep('expense')}
                  disabled={!selectedGroupId}
                  style={styles.nextBtn}
                >
                  Continue
                </Button>
                <Button mode="text" onPress={() => setStep('new')} style={styles.newGroupBtn}>
                  Create new group
                </Button>
              </>
            ) : (
              <>
                <Text style={styles.noGroups}>No groups yet.</Text>
                <Button mode="contained" onPress={() => setStep('new')} style={styles.nextBtn}>
                  Create a Group
                </Button>
              </>
            )}
          </>
        )}

        {step === 'new' && (
          <>
            <Text style={styles.title}>New Group</Text>
            <TextInput
              label="Group Name"
              value={newGroupName}
              onChangeText={setNewGroupName}
              mode="outlined"
              style={styles.input}
            />
            <TextInput
              label="Members (comma separated)"
              value={newGroupMembers}
              onChangeText={setNewGroupMembers}
              mode="outlined"
              placeholder="John, Jane, Bob"
              style={styles.input}
            />
            <View style={styles.actions}>
              <Button mode="outlined" onPress={() => setStep('select')} style={styles.backBtn}>
                Back
              </Button>
              <Button
                mode="contained"
                onPress={handleCreateAndProceed}
                loading={createGroup.isPending}
                disabled={!newGroupName.trim() || createGroup.isPending}
                style={styles.nextBtn2}
              >
                Create & Add Expense
              </Button>
            </View>
          </>
        )}

        {step === 'expense' && selectedGroup && (
          <>
            <Text style={styles.title}>Add Expense to {selectedGroup.name}</Text>

            <TextInput
              label="Description"
              value={description}
              onChangeText={setDescription}
              mode="outlined"
              style={styles.input}
            />

            <TextInput
              label="Amount"
              value={amount}
              onChangeText={setAmount}
              mode="outlined"
              keyboardType="decimal-pad"
              left={<TextInput.Affix text="$" />}
              style={styles.input}
            />

            {selectedGroup.members && selectedGroup.members.length > 0 && (
              <>
                <Text style={styles.label}>Paid by</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
                  {selectedGroup.members.map((member: any) => (
                    <Chip
                      key={member.id}
                      selected={paidBy === member.name}
                      onPress={() => setPaidBy(member.name)}
                      style={styles.memberChip}
                      selectedColor="#EC4899"
                    >
                      {member.name}
                    </Chip>
                  ))}
                </ScrollView>
              </>
            )}

            {amount && selectedGroup.members && (
              <View style={styles.splitPreview}>
                <Text style={styles.splitTitle}>Each person owes:</Text>
                <Text style={styles.splitAmount}>
                  ${(parseFloat(amount) / (selectedGroup.members.length || 1)).toFixed(2)}
                </Text>
              </View>
            )}

            <View style={styles.actions}>
              <Button mode="outlined" onPress={() => setStep('select')} style={styles.backBtn}>
                Back
              </Button>
              <Button
                mode="contained"
                onPress={handleAddExpense}
                loading={addExpense.isPending}
                disabled={!description || !amount || addExpense.isPending}
                style={styles.nextBtn2}
              >
                Add Expense
              </Button>
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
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
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 20,
  },
  groupChip: {
    marginBottom: 10,
    paddingVertical: 4,
  },
  noGroups: {
    color: '#94A3B8',
    textAlign: 'center',
    marginBottom: 20,
  },
  nextBtn: {
    backgroundColor: '#EC4899',
    marginTop: 16,
  },
  newGroupBtn: {
    marginTop: 8,
  },
  input: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 8,
  },
  chipRow: {
    marginBottom: 16,
  },
  memberChip: {
    marginRight: 8,
  },
  splitPreview: {
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  splitTitle: {
    fontSize: 13,
    color: '#64748B',
  },
  splitAmount: {
    fontSize: 28,
    fontWeight: '700',
    color: '#10B981',
    marginTop: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  backBtn: {
    flex: 1,
    borderColor: '#E2E8F0',
  },
  nextBtn2: {
    flex: 2,
    backgroundColor: '#EC4899',
  },
});

export default AddGroupExpenseScreen;
