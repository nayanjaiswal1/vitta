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
  SegmentedButtons,
  Chip,
  ActivityIndicator,
} from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useCreateTransaction, useAccounts, useCategories } from '../../hooks/useData';

const TRANSACTION_TYPES = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
];

export const AddTransactionScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const prefill = route.params?.prefill;

  const { data: accounts, isLoading: accountsLoading } = useAccounts();
  const { data: categories } = useCategories();
  const createTransaction = useCreateTransaction();

  const [type, setType] = useState<string>('expense');
  const [amount, setAmount] = useState(prefill?.amount?.toString() || '');
  const [description, setDescription] = useState(prefill?.description || '');
  const [merchant, setMerchant] = useState(prefill?.merchant || '');
  const [selectedAccount, setSelectedAccount] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');

  const handleSave = () => {
    if (!amount || !selectedAccount) {
      Alert.alert('Missing Fields', 'Please fill in amount and select an account.');
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount.');
      return;
    }

    createTransaction.mutate(
      {
        type,
        amount: parsedAmount,
        description: description || merchant,
        merchant: merchant || undefined,
        accountId: selectedAccount,
        categoryId: selectedCategory || undefined,
        date: new Date(date).toISOString(),
        notes: notes || undefined,
      },
      {
        onSuccess: () => {
          navigation.goBack();
        },
        onError: () => {
          Alert.alert('Error', 'Failed to create transaction. Please try again.');
        },
      }
    );
  };

  if (accountsLoading) {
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
        <Text style={styles.sectionLabel}>Type</Text>
        <SegmentedButtons
          value={type}
          onValueChange={setType}
          buttons={TRANSACTION_TYPES}
          style={styles.segmented}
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

        <TextInput
          label="Merchant / Payee"
          value={merchant}
          onChangeText={setMerchant}
          mode="outlined"
          style={styles.input}
        />

        <TextInput
          label="Description (optional)"
          value={description}
          onChangeText={setDescription}
          mode="outlined"
          style={styles.input}
        />

        <TextInput
          label="Date"
          value={date}
          onChangeText={setDate}
          mode="outlined"
          placeholder="YYYY-MM-DD"
          style={styles.input}
        />

        <Text style={styles.sectionLabel}>Account</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {accounts?.map((acc: any) => (
            <Chip
              key={acc.id}
              selected={selectedAccount === acc.id}
              onPress={() => setSelectedAccount(acc.id)}
              style={styles.chip}
              selectedColor="#2563EB"
            >
              {acc.name}
            </Chip>
          ))}
        </ScrollView>

        {categories && categories.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>Category (optional)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
              {categories.map((cat: any) => (
                <Chip
                  key={cat.id}
                  selected={selectedCategory === cat.id}
                  onPress={() =>
                    setSelectedCategory(selectedCategory === cat.id ? '' : cat.id)
                  }
                  style={styles.chip}
                  selectedColor="#2563EB"
                >
                  {cat.name}
                </Chip>
              ))}
            </ScrollView>
          </>
        )}

        <TextInput
          label="Notes (optional)"
          value={notes}
          onChangeText={setNotes}
          mode="outlined"
          multiline
          numberOfLines={3}
          style={styles.input}
        />

        <View style={styles.actions}>
          <Button mode="outlined" onPress={() => navigation.goBack()} style={styles.cancelBtn}>
            Cancel
          </Button>
          <Button
            mode="contained"
            onPress={handleSave}
            loading={createTransaction.isPending}
            disabled={createTransaction.isPending}
            style={styles.saveBtn}
          >
            Save
          </Button>
        </View>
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
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 8,
    marginTop: 8,
  },
  segmented: {
    marginBottom: 16,
  },
  input: {
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  chipScroll: {
    marginBottom: 16,
  },
  chip: {
    marginRight: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelBtn: {
    flex: 1,
    borderColor: '#E2E8F0',
  },
  saveBtn: {
    flex: 1,
    backgroundColor: '#2563EB',
  },
});

export default AddTransactionScreen;
