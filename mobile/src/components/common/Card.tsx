import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: any;
}

export const Card: React.FC<CardProps> = ({ children, onPress, style }) => {
  const theme = useTheme();
  
  if (onPress) {
    return (
      <TouchableOpacity 
        style={[styles.card, { backgroundColor: theme.colors.surface }, style]} 
        onPress={onPress}
        activeOpacity={0.7}
      >
        {children}
      </TouchableOpacity>
    );
  }
  
  return (
    <View style={[styles.card, { backgroundColor: theme.colors.surface }, style]}>
      {children}
    </View>
  );
};

interface AmountProps {
  amount: number;
  type?: 'income' | 'expense' | 'neutral';
  size?: 'small' | 'medium' | 'large';
}

export const Amount: React.FC<AmountProps> = ({ amount, type = 'neutral', size = 'medium' }) => {
  const theme = useTheme();
  
  const getColor = () => {
    if (type === 'income') return theme.colors.primary;
    if (type === 'expense') return '#EF4444';
    return theme.colors.onSurface;
  };
  
  const getSize = () => {
    if (size === 'small') return 14;
    if (size === 'large') return 24;
    return 18;
  };
  
  const prefix = type === 'income' ? '+' : type === 'expense' ? '-' : '';
  
  return (
    <Text style={{ color: getColor(), fontSize: getSize(), fontWeight: '600' }}>
      {prefix}${Math.abs(amount).toFixed(2)}
    </Text>
  );
};

interface EmptyStateProps {
  icon?: string;
  title: string;
  message?: string;
  action?: {
    label: string;
    onPress: () => void;
  };
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, message, action }) => {
  const theme = useTheme();
  
  return (
    <View style={styles.emptyContainer}>
      <Text style={[styles.emptyTitle, { color: theme.colors.onSurface }]}>{title}</Text>
      {message && (
        <Text style={[styles.emptyMessage, { color: theme.colors.onSurfaceVariant }]}>
          {message}
        </Text>
      )}
      {action && (
        <TouchableOpacity 
          style={[styles.emptyButton, { backgroundColor: theme.colors.primary }]}
          onPress={action.onPress}
        >
          <Text style={styles.emptyButtonText}>{action.label}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptyMessage: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
  },
  emptyButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  emptyButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});
