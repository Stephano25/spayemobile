import { router } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { COLORS } from '../../config';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';

export default function UserSettingsScreen() {
  const {colors, theme, setTheme, isDark} = useTheme();
  const {showSuccess, showError} = useNotification();
  const {user, logout} = useAuth();
  
  const [notifications, setNotifications] = useState({
    push: true,
    email: true,
    transaction: true,
  });

  const [privacy, setPrivacy] = useState({
    showLastSeen: true,
    showOnlineStatus: true,
  });

  const handleThemeChange = (newTheme: 'light' | 'dark' | 'system') => {
    setTheme(newTheme);
    showSuccess(`Thème ${newTheme === 'light' ? 'clair' : newTheme === 'dark' ? 'sombre' : 'système'} appliqué`);
  };

  const handleLogout = () => {
    Alert.alert('Déconnexion', 'Voulez-vous vraiment vous déconnecter ?', [
      {text: 'Annuler', style: 'cancel'},
      {text: 'Déconnexion', onPress: () => logout()},
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Supprimer le compte',
      'Cette action est irréversible. Toutes vos données seront supprimées.',
      [
        {text: 'Annuler', style: 'cancel'},
        {text: 'Supprimer', style: 'destructive', onPress: () => showError('Fonctionnalité à implémenter')},
      ]
    );
  };

  return (
    <ScrollView style={[styles.container, {backgroundColor: colors.background}]}>
      <View style={[styles.header, {backgroundColor: COLORS.primary}]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Paramètres</Text>
        <View style={{width: 40}} />
      </View>

      {/* Apparence */}
      <View style={[styles.section, {backgroundColor: colors.card}]}>
        <Text style={[styles.sectionTitle, {color: colors.text}]}>Apparence</Text>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, {color: colors.text}]}>Thème</Text>
          <View style={styles.themeButtons}>
            <TouchableOpacity
              style={[styles.themeButton, theme === 'light' && styles.themeButtonActive]}
              onPress={() => handleThemeChange('light')}>
              <Text style={[styles.themeButtonText, theme === 'light' && styles.themeButtonTextActive]}>☀️</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.themeButton, theme === 'dark' && styles.themeButtonActive]}
              onPress={() => handleThemeChange('dark')}>
              <Text style={[styles.themeButtonText, theme === 'dark' && styles.themeButtonTextActive]}>🌙</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.themeButton, theme === 'system' && styles.themeButtonActive]}
              onPress={() => handleThemeChange('system')}>
              <Text style={[styles.themeButtonText, theme === 'system' && styles.themeButtonTextActive]}>📱</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Notifications */}
      <View style={[styles.section, {backgroundColor: colors.card}]}>
        <Text style={[styles.sectionTitle, {color: colors.text}]}>Notifications</Text>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, {color: colors.text}]}>Notifications push</Text>
          <Switch
            value={notifications.push}
            onValueChange={(value) => setNotifications({...notifications, push: value})}
            trackColor={{false: COLORS.gray300, true: COLORS.primary}}
          />
        </View>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, {color: colors.text}]}>Notifications email</Text>
          <Switch
            value={notifications.email}
            onValueChange={(value) => setNotifications({...notifications, email: value})}
            trackColor={{false: COLORS.gray300, true: COLORS.primary}}
          />
        </View>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, {color: colors.text}]}>Alertes transaction</Text>
          <Switch
            value={notifications.transaction}
            onValueChange={(value) => setNotifications({...notifications, transaction: value})}
            trackColor={{false: COLORS.gray300, true: COLORS.primary}}
          />
        </View>
      </View>

      {/* Confidentialité */}
      <View style={[styles.section, {backgroundColor: colors.card}]}>
        <Text style={[styles.sectionTitle, {color: colors.text}]}>Confidentialité</Text>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, {color: colors.text}]}>Afficher dernière connexion</Text>
          <Switch
            value={privacy.showLastSeen}
            onValueChange={(value) => setPrivacy({...privacy, showLastSeen: value})}
            trackColor={{false: COLORS.gray300, true: COLORS.primary}}
          />
        </View>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, {color: colors.text}]}>Afficher statut en ligne</Text>
          <Switch
            value={privacy.showOnlineStatus}
            onValueChange={(value) => setPrivacy({...privacy, showOnlineStatus: value})}
            trackColor={{false: COLORS.gray300, true: COLORS.primary}}
          />
        </View>
      </View>

      {/* Compte */}
      <View style={[styles.section, {backgroundColor: colors.card}]}>
        <Text style={[styles.sectionTitle, {color: colors.text}]}>Compte</Text>
        <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/profile')}>
          <Text style={[styles.menuItemText, {color: colors.text}]}>👤 Modifier le profil</Text>
          <Text style={styles.menuItemArrow}>→</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={() => showError('Fonctionnalité à venir')}>
          <Text style={[styles.menuItemText, {color: colors.text}]}>🔐 Changer le mot de passe</Text>
          <Text style={styles.menuItemArrow}>→</Text>
        </TouchableOpacity>
      </View>

      {/* Danger Zone */}
      <View style={[styles.section, styles.dangerSection, {backgroundColor: colors.card}]}>
        <Text style={[styles.sectionTitle, styles.dangerTitle]}>Zone dangereuse</Text>
        <TouchableOpacity style={styles.dangerButton} onPress={handleLogout}>
          <Text style={styles.dangerButtonText}>🚪 Déconnexion</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.dangerButton, styles.deleteButton]} onPress={handleDeleteAccount}>
          <Text style={styles.deleteButtonText}>🗑️ Supprimer mon compte</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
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
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  settingLabel: {
    fontSize: 14,
  },
  themeButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  themeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.gray100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  themeButtonActive: {
    backgroundColor: COLORS.primary,
  },
  themeButtonText: {
    fontSize: 20,
  },
  themeButtonTextActive: {
    opacity: 1,
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray200,
  },
  menuItemText: {
    fontSize: 14,
  },
  menuItemArrow: {
    fontSize: 16,
    color: COLORS.gray400,
  },
  dangerSection: {
    marginBottom: 40,
  },
  dangerTitle: {
    color: COLORS.error,
  },
  dangerButton: {
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 12,
    marginTop: 12,
    backgroundColor: COLORS.gray100,
  },
  deleteButton: {
    backgroundColor: COLORS.error + '20',
  },
  dangerButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.gray700,
  },
  deleteButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.error,
  },
});