import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text } from 'react-native-paper';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import useStore from '../../store';

// Auth
import { LoginScreen } from '../../screens/Auth/LoginScreen';
import { RegisterScreen } from '../../screens/Auth/RegisterScreen';

// Main tabs
import { DashboardScreen } from '../../screens/Dashboard/DashboardScreen';
import { TransactionsScreen } from '../../screens/Transactions/TransactionsScreen';
import { AccountsScreen } from '../../screens/Accounts/AccountsScreen';
import { BudgetsScreen } from '../../screens/Budget/BudgetsScreen';

// Transaction stack
import { TransactionDetailScreen } from '../../screens/Transactions/TransactionDetailScreen';
import { AddTransactionScreen } from '../../screens/Transactions/AddTransactionScreen';
import { EditTransactionScreen } from '../../screens/Transactions/EditTransactionScreen';
import { TransactionChatScreen } from '../../screens/Transactions/TransactionChatScreen';

// Account stack
import { AccountDetailScreen } from '../../screens/Accounts/AccountDetailScreen';

// Budget stack
import { BudgetDetailScreen } from '../../screens/Budget/BudgetDetailScreen';

// More stack
import { GroupsScreen } from '../../screens/More/GroupsScreen';
import { GroupDetailScreen } from '../../screens/More/GroupDetailScreen';
import { AddGroupExpenseScreen } from '../../screens/More/AddGroupExpenseScreen';
import { LendBorrowScreen } from '../../screens/More/LendBorrowScreen';
import { AddLendBorrowScreen } from '../../screens/More/AddLendBorrowScreen';
import { AnalyticsScreen } from '../../screens/More/AnalyticsScreen';
import { SettingsScreen } from '../../screens/More/SettingsScreen';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const headerStyle = {
  backgroundColor: '#fff',
  elevation: 0,
  shadowOpacity: 0,
};

const screenOptions = {
  headerStyle,
  headerTintColor: '#1E293B',
  headerTitleStyle: { fontWeight: '600' as const },
};

// ──────────────────────────────────────────────
// Auth Stack
// ──────────────────────────────────────────────
function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ ...screenOptions, headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen
        name="Register"
        component={RegisterScreen}
        options={{ headerShown: true, title: 'Create Account' }}
      />
    </Stack.Navigator>
  );
}

// ──────────────────────────────────────────────
// Dashboard Stack
// ──────────────────────────────────────────────
function DashboardStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name="Home" component={DashboardScreen} options={{ title: 'Dashboard' }} />
      <Stack.Screen
        name="TransactionDetail"
        component={TransactionDetailScreen}
        options={{ title: 'Transaction' }}
      />
    </Stack.Navigator>
  );
}

// ──────────────────────────────────────────────
// Transactions Stack
// ──────────────────────────────────────────────
function TransactionsStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="TransactionList"
        component={TransactionsScreen}
        options={{ title: 'Transactions' }}
      />
      <Stack.Screen
        name="TransactionDetail"
        component={TransactionDetailScreen}
        options={{ title: 'Transaction' }}
      />
      <Stack.Screen
        name="AddTransaction"
        component={AddTransactionScreen}
        options={{ title: 'Add Transaction' }}
      />
      <Stack.Screen
        name="TransactionChat"
        component={TransactionChatScreen}
        options={{ title: 'Transaction Chat' }}
      />
      <Stack.Screen
        name="EditTransaction"
        component={EditTransactionScreen}
        options={{ title: 'Edit Transaction' }}
      />
    </Stack.Navigator>
  );
}

// ──────────────────────────────────────────────
// Accounts Stack
// ──────────────────────────────────────────────
function AccountsStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name="AccountList" component={AccountsScreen} options={{ title: 'Accounts' }} />
      <Stack.Screen
        name="AccountDetail"
        component={AccountDetailScreen}
        options={{ title: 'Account' }}
      />
      <Stack.Screen
        name="TransactionDetail"
        component={TransactionDetailScreen}
        options={{ title: 'Transaction' }}
      />
    </Stack.Navigator>
  );
}

// ──────────────────────────────────────────────
// Budget Stack
// ──────────────────────────────────────────────
function BudgetStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name="BudgetList" component={BudgetsScreen} options={{ title: 'Budgets' }} />
      <Stack.Screen
        name="BudgetDetail"
        component={BudgetDetailScreen}
        options={{ title: 'Budget Detail' }}
      />
    </Stack.Navigator>
  );
}

