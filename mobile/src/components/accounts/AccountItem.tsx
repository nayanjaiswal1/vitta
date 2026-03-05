import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, IconButton } from 'react-native-paper';
import { Account } from '../../types';

interface AccountItemProps {
  account: Account;
  onPress?: () => void;
}

const getAccountIcon = (type: Account['type']) => {
  switch (type) {
    case 'bank':
      return 'bank';
    case 'wallet':
      return 'wallet';
    case 'cash':
      return 'cash';
    case 'card':
      return 'credit-card';
    case 'investment':
      return 'chart-line';
    default:
      return 'wallet';
  }
};

const getAccountColor = (type: Account['type']) => {
  switch (type) {
    case 'bank':
      return '#2563EB';
    case 'wallet':
      return '#10B981';
    case 'cash':
      return '#F59E0B';
    case 'card':
      return '#EF4444';
    case 'investment':
      return '#8B5CF6';
    default:
      return '#64748B';
  }
};

export const AccountItem: React.FC<AccountItemProps> = ({ account, onPress }) => {
  const iconColor = getAccountColor(account.type);
  
  return (
    <TouchableOpacity 
      style={styles.container} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.iconContainer, { backgroundColor: iconColor + '20' }]}>
        <IconButton 
          icon={getAccountIcon(account.type)} 
          iconColor={iconColor} 
          size={28} 
        />
      </View>
      
      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={1}>{account.name}</Text>
        <Text style={styles.type}>
          {account.bankName || account.type.charAt(0).toUpperCase() + account.type.slice(1)}
        </Text>
      </View>
      
      <View style={styles.balanceContainer}>
        <Text style={[
          styles.balance, 
          { color: account.balance >= 0 ? '#10B981' : '#EF4444' }
        ]}>
          ${account.balance.toFixed(2)}
        </Text>
        {account.isAutoCreated && (
          <View style={styles.autoTag}>
            <Text style={styles.autoTagText}>Auto</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginHorizontal: 16,
    marginVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  iconContainer: {
    borderRadius: 12,
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  type: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  balanceContainer: {
    alignItems: 'flex-end',
  },
  balance: {
    fontSize: 18,
    fontWeight: '700',
  },
  autoTag: {
    backgroundColor: '#2563EB20',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
  },
  autoTagText: {
    fontSize: 10,
    color: '#2563EB',
    fontWeight: '500',
  },
});

export default AccountItem;
