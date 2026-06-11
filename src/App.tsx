import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { ThemeProvider } from './context/ThemeContext';

// Screens
import SplashScreen from './screens/SplashScreen';
import LoginScreen from './screens/auth/LoginScreen';
import RegisterScreen from './screens/auth/RegisterScreen';

// User Screens
import ChatScreen from './screens/user/ChatScreen';
import FriendsScreen from './screens/user/FriendsScreen';
import MobileMoneyScreen from './screens/user/MobileMoneyScreen';
import ProfileScreen from './screens/user/ProfileScreen';
import ReceiveMoneyScreen from './screens/user/ReceiveMoneyScreen';
import ScanPayScreen from './screens/user/ScanPayScreen';
import SendMoneyScreen from './screens/user/SendMoneyScreen';
import TransactionsScreen from './screens/user/TransactionsScreen';
import UserDashboardScreen from './screens/user/UserDashboardScreen';
import UserSettingsScreen from './screens/user/UserSettingsScreen';
import WalletScreen from './screens/user/WalletScreen';

// Admin Screens
import AdminDashboardScreen from './screens/admin/AdminDashboardScreen';
import AdminProfileScreen from './screens/admin/AdminProfileScreen';
import AdminSettingsScreen from './screens/admin/AdminSettingsScreen';
import AdminStatsScreen from './screens/admin/AdminStatsScreen';
import AdminTransactionsScreen from './screens/admin/AdminTransactionsScreen';
import AdminUsersScreen from './screens/admin/AdminUsersScreen';

import { COLORS } from './config';

const Stack = createStackNavigator();

function AppNavigator() {
  const {isLoading, isAuthenticated, user} = useAuth();

  if (isLoading) {
    return <SplashScreen />;
  }

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';

  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      {!isAuthenticated ? (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </>
      ) : isAdmin ? (
        <>
          <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
          <Stack.Screen name="AdminUsers" component={AdminUsersScreen} />
          <Stack.Screen name="AdminTransactions" component={AdminTransactionsScreen} />
          <Stack.Screen name="AdminStats" component={AdminStatsScreen} />
          <Stack.Screen name="AdminSettings" component={AdminSettingsScreen} />
          <Stack.Screen name="AdminProfile" component={AdminProfileScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="UserDashboard" component={UserDashboardScreen} />
          <Stack.Screen name="Wallet" component={WalletScreen} />
          <Stack.Screen name="SendMoney" component={SendMoneyScreen} />
          <Stack.Screen name="ReceiveMoney" component={ReceiveMoneyScreen} />
          <Stack.Screen name="MobileMoney" component={MobileMoneyScreen} />
          <Stack.Screen name="ScanPay" component={ScanPayScreen} />
          <Stack.Screen name="Transactions" component={TransactionsScreen} />
          <Stack.Screen name="Chat" component={ChatScreen} />
          <Stack.Screen name="Friends" component={FriendsScreen} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
          <Stack.Screen name="UserSettings" component={UserSettingsScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <NotificationProvider>
            <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />
            <NavigationContainer>
              <AppNavigator />
            </NavigationContainer>
          </NotificationProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}