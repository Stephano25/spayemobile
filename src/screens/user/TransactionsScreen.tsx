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
import { COLORS, formatAmount, formatDateTime } from '../../config';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import { TransactionService } from '../../services/TransactionService';
import { Transaction } from '../../types';

type TabType = 'all' | 'received' | 'sent';

export default function TransactionsScreen() {
  const {colors} = useTheme();
  const {user} = useAuth();
  const {showError} = useNotification();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    try {
      const data = await TransactionService.getUserTransactions();
      setTransactions(data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    } catch (error) {
      showError('Erreur chargement des transactions');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTransactions();
    setRefreshing(false);
  };

  const getFilteredTransactions = () => {
    if (activeTab === 'all') return transactions;
    if (activeTab === 'received') {
      return transactions.filter(t => t.type === 'deposit' || t.type === 'receive' || t.receiverId === user?.id);
    }
    return transactions.filter(t => t.type === 'withdrawal' || t.type === 'send' || t.type === 'transfer' || t.type === 'mobile_money' || t.senderId === user?.id);
  };

  const getTransactionIcon = (type: string, isReceived: boolean) => {
    if (isReceived) return '📥';
    switch (type) {
      case 'transfer': return '🔄';
      case 'mobile_money': return '📱';
      case 'payment': return '💳';
      default: return '📤';
    }
  };

  const getTransactionColor = (isReceived: boolean) => {
    return isReceived ? COLORS.success : COLORS.error;
  };

  const getTransactionTitle = (tx: Transaction) => {
    if (tx.type === 'deposit') return 'Dépôt';
    if (tx.type === 'withdrawal') return 'Retrait';
    if (tx.type === 'transfer') return 'Transfert';
    if (tx.type === 'mobile_money') return 'Mobile Money';
    if (tx.type === 'payment') return 'Paiement';
    if (tx.type === 'receive') return 'Réception';
    if (tx.type === 'send') return 'Envoi';
    return tx.description || tx.type;
  };

  const filteredTransactions = getFilteredTransactions();

  return (
    <View style={[styles.container, {backgroundColor: colors.background}]}>
      <View style={[styles.header, {backgroundColor: COLORS.primary}]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Transactions</Text>
        <View style={{width: 40}} />
      </View>

      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'all' && styles.activeTab]}
          onPress={() => setActiveTab('all')}>
          <Text style={[styles.tabText, activeTab === 'all' && styles.activeTabText]}>Toutes</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'received' && styles.activeTab]}
          onPress={() => setActiveTab('received')}>
          <Text style={[styles.tabText, activeTab === 'received' && styles.activeTabText]}>Reçues</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'sent' && styles.activeTab]}
          onPress={() => setActiveTab('sent')}>
          <Text style={[styles.tabText, activeTab === 'sent' && styles.activeTabText]}>Envoyées</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        style={styles.transactionList}>
        {filteredTransactions.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📭</Text>
            <Text style={[styles.emptyTitle, {color: colors.text}]}>Aucune transaction</Text>
            <Text style={styles.emptyText}>Vous n'avez pas encore de transactions</Text>
          </View>
        ) : (
          filteredTransactions.map((tx) => {
            const isReceived = tx.type === 'deposit' || tx.type === 'receive' || tx.receiverId === user?.id;
            return (
              <View key={tx.id} style={[styles.transactionItem, {backgroundColor: colors.card}]}>
                <View style={[styles.transactionIcon, {backgroundColor: getTransactionColor(isReceived) + '20'}]}>
                  <Text style={styles.transactionIconText}>
                    {getTransactionIcon(tx.type, isReceived)}
                  </Text>
                </View>
                <View style={styles.transactionInfo}>
                  <Text style={[styles.transactionTitle, {color: colors.text}]}>
                    {getTransactionTitle(tx)}
                  </Text>
                  <Text style={styles.transactionDate}>{formatDateTime(tx.createdAt)}</Text>
                  {tx.status !== 'completed' && (
                    <View style={[styles.statusBadge, tx.status === 'pending' ? styles.pendingBadge : styles.failedBadge]}>
                      <Text style={styles.statusText}>{tx.status === 'pending' ? 'En attente' : 'Échoué'}</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.transactionAmount, {color: getTransactionColor(isReceived)}]}>
                  {isReceived ? '+' : '-'}{formatAmount(tx.amount)} Ar
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 16,
    backgroundColor: COLORS.gray100,
    borderRadius: 30,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 30,
  },
  activeTab: {
    backgroundColor: COLORS.white,
    shadowColor: COLORS.black,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.gray600,
  },
  activeTabText: {
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  transactionList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: COLORS.black,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  transactionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  transactionIconText: {
    fontSize: 22,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 11,
    color: COLORS.gray500,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 6,
  },
  pendingBadge: {
    backgroundColor: '#f59e0b20',
  },
  failedBadge: {
    backgroundColor: '#ef444420',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '500',
    color: COLORS.gray700,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.gray500,
  },
});