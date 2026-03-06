import React from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, List, Divider, Switch } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import useStore from '../../store';

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const setToken = useStore((s) => s.setToken);

  const [notificationsEnabled, setNotificationsEnabled] = React.useState(true);
  const [biometricEnabled, setBiometricEnabled] = React.useState(false);

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => setToken(null),
      },
    ]);
  };

  return (
    <ScrollView style={styles.container}>
      {/* Profile Section */}
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>U</Text>
        </View>
        <Text style={styles.profileName}>FMS User</Text>
        <Text style={styles.profileEmail}>Logged in</Text>
      </View>

      {/* Preferences */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preferences</Text>
        <List.Item
          title="Notifications"
          description="Budget alerts, payment reminders"
          left={(props) => <List.Icon {...props} icon="bell-outline" />}
          right={() => (
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              color="#2563EB"
            />
          )}
          style={styles.listItem}
        />
        <Divider />
        <List.Item
          title="Biometric Login"
          description="Use fingerprint or face ID"
          left={(props) => <List.Icon {...props} icon="fingerprint" />}
          right={() => (
            <Switch
              value={biometricEnabled}
              onValueChange={setBiometricEnabled}
              color="#2563EB"
            />
          )}
          style={styles.listItem}
        />
      </View>

      {/* Data */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Data</Text>
        <List.Item
          title="Export Data"
          description="Download your transactions as CSV"
          left={(props) => <List.Icon {...props} icon="download" />}
          onPress={() => Alert.alert('Export', 'Export feature — use Transactions tab to export selected transactions.')}
          style={styles.listItem}
        />
        <Divider />
        <List.Item
          title="Currency"
          description="USD ($)"
          left={(props) => <List.Icon {...props} icon="currency-usd" />}
          style={styles.listItem}
        />
      </View>

      {/* About */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        <List.Item
          title="Version"
          description="1.0.0"
          left={(props) => <List.Icon {...props} icon="information-outline" />}
          style={styles.listItem}
        />
        <Divider />
        <List.Item
          title="Privacy Policy"
          left={(props) => <List.Icon {...props} icon="shield-outline" />}
          style={styles.listItem}
        />
      </View>

      {/* Account */}
      <View style={styles.section}>
        <List.Item
          title="Sign Out"
          left={(props) => <List.Icon {...props} icon="logout" color="#EF4444" />}
          onPress={handleLogout}
          titleStyle={{ color: '#EF4444' }}
          style={styles.listItem}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  profileCard: {
    backgroundColor: '#2563EB',
    padding: 32,
    alignItems: 'center',
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
  },
  profileName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  profileEmail: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  section: {
    backgroundColor: '#fff',
    margin: 16,
    marginBottom: 0,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  listItem: {
    paddingVertical: 4,
  },
});

export default SettingsScreen;
