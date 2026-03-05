import React from 'react';
import { View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Text, IconButton, Menu, Divider, Checkbox } from 'react-native-paper';
import { Transaction } from '../../types';
import { Amount } from '../common/Card';

interface TransactionItemProps {
  transaction: Transaction;
  onPress?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onConvertToGroup?: () => void;
  onConvertToLendBorrow?: () => void;
  selected?: boolean;
  onSelect?: () => void;
  selectMode?: boolean;
}

export const TransactionItem: React.FC<TransactionItemProps> = ({
  transaction,
  onPress,
  onEdit,
  onDelete,
  onConvertToGroup,
  onConvertToLendBorrow,
  selected,
  onSelect,
  selectMode,
}) => {
  const [menuVisible, setMenuVisible] = React.useState(false);
  
  const getTypeColor = () => {
    switch (transaction.type) {
      case 'income':
        return '#10B981';
      case 'expense':
        return '#EF4444';
      case 'transfer':
        return '#6366F1';
      case 'lend':
        return '#F59E0B';
      case 'borrow':
        return '#8B5CF6';
      case 'group':
        return '#EC4899';
      default:
        return '#64748B';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getTypeIcon = () => {
    switch (transaction.type) {
      case 'income':
        return 'arrow-down';
      case 'expense':
        return 'arrow-up';
      case 'transfer':
        return 'swap-horizontal';
      case 'lend':
        return 'hand-left';
      case 'borrow':
        return 'hand-right';
      case 'group':
        return 'account-group';
      default:
        return 'currency-usd';
    }
  };

  const handleConvertToGroup = () => {
    setMenuVisible(false);
    Alert.alert(
      'Convert to Group Expense',
      `Create a group expense for $${transaction.amount}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Create', onPress: onConvertToGroup },
      ]
    );
  };

  const handleConvertToLendBorrow = () => {
    setMenuVisible(false);
    Alert.alert(
      'Convert to Lend/Borrow',
      `Create a lend/borrow record for $${transaction.amount}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Create', onPress: onConvertToLendBorrow },
      ]
    );
  };

  return (
    <TouchableOpacity 
      style={styles.container} 
      onPress={selectMode ? onSelect : onPress}
      activeOpacity={0.7}
    >
      {selectMode && (
        <Checkbox.Android
          status={selected ? 'checked' : 'unchecked'}
          onPress={onSelect}
          style={styles.checkbox}
        />
      )}
      <View style={[styles.iconContainer, { backgroundColor: getTypeColor() + '20' }]}>
        <IconButton icon={getTypeIcon()} iconColor={getTypeColor()} size={24} />
      </View>
      
      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={styles.merchant} numberOfLines={1}>
            {transaction.merchant || transaction.description || 'Transaction'}
          </Text>
          <Amount 
            amount={transaction.amount} 
            type={transaction.type === 'income' ? 'income' : 'expense'} 
          />
        </View>
        
        <View style={styles.bottomRow}>
          <Text style={styles.category}>
            {transaction.category?.name || 'Uncategorized'}
          </Text>
          <Text style={styles.date}>{formatDate(transaction.date)}</Text>
        </View>

        {transaction.items && transaction.items.length > 0 && (
          <View style={styles.itemsContainer}>
            {transaction.items.slice(0, 2).map((item, index) => (
              <Text key={item.id} style={styles.itemText} numberOfLines={1}>
                • {item.name} - ${item.amount.toFixed(2)}
              </Text>
            ))}
            {transaction.items.length > 2 && (
              <Text style={styles.moreItems}>
                +{transaction.items.length - 2} more items
              </Text>
            )}
          </View>
        )}
      </View>

      <Menu
        visible={menuVisible}
        onDismiss={() => setMenuVisible(false)}
        anchor={
          <IconButton
            icon="dots-vertical"
            size={20}
            onPress={() => setMenuVisible(true)}
          />
        }
      >
        <Menu.Item 
          onPress={() => { setMenuVisible(false); onEdit?.(); }} 
          title="Edit"
          leadingIcon="pencil"
        />
        <Divider />
        <Menu.Item 
          onPress={handleConvertToGroup} 
          title="Convert to Group Expense"
          leadingIcon="account-group"
        />
        <Menu.Item 
          onPress={handleConvertToLendBorrow} 
          title="Convert to Lend/Borrow"
          leadingIcon="hand-left"
        />
        <Divider />
        <Menu.Item 
          onPress={() => { 
            setMenuVisible(false);
            Alert.alert('Delete', 'Are you sure?', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: onDelete },
            ]);
          }} 
          title="Delete"
          leadingIcon="delete"
          titleStyle={{ color: '#EF4444' }}
        />
      </Menu>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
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
  checkbox: {
    marginRight: 8,
  },
  iconContainer: {
    borderRadius: 12,
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  merchant: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1E293B',
    flex: 1,
    marginRight: 8,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  category: {
    fontSize: 13,
    color: '#64748B',
  },
  date: {
    fontSize: 13,
    color: '#64748B',
  },
  itemsContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  itemText: {
    fontSize: 12,
    color: '#64748B',
    marginVertical: 2,
  },
  moreItems: {
    fontSize: 12,
    color: '#2563EB',
    marginTop: 4,
  },
});

export default TransactionItem;
