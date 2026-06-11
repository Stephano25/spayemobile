import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    Dimensions,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { COLORS, formatAmount, formatDate, getInitials } from '../../config';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import { AdminService } from '../../services/AdminService';
import { AdminDashboardStats, Transaction, User } from '../../types';

const {width} = Dimensions.get('window');

export default function AdminDashboardScreen() {
  const {colors} = useTheme();
  const {user, logout} = useAuth();
  const {showError} = useNotification();
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    try {
      const dashboardStats = await AdminService.getDashboardStats();
      setStats(dashboardStats);
    } catch (error) {
      showError('Erreur chargement des statistiques');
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

  const kpiItems = [
    {
      label: 'Utilisateurs',
      value: stats?.totalUsers || 0,
      subValue: `${((stats?.activeUsers || 0) / (stats?.totalUsers || 1) * 100).toFixed(1)}% actifs`,
      icon: '👥',
      color: '#3b82f6',
      route: '/users',
    },
    {
      label: 'Actifs',
      value: stats?.activeUsers || 0,
      subValue: 'aujourd\'hui',
      icon: '🟢',
      color: '#10b981',
      route: '/users',
    },
    {
      label: 'Transactions',
      value: stats?.totalTransactions || 0,
      subValue: 'total',
      icon: '🔄',
      color: '#8b5cf6',
      route: '/transactions',
    },
    {
      label: 'Volume',
      value: formatAmount(stats?.totalVolume || 0),
      subValue: 'Ar total',
      icon: '💰',
      color: '#f59e0b',
      route: '/transactions',
    },
  ];

  const quickActions = [
    {label: 'Utilisateurs', icon: '👥', route: '/users', color: '#3b82f6'},
    {label: 'Transactions', icon: '🔄', route: '/transactions', color: '#8b5cf6'},
    {label: 'Statistiques', icon: '📊', route: '/stats', color: '#10b981'},
    {label: 'Paramètres', icon: '⚙️', route: '/settings', color: '#6b7280'},
  ];

  return (
    <ScrollView
      style={[styles.container, {backgroundColor: colors.background}]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      {/* Header */}
      <View style={[styles.header, {backgroundColor: COLORS.primary}]}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.welcomeText}>Bonjour,</Text>
            <Text style={styles.userName}>
              {user?.firstName} {user?.lastName}
            </Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>
                {user?.role === 'super_admin' ? 'Super Administrateur' : 'Administrateur'}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
            <Text style={styles.logoutText}>🔓</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* KPI Cards */}
      <View style={styles.kpiGrid}>
        {kpiItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.kpiCard, {backgroundColor: colors.card}]}
            onPress={() => navigateTo(item.route)}>
            <View style={[styles.kpiIcon, {backgroundColor: item.color + '20'}]}>
              <Text style={styles.kpiIconText}>{item.icon}</Text>
            </View>
            <View>
              <Text style={[styles.kpiValue, {color: item.color}]}>{item.value}</Text>
              <Text style={[styles.kpiLabel, {color: colors.textSecondary}]}>{item.label}</Text>
              <Text style={styles.kpiSubValue}>{item.subValue}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Quick Actions */}
      <View style={styles.quickActionsGrid}>
        <Text style={[styles.sectionTitle, {color: colors.text}]}>Actions rapides</Text>
        <View style={styles.quickActionsRow}>
          {quickActions.map((action, index) => (
            <TouchableOpacity
              key={index}
              style={[styles.quickActionCard, {backgroundColor: colors.card}]}
              onPress={() => navigateTo(action.route)}>
              <Text style={styles.quickActionIcon}>{action.icon}</Text>
              <Text style={[styles.quickActionLabel, {color: colors.text}]}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Recent Users */}
      {stats?.recentUsers && stats.recentUsers.length > 0 && (
        <View style={styles.recentSection}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, {color: colors.text}]}>
              Nouveaux utilisateurs
            </Text>
            <TouchableOpacity onPress={() => navigateTo('/users')}>
              <Text style={styles.viewAllText}>Voir tout →</Text>
            </TouchableOpacity>
          </View>
          {stats.recentUsers.slice(0, 5).map((userItem: User) => (
            <View key={userItem.id} style={[styles.recentItem, {backgroundColor: colors.card}]}>
              <View style={styles.recentAvatar}>
                <Text style={styles.recentAvatarText}>
                  {getInitials(userItem.firstName, userItem.lastName)}
                </Text>
              </View>
              <View style={styles.recentInfo}>
                <Text style={[styles.recentName, {color: colors.text}]}>
                  {userItem.firstName} {userItem.lastName}
                </Text>
                <Text style={styles.recentEmail}>{userItem.email}</Text>
              </View>
              <View style={[styles.statusBadge, userItem.isActive ? styles.activeBadge : styles.inactiveBadge]}>
                <Text style={styles.statusText}>{userItem.isActive ? 'Actif' : 'Inactif'}</Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Recent Transactions */}
      {stats?.recentTransactions && stats.recentTransactions.length > 0 && (
        <View style={styles.recentSection}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, {color: colors.text}]}>
              Transactions récentes
            </Text>
            <TouchableOpacity onPress={() => navigateTo('/transactions')}>
              <Text style={styles.viewAllText}>Voir tout →</Text>
            </TouchableOpacity>
          </View>
          {stats.recentTransactions.slice(0, 5).map((tx: Transaction) => (
            <View key={tx.id} style={[styles.recentItem, {backgroundColor: colors.card}]}>
              <View style={[styles.transactionIcon, {backgroundColor: tx.status === 'completed' ? '#10b98120' : '#f59e0b20'}]}>
                <Text style={styles.transactionIconText}>
                  {tx.type === 'deposit' ? '📥' : '📤'}
                </Text>
              </View>
              <View style={styles.recentInfo}>
                <Text style={[styles.recentName, {color: colors.text}]}>
                  {tx.description || tx.type}
                </Text>
                <Text style={styles.recentEmail}>
                  {formatAmount(tx.amount)} Ar • {formatDate(tx.createdAt)}
                </Text>
              </View>
              <View style={[styles.statusBadge, tx.status === 'completed' ? styles.completedBadge : styles.pendingBadge]}>
                <Text style={styles.statusText}>
                  {tx.status === 'completed' ? 'Réussi' : 'En attente'}
                </Text>
              </View>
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
    alignItems: 'flex-start',
  },
  welcomeText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.white,
    marginTop: 4,
  },
  roleBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  roleText: {
    fontSize: 12,
    color: COLORS.white,
  },
  logoutButton: {
    padding: 8,
  },
  logoutText: {
    fontSize: 20,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: 20,
    marginTop: 20,
    gap: 12,
  },
  kpiCard: {
    width: (width - 52) / 2,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    gap: 12,
    shadowColor: COLORS.black,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  kpiIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  kpiIconText: {
    fontSize: 24,
  },
  kpiValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  kpiLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  kpiSubValue: {
    fontSize: 10,
    color: COLORS.gray500,
    marginTop: 2,
  },
  quickActionsGrid: {
    marginHorizontal: 20,
    marginTop: 24,
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  quickActionCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    shadowColor: COLORS.black,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  quickActionIcon: {
    fontSize: 24,
  },
  quickActionLabel: {
    fontSize: 12,
    fontWeight: '500',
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
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    gap: 12,
  },
  recentAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recentAvatarText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  transactionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  transactionIconText: {
    fontSize: 20,
  },
  recentInfo: {
    flex: 1,
  },
  recentName: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  recentEmail: {
    fontSize: 12,
    color: COLORS.gray500,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  activeBadge: {
    backgroundColor: '#10b98120',
  },
  inactiveBadge: {
    backgroundColor: '#ef444420',
  },
  completedBadge: {
    backgroundColor: '#10b98120',
  },
  pendingBadge: {
    backgroundColor: '#f59e0b20',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.gray700,
  },
});