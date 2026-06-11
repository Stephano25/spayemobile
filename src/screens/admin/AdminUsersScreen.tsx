import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { COLORS, formatAmount, formatDate, getInitials } from '../../config';
import { useNotification } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import { AdminService } from '../../services/AdminService';
import { User } from '../../types';

export default function AdminUsersScreen() {
  const {colors} = useTheme();
  const {showError, showSuccess} = useNotification();
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const filtered = users.filter(u =>
        u.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredUsers(filtered);
    } else {
      setFilteredUsers(users);
    }
  }, [searchQuery, users]);

  const loadUsers = async () => {
    try {
      const data = await AdminService.getAllUsers();
      setUsers(data);
      setFilteredUsers(data);
    } catch (error) {
      showError('Erreur chargement utilisateurs');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadUsers();
    setRefreshing(false);
  };

  const toggleUserStatus = async (user: User) => {
    try {
      await AdminService.updateUserStatus(user.id, !user.isActive);
      showSuccess(`Utilisateur ${!user.isActive ? 'activé' : 'désactivé'}`);
      loadUsers();
    } catch (error) {
      showError('Erreur mise à jour');
    }
  };

  const deleteUser = (user: User) => {
    Alert.alert(
      'Supprimer l\'utilisateur',
      `Voulez-vous vraiment supprimer ${user.firstName} ${user.lastName} ? Cette action est irréversible.`,
      [
        {text: 'Annuler', style: 'cancel'},
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await AdminService.deleteUser(user.id);
              showSuccess('Utilisateur supprimé');
              loadUsers();
            } catch (error) {
              showError('Erreur suppression');
            }
          },
        },
      ]
    );
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'super_admin': return '#ef4444';
      case 'admin': return '#f59e0b';
      default: return '#10b981';
    }
  };

  const getRoleText = (role: string) => {
    switch (role) {
      case 'super_admin': return 'Super Admin';
      case 'admin': return 'Admin';
      default: return 'Utilisateur';
    }
  };

  return (
    <View style={[styles.container, {backgroundColor: colors.background}]}>
      <View style={[styles.header, {backgroundColor: COLORS.primary}]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Utilisateurs</Text>
        <View style={{width: 40}} />
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={[styles.searchInput, {backgroundColor: colors.card, color: colors.text}]}
          placeholder="Rechercher..."
          placeholderTextColor={COLORS.gray500}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <Text style={styles.userCount}>{filteredUsers.length} utilisateurs</Text>
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        style={styles.list}>
        {filteredUsers.map((user) => (
          <View key={user.id} style={[styles.userCard, {backgroundColor: colors.card}]}>
            <View style={styles.userHeader}>
              <View style={styles.userAvatar}>
                <Text style={styles.avatarText}>
                  {getInitials(user.firstName, user.lastName)}
                </Text>
              </View>
              <View style={styles.userInfo}>
                <Text style={[styles.userName, {color: colors.text}]}>
                  {user.firstName} {user.lastName}
                </Text>
                <Text style={styles.userEmail}>{user.email}</Text>
                {user.phoneNumber && (
                  <Text style={styles.userPhone}>{user.phoneNumber}</Text>
                )}
              </View>
              <View style={[styles.roleBadge, {backgroundColor: getRoleColor(user.role) + '20'}]}>
                <Text style={[styles.roleText, {color: getRoleColor(user.role)}]}>
                  {getRoleText(user.role)}
                </Text>
              </View>
            </View>

            <View style={styles.userStats}>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Solde</Text>
                <Text style={[styles.statValue, styles.balance]}>
                  {formatAmount(user.balance)} Ar
                </Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Inscrit le</Text>
                <Text style={styles.statValue}>
                  {formatDate(user.createdAt)}
                </Text>
              </View>
              {user.lastLogin && (
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Dernière connexion</Text>
                  <Text style={styles.statValue}>
                    {formatDate(user.lastLogin)}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.userActions}>
              <TouchableOpacity
                style={[styles.actionButton, user.isActive ? styles.deactivateButton : styles.activateButton]}
                onPress={() => toggleUserStatus(user)}>
                <Text style={styles.actionButtonText}>
                  {user.isActive ? '🔒 Désactiver' : '🔓 Activer'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.deleteButton]}
                onPress={() => deleteUser(user)}>
                <Text style={styles.deleteButtonText}>🗑️ Supprimer</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    marginRight: 12,
  },
  userCount: {
    fontSize: 12,
    color: COLORS.gray500,
  },
  list: {
    flex: 1,
    paddingHorizontal: 20,
  },
  userCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: COLORS.black,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  userHeader: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  userAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 12,
    color: COLORS.gray500,
    marginBottom: 2,
  },
  userPhone: {
    fontSize: 11,
    color: COLORS.gray400,
  },
  roleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  roleText: {
    fontSize: 11,
    fontWeight: '500',
  },
  userStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray200,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray200,
    marginBottom: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 10,
    color: COLORS.gray500,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 12,
    fontWeight: '500',
  },
  balance: {
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  userActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  activateButton: {
    backgroundColor: COLORS.success + '20',
  },
  deactivateButton: {
    backgroundColor: COLORS.warning + '20',
  },
  deleteButton: {
    backgroundColor: COLORS.error + '20',
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.gray700,
  },
  deleteButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.error,
  },
});