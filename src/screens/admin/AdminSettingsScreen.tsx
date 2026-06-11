import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { COLORS } from '../../config';
import { useNotification } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import { AdminService } from '../../services/AdminService';

export default function AdminSettingsScreen() {
  const {colors} = useTheme();
  const {showSuccess, showError} = useNotification();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [settings, setSettings] = useState<any>({
    general: {
      siteName: 'SPaye',
      maintenanceMode: false,
      registrationEnabled: true,
      defaultUserRole: 'user',
      maxFileSize: 150,
      sessionTimeout: 30,
    },
    security: {
      twoFactorAuth: false,
      passwordMinLength: 8,
      maxLoginAttempts: 5,
      lockoutDuration: 30,
      requireEmailVerification: true,
    },
    payment: {
      minTransaction: 100,
      maxTransaction: 5000000,
      dailyTransferLimit: 5000000,
      monthlyTransferLimit: 50000000,
      transferFees: {airtel: 0.5, orange: 0.5, mvola: 0.5, internal: 0},
      currency: 'Ar',
    },
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setIsLoading(true);
    try {
      const data = await AdminService.getSettings();
      setSettings(data);
    } catch (error) {
      showError('Erreur chargement paramètres');
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async () => {
    setIsSaving(true);
    try {
      await AdminService.updateSettings(settings);
      showSuccess('Paramètres sauvegardés');
    } catch (error) {
      showError('Erreur sauvegarde');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, {backgroundColor: colors.background}]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, {backgroundColor: colors.background}]}>
      <View style={[styles.header, {backgroundColor: COLORS.primary}]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Paramètres</Text>
        <TouchableOpacity onPress={saveSettings} disabled={isSaving} style={styles.saveButton}>
          {isSaving ? (
            <ActivityIndicator color={COLORS.white} size="small" />
          ) : (
            <Text style={styles.saveButtonText}>💾</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Général */}
      <View style={[styles.section, {backgroundColor: colors.card}]}>
        <Text style={[styles.sectionTitle, {color: colors.text}]}>Paramètres généraux</Text>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, {color: colors.text}]}>Nom du site</Text>
          <TextInput
            style={[styles.settingInput, {borderColor: colors.border, color: colors.text}]}
            value={settings.general.siteName}
            onChangeText={(text) => setSettings({...settings, general: {...settings.general, siteName: text}})}
          />
        </View>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, {color: colors.text}]}>Mode maintenance</Text>
          <Switch
            value={settings.general.maintenanceMode}
            onValueChange={(value) => setSettings({...settings, general: {...settings.general, maintenanceMode: value}})}
            trackColor={{false: COLORS.gray300, true: COLORS.primary}}
          />
        </View>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, {color: colors.text}]}>Inscriptions ouvertes</Text>
          <Switch
            value={settings.general.registrationEnabled}
            onValueChange={(value) => setSettings({...settings, general: {...settings.general, registrationEnabled: value}})}
            trackColor={{false: COLORS.gray300, true: COLORS.primary}}
          />
        </View>
      </View>

      {/* Paiement */}
      <View style={[styles.section, {backgroundColor: colors.card}]}>
        <Text style={[styles.sectionTitle, {color: colors.text}]}>Paramètres de paiement</Text>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, {color: colors.text}]}>Transaction minimale</Text>
          <TextInput
            style={[styles.settingInput, styles.smallInput, {borderColor: colors.border, color: colors.text}]}
            value={settings.payment.minTransaction.toString()}
            onChangeText={(text) => setSettings({...settings, payment: {...settings.payment, minTransaction: parseInt(text) || 0}})}
            keyboardType="numeric"
          />
          <Text style={styles.settingUnit}>Ar</Text>
        </View>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, {color: colors.text}]}>Transaction maximale</Text>
          <TextInput
            style={[styles.settingInput, styles.smallInput, {borderColor: colors.border, color: colors.text}]}
            value={settings.payment.maxTransaction.toString()}
            onChangeText={(text) => setSettings({...settings, payment: {...settings.payment, maxTransaction: parseInt(text) || 0}})}
            keyboardType="numeric"
          />
          <Text style={styles.settingUnit}>Ar</Text>
        </View>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, {color: colors.text}]}>Frais Airtel</Text>
          <TextInput
            style={[styles.settingInput, styles.smallInput, {borderColor: colors.border, color: colors.text}]}
            value={settings.payment.transferFees.airtel.toString()}
            onChangeText={(text) => setSettings({...settings, payment: {...settings.payment, transferFees: {...settings.payment.transferFees, airtel: parseFloat(text) || 0}}})}
            keyboardType="numeric"
          />
          <Text style={styles.settingUnit}>%</Text>
        </View>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, {color: colors.text}]}>Frais Orange</Text>
          <TextInput
            style={[styles.settingInput, styles.smallInput, {borderColor: colors.border, color: colors.text}]}
            value={settings.payment.transferFees.orange.toString()}
            onChangeText={(text) => setSettings({...settings, payment: {...settings.payment, transferFees: {...settings.payment.transferFees, orange: parseFloat(text) || 0}}})}
            keyboardType="numeric"
          />
          <Text style={styles.settingUnit}>%</Text>
        </View>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, {color: colors.text}]}>Frais MVola</Text>
          <TextInput
            style={[styles.settingInput, styles.smallInput, {borderColor: colors.border, color: colors.text}]}
            value={settings.payment.transferFees.mvola.toString()}
            onChangeText={(text) => setSettings({...settings, payment: {...settings.payment, transferFees: {...settings.payment.transferFees, mvola: parseFloat(text) || 0}}})}
            keyboardType="numeric"
          />
          <Text style={styles.settingUnit}>%</Text>
        </View>
      </View>

      {/* Sécurité */}
      <View style={[styles.section, {backgroundColor: colors.card}]}>
        <Text style={[styles.sectionTitle, {color: colors.text}]}>Paramètres de sécurité</Text>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, {color: colors.text}]}>2FA</Text>
          <Switch
            value={settings.security.twoFactorAuth}
            onValueChange={(value) => setSettings({...settings, security: {...settings.security, twoFactorAuth: value}})}
            trackColor={{false: COLORS.gray300, true: COLORS.primary}}
          />
        </View>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, {color: colors.text}]}>Longueur min mot de passe</Text>
          <TextInput
            style={[styles.settingInput, styles.smallInput, {borderColor: colors.border, color: colors.text}]}
            value={settings.security.passwordMinLength.toString()}
            onChangeText={(text) => setSettings({...settings, security: {...settings.security, passwordMinLength: parseInt(text) || 0}})}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, {color: colors.text}]}>Tentatives max</Text>
          <TextInput
            style={[styles.settingInput, styles.smallInput, {borderColor: colors.border, color: colors.text}]}
            value={settings.security.maxLoginAttempts.toString()}
            onChangeText={(text) => setSettings({...settings, security: {...settings.security, maxLoginAttempts: parseInt(text) || 0}})}
            keyboardType="numeric"
          />
        </View>
      </View>

      <TouchableOpacity style={styles.resetButton} onPress={loadSettings}>
        <Text style={styles.resetButtonText}>↺ Réinitialiser</Text>
      </TouchableOpacity>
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
  saveButton: {
    padding: 8,
  },
  saveButtonText: {
    fontSize: 20,
  },
  section: {
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    padding: 20,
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    flexWrap: 'wrap',
    gap: 8,
  },
  settingLabel: {
    fontSize: 14,
    flex: 2,
  },
  settingInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    minWidth: 100,
  },
  smallInput: {
    width: 80,
  },
  settingUnit: {
    fontSize: 12,
    color: COLORS.gray500,
    width: 30,
  },
  resetButton: {
    marginHorizontal: 20,
    marginVertical: 30,
    backgroundColor: COLORS.gray100,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  resetButtonText: {
    color: COLORS.gray700,
    fontWeight: '600',
  },
});