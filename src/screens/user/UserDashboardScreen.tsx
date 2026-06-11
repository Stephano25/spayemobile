import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { COLORS, formatAmount, getInitials } from '../../config';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import { TransactionService } from '../../services/TransactionService';
import { WalletService } from '../../services/WalletService';
import { DashboardStats, Transaction } from '../../types';

export default function UserDashboardScreen() {
  const {user, logout} = useAuth();
  const {colors} = useTheme();
  const {showError} = useNotification();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [balance, setBalance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const menuItems = [
    {icon: '💰', label: 'Portefeuille', route: '/wallet', color: '#10b981'},
    {icon: '💬', label: 'Messages', route: '/chat', color: '#3b82f6'},
    {icon: '🔄', label: 'Transactions', route: '/transactions', color: '#8b5cf6'},
    {icon: '👤', label: 'Profil', route: '/profile', color: '#f59e0b'},
    {icon: '📷', label: 'Scanner', route: '/scan-pay', color: '#ef4444'},
    {icon: '📱', label: 'Mobile Money', route: '/mobile-money', color: '#ec4899'},
    {icon: '👥', label: 'Amis', route: '/friends', color: '#06b6d4'},
    {icon: '⚙️', label: 'Paramètres', route: '/settings', color: '#6b7280'},
  ];

  const loadData = async () => {
    try {
      const [wallet, dashboardStats] = await Promise.all([
        WalletService.getWallet(),
        TransactionService.getUserDashboardStats(),
      ]);
      setBalance(wallet?.balance || 0);
      setStats(dashboardStats);
    } catch (error) {
      showError('Erreur chargement des données');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const navigateTo = (route: string) => {
    router.push(route as any);
  };

  const handleLogout = () => {
    logout();
  };

  return (
    <ScrollView
      style={[styles.container, {backgroundColor: colors.background}]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      {/* Header */}
      <View style={[styles.header, {backgroundColor: COLORS.primary}]}>
        <View style={styles.headerContent}>
          <View style={styles.userInfo}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {getInitials(user?.firstName || '', user?.lastName || '')}
              </Text>
            </View>
            <View>
              <Text style={styles.welcomeText}>Bonjour,</Text>
              <Text style={styles.userName}>
                {user?.firstName} {user?.lastName}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
            <Text style={styles.logoutText}>🔓</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Balance Card */}
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Solde disponible</Text>
        <Text style={styles.balanceAmount}>{formatAmount(balance)} Ar</Text>
        <View style={styles.balanceActions}>
          <TouchableOpacity
            style={[styles.balanceButton, styles.sendButton]}
            onPress={() => navigateTo('/send-money')}>
            <Text style={styles.balanceButtonText}>📤 Envoyer</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.balanceButton, styles.receiveButton]}
            onPress={() => navigateTo('/receive-money')}>
            <Text style={styles.balanceButtonText}>📥 Recevoir</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, {backgroundColor: colors.card}]}>
          <Text style={styles.statValue}>{stats?.totalTransactions || 0}</Text>
          <Text style={styles.statLabel}>Transactions</Text>
        </View>
        <View style={[styles.statCard, {backgroundColor: colors.card}]}>
          <Text style={styles.statValue}>
            {stats?.largestTransaction ? formatAmount(stats.largestTransaction.amount) : '0'} Ar
          </Text>
          <Text style={styles.statLabel}>Plus grosse</Text>
        </View>
      </View>

      {/* Menu Grid */}
      <View style={styles.menuGrid}>
        {menuItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.menuItem, {backgroundColor: colors.card}]}
            onPress={() => navigateTo(item.route)}>
            <Text style={styles.menuIcon}>{item.icon}</Text>
            <Text style={[styles.menuLabel, {color: colors.text}]}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Recent Transactions */}
      {stats?.lastThreeTransactions && stats.lastThreeTransactions.length > 0 && (
        <View style={styles.recentSection}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, {color: colors.text}]}>
              Dernières transactions
            </Text>
            <TouchableOpacity onPress={() => navigateTo('/transactions')}>
              <Text style={styles.viewAllText}>Voir tout →</Text>
            </TouchableOpacity>
          </View>
          {stats.lastThreeTransactions.map((tx: Transaction) => (
            <View key={tx.id} style={[styles.transactionItem, {backgroundColor: colors.card}]}>
              <View
                style={[
                  styles.transactionIcon,
                  {
                    backgroundColor:
                      tx.type === 'deposit' || tx.type === 'receive'
                        ? '#10b98120'
                        : '#ef444420',
                  },
                ]}>
                <Text style={styles.transactionIconText}>
                  {tx.type === 'deposit' || tx.type === 'receive' ? '📥' : '📤'}
                </Text>
              </View>
              <View style={styles.transactionInfo}>
                <Text style={[styles.transactionDesc, {color: colors.text}]}>
                  {tx.description || tx.type}
                </Text>
                <Text style={styles.transactionDate}>
                  {new Date(tx.createdAt).toLocaleDateString('fr-MG')}
                </Text>
              </View>
              <Text
                style={[
                  styles.transactionAmount,
                  {
                    color:
                      tx.type === 'deposit' || tx.type === 'receive'
                        ? COLORS.success
                        : COLORS.error,
                  },
                ]}>
                {tx.type === 'deposit' || tx.type === 'receive' ? '+' : '-'}
                {formatAmount(tx.amount)} Ar
              </Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  welcomeText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  logoutButton: {
    padding: 8,
  },
  logoutText: {
    fontSize: 20,
  },
  balanceCard: {
    backgroundColor: COLORS.white,
    marginHorizontal: 20,
    marginTop: -20,
    borderRadius: 20,
    padding: 20,
    shadowColor: COLORS.black,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  balanceLabel: {
    fontSize: 14,
    color: COLORS.gray600,
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 20,
  },
  balanceActions: {
    flexDirection: 'row',
    gap: 12,
  },
  balanceButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  sendButton: {
    backgroundColor: COLORS.primary,
  },
  receiveButton: {
    backgroundColor: COLORS.success,
  },
  balanceButtonText: {
    color: COLORS.white,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 20,
    gap: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: COLORS.black,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.gray600,
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: 20,
    marginTop: 20,
    gap: 12,
  },
  menuItem: {
    width: '23%',
    aspectRatio: 1,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.black,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  menuIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  menuLabel: {
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'center',
  },
  recentSection: {
    marginHorizontal: 20,
    marginTop: 24,
    marginBottom: 40,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  viewAllText: {
    color: COLORS.primary,
    fontSize: 14,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    shadowColor: COLORS.black,
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  transactionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionIconText: {
    fontSize: 20,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionDesc: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 12,
    color: COLORS.gray500,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});