// ──────────────────────────────────────────────
// More Main Screen
// ──────────────────────────────────────────────
function MoreMainScreen({ navigation }: any) {
  const menuItems = [
    {
      title: 'Group Expenses',
      subtitle: 'Split expenses with friends',
      icon: 'account-group',
      color: '#EC4899',
      bg: '#FDF2F8',
      screen: 'Groups',
    },
    {
      title: 'Lend & Borrow',
      subtitle: 'Track money between people',
      icon: 'hand-left',
      color: '#F59E0B',
      bg: '#FFFBEB',
      screen: 'LendBorrow',
    },
    {
      title: 'Analytics',
      subtitle: 'Spending breakdown & trends',
      icon: 'chart-pie',
      color: '#2563EB',
      bg: '#EFF6FF',
      screen: 'Analytics',
    },
    {
      title: 'Settings',
      subtitle: 'Preferences & account',
      icon: 'cog-outline',
      color: '#64748B',
      bg: '#F8FAFC',
      screen: 'Settings',
    },
  ];

  return (
    <View style={moreStyles.container}>
      {menuItems.map((item) => (
        <TouchableOpacity
          key={item.screen}
          style={moreStyles.menuItem}
          onPress={() => navigation.navigate(item.screen)}
          activeOpacity={0.7}
        >
          <View style={[moreStyles.iconBox, { backgroundColor: item.bg }]}>
            <MaterialCommunityIcons name={item.icon} size={28} color={item.color} />
          </View>
          <View style={moreStyles.menuText}>
            <Text style={moreStyles.menuTitle}>{item.title}</Text>
            <Text style={moreStyles.menuSubtitle}>{item.subtitle}</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color="#CBD5E1" />
        </TouchableOpacity>
      ))}
    </View>
  );
}

const moreStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    padding: 16,
    paddingTop: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  menuText: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  menuSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
});

// ──────────────────────────────────────────────
// More Stack
// ──────────────────────────────────────────────
function MoreStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name="MoreMain" component={MoreMainScreen} options={{ title: 'More' }} />
      <Stack.Screen name="Groups" component={GroupsScreen} options={{ title: 'Group Expenses' }} />
      <Stack.Screen
        name="GroupDetail"
        component={GroupDetailScreen}
        options={{ title: 'Group' }}
      />
      <Stack.Screen
        name="AddGroupExpense"
        component={AddGroupExpenseScreen}
        options={{ title: 'Add Group Expense' }}
      />
      <Stack.Screen
        name="LendBorrow"
        component={LendBorrowScreen}
        options={{ title: 'Lend & Borrow' }}
      />
      <Stack.Screen
        name="AddLendBorrow"
        component={AddLendBorrowScreen}
        options={{ title: 'Add Record' }}
      />
      <Stack.Screen
        name="Analytics"
        component={AnalyticsScreen}
        options={{ title: 'Spending Analytics' }}
      />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
    </Stack.Navigator>
  );
}

// ──────────────────────────────────────────────
// Main Tab Navigator
// ──────────────────────────────────────────────
function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: string;
          switch (route.name) {
            case 'Dashboard':
              iconName = focused ? 'view-dashboard' : 'view-dashboard-outline';
              break;
            case 'Transactions':
              iconName = focused
                ? 'swap-horizontal-circle'
                : 'swap-horizontal-circle-outline';
              break;
            case 'Accounts':
              iconName = focused ? 'wallet' : 'wallet-outline';
              break;
            case 'Budget':
              iconName = focused ? 'chart-bar' : 'chart-bar';
              break;
            case 'More':
              iconName = focused ? 'dots-grid' : 'dots-grid';
              break;
            default:
              iconName = 'circle';
          }
          return <MaterialCommunityIcons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#2563EB',
        tabBarInactiveTintColor: '#64748B',
        tabBarStyle: {
          paddingBottom: 8,
          paddingTop: 8,
          height: 60,
          borderTopColor: '#F1F5F9',
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardStack} />
      <Tab.Screen name="Transactions" component={TransactionsStack} />
      <Tab.Screen name="Accounts" component={AccountsStack} />
      <Tab.Screen name="Budget" component={BudgetStack} />
      <Tab.Screen name="More" component={MoreStack} />
    </Tab.Navigator>
  );
}

// ──────────────────────────────────────────────
// Root Navigator (auth gate)
// ──────────────────────────────────────────────
export function AppNavigator() {
  const token = useStore((s) => s.token);

  return (
    <NavigationContainer>
      {token ? <MainTabs /> : <AuthStack />}
    </NavigationContainer>
  );
}

export default AppNavigator;
