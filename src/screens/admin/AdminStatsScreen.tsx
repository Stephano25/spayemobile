import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { COLORS, formatAmount } from '../../config';
import { useNotification } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import { AdminService } from '../../services/AdminService';

export default function AdminStatsScreen() {
  const {colors} = useTheme();
  const {showError} = useNotification();
  const [stats, setStats] = useState<any>(null);
  const [systemStats, setSystemStats] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [dashboardStats, sysStats] = await Promise.all([
        AdminService.getDashboardStats(),
        AdminService.getSystemStats(),
      ]);
      setStats(dashboardStats);
      setSystemStats(sysStats);
    } catch (error) {
      showError('Erreur chargement statistiques');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

  if (!stats) {
    return (
      <View style={[styles.loadingContainer, {backgroundColor: colors.background}]}>
        <Text style={styles.loadingText}>Chargement...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, {backgroundColor: colors.background}]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View style={[styles.header, {backgroundColor: COLORS.primary}]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Statistiques</Text>
        <View style={{width: 40}} />
      </View>

      {/* KPI Grid */}
      <View style={styles.kpiGrid}>
        <View style={[styles.kpiCard, {backgroundColor: colors.card}]}>
          <Text style={[styles.kpiValue, {color: COLORS.primary}]}>{stats.totalUsers || 0}</Text>
          <Text style={[styles.kpiLabel, {color: colors.textSecondary}]}>Utilisateurs</Text>
        </View>
        <View style={[styles.kpiCard, {backgroundColor: colors.card}]}>
          <Text style={[styles.kpiValue, {color: COLORS.success}]}>{stats.activeUsers || 0}</Text>
          <Text style={[styles.kpiLabel, {color: colors.textSecondary}]}>Actifs</Text>
        </View>
        <View style={[styles.kpiCard, {backgroundColor: colors.card}]}>
          <Text style={[styles.kpiValue, {color: COLORS.warning}]}>{stats.totalTransactions || 0}</Text>
          <Text style={[styles.kpiLabel, {color: colors.textSecondary}]}>Transactions</Text>
        </View>
        <View style={[styles.kpiCard, {backgroundColor: colors.card}]}>
          <Text style={[styles.kpiValue, {color: COLORS.info}]}>{formatAmount(stats.totalVolume || 0)} Ar</Text>
          <Text style={[styles.kpiLabel, {color: colors.textSecondary}]}>Volume total</Text>
        </View>
      </View>

      {/* System Stats */}
      {systemStats && (
        <View style={[styles.section, {backgroundColor: colors.card}]}>
          <Text style={[styles.sectionTitle, {color: colors.text}]}>Statistiques système</Text>
          <View style={styles.systemRow}>
            <Text style={[styles.systemLabel, {color: colors.textSecondary}]}>Uptime</Text>
            <Text style={[styles.systemValue, {color: colors.text}]}>{systemStats.uptime || 'N/A'}</Text>
          </View>
          <View style={styles.systemRow}>
            <Text style={[styles.systemLabel, {color: colors.textSecondary}]}>Mémoire</Text>
            <Text style={[styles.systemValue, {color: colors.text}]}>{systemStats.memoryUsage || 'N/A'}</Text>
          </View>
          <View style={styles.systemRow}>
            <Text style={[styles.systemLabel, {color: colors.textSecondary}]}>Base de données</Text>
            <Text style={[styles.systemValue, {color: colors.text}]}>{systemStats.databaseSize || 'N/A'}</Text>
          </View>
        </View>
      )}

      {/* Daily Stats */}
      {stats.dailyStats && stats.dailyStats.length > 0 && (
        <View style={[styles.section, {backgroundColor: colors.card}]}>
          <Text style={[styles.sectionTitle, {color: colors.text}]}>Activité quotidienne</Text>
          {stats.dailyStats.map((day: any, index: number) => (
            <View key={index} style={styles.dailyRow}>
              <Text style={[styles.dailyDate, {color: colors.text}]}>{day.date}</Text>
              <View style={styles.dailyBars}>
                <View style={[styles.bar, {width: Math.min(day.transactions * 2, 100), backgroundColor: COLORS.primary}]} />
              </View>
              <Text style={styles.dailyCount}>{day.transactions} tx</Text>
            </View>
          ))}
        </View>
      )}

      {/* Top Users */}
      {stats.topUsers && stats.topUsers.length > 0 && (
        <View style={[styles.section, {backgroundColor: colors.card}]}>
          <Text style={[styles.sectionTitle, {color: colors.text}]}>Top utilisateurs</Text>
          {stats.topUsers.map((user: any, index: number) => (
            <View key={user.userId} style={styles.topUserRow}>
              <View style={[styles.rankBadge, index === 0 ? styles.gold : index === 1 ? styles.silver : styles.bronze]}>
                <Text style={styles.rankText}>{index + 1}</Text>
              </View>
              <View style={styles.topUserInfo}>
                <Text style={[styles.topUserName, {color: colors.text}]}>{user.name}</Text>
                <Text style={styles.topUserStats}>{user.transactionCount} transactions</Text>
              </View>
              <Text style={[styles.topUserVolume, {color: COLORS.primary}]}>{formatAmount(user.totalVolume)} Ar</Text>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: COLORS.gray500,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  backButton: {
    padding: 8,
  },
  backText: {
    fontSize: 24,
    color: COLORS.white,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: 20,
    marginTop: 20,
    gap: 12,
  },
  kpiCard: {
    width: '47%',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: COLORS.black,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  kpiValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  kpiLabel: {
    fontSize: 12,
  },
  section: {
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 16,
    padding: 16,
    shadowColor: COLORS.black,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  systemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  systemLabel: {
    fontSize: 14,
  },
  systemValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  dailyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  dailyDate: {
    fontSize: 12,
    width: 80,
  },
  dailyBars: {
    flex: 1,
  },
  bar: {
    height: 20,
    borderRadius: 10,
  },
  dailyCount: {
    fontSize: 12,
    color: COLORS.gray500,
    width: 50,
    textAlign: 'right',
  },
  topUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  rankBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gold: {
    backgroundColor: '#fbbf24',
  },
  silver: {
    backgroundColor: '#9ca3af',
  },
  bronze: {
    backgroundColor: '#d97706',
  },
  rankText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  topUserInfo: {
    flex: 1,
  },
  topUserName: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  topUserStats: {
    fontSize: 11,
    color: COLORS.gray500,
  },
  topUserVolume: {
    fontSize: 14,
    fontWeight: 'bold',
  },
});