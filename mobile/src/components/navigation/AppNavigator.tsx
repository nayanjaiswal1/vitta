import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { IconButton } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { DashboardScreen } from '../../screens/Dashboard/DashboardScreen';
import { TransactionsScreen } from '../../screens/Transactions/TransactionsScreen';
import { AccountsScreen } from '../../screens/Accounts/AccountsScreen';
import { BudgetsScreen } from '../../screens/Budget/BudgetsScreen';
import { GroupsScreen } from '../../screens/More/GroupsScreen';
import { LendBorrowScreen } from '../../screens/More/LendBorrowScreen';
import { AnalyticsScreen } from '../../screens/More/AnalyticsScreen';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const screenOptions = {
  headerStyle: {
    backgroundColor: '#fff',
    elevation: 0,
    shadowOpacity: 0,
  },
  headerTintColor: '#1E293B',
  headerTitleStyle: {
    fontWeight: '600' as const,
  },
};

function MoreStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen 
        name="MoreMain" 
        component={MoreMainScreen}
        options={{ title: 'More' }}
      />
      <Stack.Screen 
        name="Groups" 
        component={GroupsScreen}
        options={{ title: 'Group Expenses' }}
      />
      <Stack.Screen 
        name="LendBorrow" 
        component={LendBorrowScreen}
        options={{ title: 'Lend & Borrow' }}
      />
      <Stack.Screen 
        name="Analytics" 
        component={AnalyticsScreen}
        options={{ title: 'Spending Analytics' }}
      />
    </Stack.Navigator>
  );
}

function MoreMainScreen({ navigation }: any) {
  const menuItems = [
    { 
      title: 'Group Expenses', 
      subtitle: 'Split with friends like Splitwise',
      icon: 'account-group', 
      color: '#EC4899',
      screen: 'Groups' 
    },
    { 
      title: 'Lend & Borrow', 
      subtitle: 'Track loans with people',
      icon: 'hand-left', 
      color: '#F59E0B',
      screen: 'LendBorrow' 
    },
    { 
      title: 'Analytics', 
      subtitle: 'Spending breakdown by category & merchant',
      icon: 'chart-pie', 
      color: '#2563EB',
      screen: 'Analytics' 
    },
  ];

  return (
    <React.Fragment>
      {menuItems.map((item) => (
        <React.Fragment key={item.screen}>
          <IconButton
            icon={item.icon}
            iconColor={item.color}
            size={28}
            onPress={() => navigation.navigate(item.screen)}
            style={{ marginHorizontal: 16, marginVertical: 4 }}
          />
          {/* We'll use a simple list - in real app use List component */}
        </React.Fragment>
      ))}
    </React.Fragment>
  );
}

export function AppNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            let iconName: string;

            switch (route.name) {
              case 'Dashboard':
                iconName = focused ? 'view-dashboard' : 'view-dashboard-outline';
                break;
              case 'Transactions':
                iconName = focused ? 'swap-horizontal-circle' : 'swap-horizontal-circle-outline';
                break;
              case 'Accounts':
                iconName = focused ? 'wallet' : 'wallet-outline';
                break;
              case 'Budget':
                iconName = focused ? 'chart-bar' : 'chart-bar';
                break;
              case 'More':
                iconName = focused ? 'menu' : 'menu';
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
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '500',
          },
          headerStyle: {
            backgroundColor: '#fff',
            elevation: 0,
            shadowOpacity: 0,
          },
          headerTintColor: '#1E293B',
          headerTitleStyle: {
            fontWeight: '600',
          },
        })}
      >
        <Tab.Screen 
          name="Dashboard" 
          component={DashboardScreen}
          options={{ title: 'Home' }}
        />
        <Tab.Screen 
          name="Transactions" 
          component={TransactionsScreen}
          options={{ title: 'Transactions' }}
        />
        <Tab.Screen 
          name="Accounts" 
          component={AccountsScreen}
          options={{ title: 'Accounts' }}
        />
        <Tab.Screen 
          name="Budget" 
          component={BudgetsScreen}
          options={{ title: 'Budget' }}
        />
        <Tab.Screen 
          name="More" 
          component={MoreStack}
          options={{ title: 'More', headerShown: false }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

export default AppNavigator;
