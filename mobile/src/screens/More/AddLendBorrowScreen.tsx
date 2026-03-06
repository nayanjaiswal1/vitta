import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Text, TextInput, Button, SegmentedButtons } from 'react-native-paper';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useCreateLendBorrow } from '../../hooks/useData';

export const AddLendBorrowScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const prefill = route.params?.prefill;

  const createItem = useCreateLendBorrow();

  const [type, setType] = useState<'lend' | 'borrow'>('lend');
  const [personName, setPersonName] = useState('');
  const [amount, setAmount] = useState(prefill?.amount?.toString() || '');
  const [notes, setNotes] = useState(prefill?.notes || '');

  const handleSave = () => {
    if (!personName.trim() || !amount) {
      Alert.alert('Missing Fields', 'Please fill in person name and amount.');
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount.');
      return;
    }

    createItem.mutate(
      {
        personName: personName.trim(),
        amount: parsedAmount,
        type,
        notes: notes || undefined,
        status: 'pending',
        date: new Date().toISOString(),
      },
      {
        onSuccess: () => navigation.goBack(),
        onError: () => Alert.alert('Error', 'Failed to create record.'),
      }
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.sectionLabel}>Type</Text>
        <SegmentedButtons
          value={type}
          onValueChange={(v) => setType(v as 'lend' | 'borrow')}
          buttons={[
            { value: 'lend', label: 'I Lent Money' },
            { value: 'borrow', label: 'I Borrowed' },
          ]}
          style={styles.segmented}
        />

        {/* Visual indicator */}
        <View
          style={[
            styles.indicator,
            { backgroundColor: type === 'lend' ? '#DCFCE7' : '#FEE2E2' },
          ]}
        >
          <Text style={[styles.indicatorText, { color: type === 'lend' ? '#166534' : '#991B1B' }]}>
            {type === 'lend'
              ? 'You lent money to someone — they owe you'
              : 'You borrowed money from someone — you owe them'}
          </Text>
        </View>

        <TextInput
          label="Person Name"
          value={personName}
          onChangeText={setPersonName}
          mode="outlined"
          autoCapitalize="words"
          style={styles.input}
          left={<TextInput.Icon icon="account" />}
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
          label="Notes (optional)"
          value={notes}
          onChangeText={setNotes}
          mode="outlined"
          multiline
          numberOfLines={3}
          placeholder="e.g. Dinner split, Car repair..."
          style={styles.input}
        />

        <View style={styles.actions}>
          <Button mode="outlined" onPress={() => navigation.goBack()} style={styles.cancelBtn}>
            Cancel
          </Button>
          <Button
            mode="contained"
            onPress={handleSave}
            loading={createItem.isPending}
            disabled={createItem.isPending}
            style={[
              styles.saveBtn,
              { backgroundColor: type === 'lend' ? '#10B981' : '#EF4444' },
            ]}
          >
            Save Record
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
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 8,
  },
  segmented: {
    marginBottom: 16,
  },
  indicator: {
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
  },
  indicatorText: {
    fontSize: 13,
    textAlign: 'center',
    fontWeight: '500',
  },
  input: {
    marginBottom: 16,
    backgroundColor: '#fff',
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
  },
});

export default AddLendBorrowScreen;
