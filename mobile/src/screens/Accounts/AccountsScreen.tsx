import React, { useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { Searchbar, FAB, ActivityIndicator, Text, SegmentedButtons, Portal, Modal, TextInput, Button } from 'react-native-paper';
import { useAccounts, useCreateAccount, useParseMessage } from '../../hooks/useData';
import { AccountItem } from '../../components/accounts/AccountItem';
import { EmptyState } from '../../components/common/Card';
import { useNavigation } from '@react-navigation/native';
import { Account } from '../../types';

export const AccountsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { data: accounts, isLoading, refetch } = useAccounts();
  const createAccount = useCreateAccount();
  const parseMessage = useParseMessage();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [createMode, setCreateMode] = useState<'manual' | 'auto'>('manual');
  const [autoMessage, setAutoMessage] = useState('');
  const [parsedData, setParsedData] = useState<any>(null);
  const [isParsing, setIsParsing] = useState(false);

  // Manual form state
  const [formData, setFormData] = useState({
    name: '',
    type: 'bank' as Account['type'],
    balance: '',
    currency: 'USD',
    bankName: '',
    accountNumber: '',
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const filteredAccounts = accounts?.filter((a: Account) =>
    a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.bankName?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const handleAutoParse = async () => {
    if (!autoMessage.trim()) return;
    setIsParsing(true);
    try {
      const result = await parseMessage.mutateAsync(autoMessage);
      setParsedData(result);
    } catch (error) {
      console.error('Parse error:', error);
    }
    setIsParsing(false);
  };

  const handleCreateAutoAccount = () => {
    if (!parsedData) return;
    createAccount.mutate({
      ...parsedData.account,
      isAutoCreated: true,
    });
    setModalVisible(false);
    setAutoMessage('');
    setParsedData(null);
  };

  const handleManualCreate = () => {
    if (!formData.name || !formData.balance) return;
    createAccount.mutate({
      ...formData,
      balance: parseFloat(formData.balance),
    });
    setModalVisible(false);
    setFormData({
      name: '',
      type: 'bank',
      balance: '',
      currency: 'USD',
      bankName: '',
      accountNumber: '',
    });
  };

  const getTotalBalance = () => {
    return accounts?.reduce((sum: number, a: Account) => sum + a.balance, 0) || 0;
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
      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Total Balance</Text>
        <Text style={styles.summaryAmount}>${getTotalBalance().toFixed(2)}</Text>
        <Text style={styles.summaryCount}>{accounts?.length || 0} accounts</Text>
      </View>

      <Searchbar
        placeholder="Search accounts..."
        onChangeText={setSearchQuery}
        value={searchQuery}
        style={styles.searchbar}
      />

      <FlatList
        data={filteredAccounts}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => (
          <AccountItem
            account={item}
            onPress={() => navigation.navigate('AccountDetail', { id: item.id })}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            title="No accounts"
            message="Add your bank accounts, wallets, and more"
            action={{
              label: 'Add Account',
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
          <Text style={styles.modalTitle}>Add Account</Text>
          
          <SegmentedButtons
            value={createMode}
            onValueChange={(v) => setCreateMode(v as 'manual' | 'auto')}
            buttons={[
              { value: 'manual', label: 'Manual' },
              { value: 'auto', label: 'AI Auto' },
            ]}
            style={styles.segmented}
          />

          {createMode === 'manual' ? (
            <View style={styles.form}>
              <TextInput
                label="Account Name"
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
                mode="outlined"
                style={styles.input}
              />
              
              <TextInput
                label="Initial Balance"
                value={formData.balance}
                onChangeText={(text) => setFormData({ ...formData, balance: text })}
                mode="outlined"
                keyboardType="numeric"
                style={styles.input}
              />

              <TextInput
                label="Bank Name (optional)"
                value={formData.bankName}
                onChangeText={(text) => setFormData({ ...formData, bankName: text })}
                mode="outlined"
                style={styles.input}
              />

              <Button 
                mode="contained" 
                onPress={handleManualCreate}
                disabled={!formData.name || !formData.balance}
              >
                Create Account
              </Button>
            </View>
          ) : (
            <View style={styles.form}>
              <Text style={styles.autoHint}>
                Try: "Add my Chase account with $5000" or "Create a wallet with $100"
              </Text>
              
              <TextInput
                label="Describe your account"
                value={autoMessage}
                onChangeText={setAutoMessage}
                mode="outlined"
                multiline
                numberOfLines={3}
                style={styles.input}
              />

              <Button 
                mode="contained" 
                onPress={handleAutoParse}
                loading={isParsing}
                disabled={!autoMessage.trim() || isParsing}
              >
                Parse
              </Button>

              {parsedData && (
                <View style={styles.parsedPreview}>
                  <Text style={styles.parsedTitle}>Preview:</Text>
                  <Text>Name: {parsedData.account?.name}</Text>
                  <Text>Type: {parsedData.account?.type}</Text>
                  <Text>Balance: ${parsedData.account?.balance}</Text>
                  <Button 
                    mode="contained" 
                    onPress={handleCreateAutoAccount}
                    style={styles.createButton}
                  >
                    Create Account
                  </Button>
                </View>
              )}
            </View>
          )}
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
    backgroundColor: '#2563EB',
    margin: 16,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  summaryAmount: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
    marginVertical: 4,
  },
  summaryCount: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  searchbar: {
    marginHorizontal: 16,
    borderRadius: 12,
    elevation: 0,
    backgroundColor: '#fff',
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
  modal: {
    backgroundColor: '#fff',
    margin: 20,
    padding: 20,
    borderRadius: 16,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
  },
  segmented: {
    marginBottom: 16,
  },
  form: {
    gap: 12,
  },
  input: {
    backgroundColor: '#fff',
  },
  autoHint: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 8,
  },
  parsedPreview: {
    marginTop: 16,
    padding: 12,
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
  },
  parsedTitle: {
    fontWeight: '600',
    marginBottom: 8,
  },
  createButton: {
    marginTop: 12,
  },
});

export default AccountsScreen;
