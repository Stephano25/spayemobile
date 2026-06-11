import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { COLORS, formatAmount } from '../../config';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import { TransactionService } from '../../services/TransactionService';
import { WalletService } from '../../services/WalletService';

type Operator = {
  id: 'airtel' | 'orange' | 'mvola';
  name: string;
  icon: string;
  color: string;
  prefix: string;
  gradient: string;
};

export default function MobileMoneyScreen() {
  const {colors} = useTheme();
  const {showError, showSuccess} = useNotification();
  const {user} = useAuth();
  const [balance, setBalance] = useState(0);
  const [selectedOperator, setSelectedOperator] = useState<Operator | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [step, setStep] = useState<'operator' | 'form' | 'confirm'>('operator');
  const [isLoading, setIsLoading] = useState(false);

  const operators: Operator[] = [
    {
      id: 'airtel',
      name: 'Airtel Money',
      icon: '📱',
      color: '#e60000',
      prefix: '033',
      gradient: 'linear-gradient(135deg, #e60000, #b30000)',
    },
    {
      id: 'orange',
      name: 'Orange Money',
      icon: '📱',
      color: '#ff7900',
      prefix: '032',
      gradient: 'linear-gradient(135deg, #ff7900, #cc6100)',
    },
    {
      id: 'mvola',
      name: 'MVola',
      icon: '📱',
      color: '#e91e63',
      prefix: '034',
      gradient: 'linear-gradient(135deg, #e91e63, #c2185b)',
    },
  ];

  const quickAmounts = [100, 500, 1000, 5000, 10000, 20000, 50000, 100000];
  const MIN_AMOUNT = 100;
  const MAX_AMOUNT = 100000000;
  const MINIMUM_FEE = 200;

  useEffect(() => {
    loadBalance();
  }, []);

  const loadBalance = async () => {
    try {
      const wallet = await WalletService.getWallet();
      setBalance(wallet.balance);
    } catch (error) {
      showError('Erreur chargement solde');
    }
  };

  const selectOperator = (operator: Operator) => {
    setSelectedOperator(operator);
    setPhoneNumber(operator.prefix);
    setStep('form');
  };

  const calculateFee = (): number => {
    if (!selectedOperator || !amount) return 0;
    const amountNum = parseFloat(amount);
    let feePercentage = 0;
    switch (selectedOperator.id) {
      case 'airtel': feePercentage = 0.5; break;
      case 'orange': feePercentage = 0.5; break;
      case 'mvola': feePercentage = 0.5; break;
    }
    let fee = (amountNum * feePercentage) / 100;
    if (fee < MINIMUM_FEE) fee = MINIMUM_FEE;
    return Math.ceil(fee);
  };

  const calculateTotal = (): number => {
    const amountNum = parseFloat(amount) || 0;
    return amountNum + calculateFee();
  };

  const goToConfirmation = () => {
    const amountNum = parseFloat(amount);
    if (!phoneNumber || !/^[0-9]{9,10}$/.test(phoneNumber)) {
      showError('Numéro invalide (9-10 chiffres)');
      return;
    }
    if (isNaN(amountNum) || amountNum < MIN_AMOUNT) {
      showError(`Montant minimum: ${formatAmount(MIN_AMOUNT)} Ar`);
      return;
    }
    if (amountNum > MAX_AMOUNT) {
      showError(`Montant maximum: ${formatAmount(MAX_AMOUNT)} Ar`);
      return;
    }
    if (calculateTotal() > balance) {
      showError(`Solde insuffisant. Total avec frais: ${formatAmount(calculateTotal())} Ar`);
      return;
    }
    setStep('confirm');
  };

  const processTransfer = async () => {
    if (!selectedOperator) return;
    setIsLoading(true);
    try {
      await TransactionService.mobileMoneyTransfer({
        operator: selectedOperator.id,
        phoneNumber: phoneNumber.replace(/\s/g, ''),
        amount: parseFloat(amount),
      });
      showSuccess(`Transfert de ${formatAmount(parseFloat(amount))} Ar vers ${selectedOperator.name} réussi`);
      router.back();
    } catch (error: any) {
      showError(error.response?.data?.message || 'Erreur lors du transfert');
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setSelectedOperator(null);
    setPhoneNumber('');
    setAmount('');
    setStep('operator');
    loadBalance();
  };

  if (step === 'confirm' && selectedOperator) {
    const amountNum = parseFloat(amount) || 0;
    const fee = calculateFee();
    const total = calculateTotal();
    const remainingBalance = balance - total;

    return (
      <ScrollView style={[styles.container, {backgroundColor: colors.background}]}>
        <View style={[styles.header, {backgroundColor: COLORS.primary}]}>
          <TouchableOpacity onPress={() => setStep('form')} style={styles.backButton}>
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Confirmation</Text>
          <View style={{width: 40}} />
        </View>

        <View style={styles.confirmCard}>
          <View style={styles.confirmIcon}>
            <Text style={styles.confirmIconText}>✓</Text>
          </View>
          <Text style={styles.confirmTitle}>Confirmez le transfert</Text>

          <View style={styles.confirmDetails}>
            <View style={styles.confirmRow}>
              <Text style={styles.confirmLabel}>Opérateur</Text>
              <Text style={styles.confirmValue}>{selectedOperator.name}</Text>
            </View>
            <View style={styles.confirmRow}>
              <Text style={styles.confirmLabel}>Numéro</Text>
              <Text style={styles.confirmValue}>{phoneNumber}</Text>
            </View>
            <View style={styles.confirmRow}>
              <Text style={styles.confirmLabel}>Montant</Text>
              <Text style={[styles.confirmValue, styles.amountValue]}>
                {formatAmount(amountNum)} Ar
              </Text>
            </View>
            <View style={styles.confirmRow}>
              <Text style={styles.confirmLabel}>Frais</Text>
              <Text style={styles.confirmValue}>+ {formatAmount(fee)} Ar</Text>
            </View>
            <View style={styles.confirmDivider} />
            <View style={styles.confirmRow}>
              <Text style={styles.confirmLabel}>Total à débiter</Text>
              <Text style={[styles.confirmValue, styles.totalValue]}>
                {formatAmount(total)} Ar
              </Text>
            </View>
            <View style={styles.confirmRow}>
              <Text style={styles.confirmLabel}>Solde après</Text>
              <Text style={[styles.confirmValue, remainingBalance < 0 && styles.insufficientBalance]}>
                {formatAmount(remainingBalance)} Ar
              </Text>
            </View>
          </View>

          <View style={styles.confirmActions}>
            <TouchableOpacity
              style={[styles.confirmButton, styles.cancelButton]}
              onPress={() => setStep('form')}>
              <Text style={styles.cancelButtonText}>Retour</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmButton, styles.confirmButtonActive]}
              onPress={processTransfer}
              disabled={isLoading || remainingBalance < 0}>
              {isLoading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.confirmButtonText}>Confirmer</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    );
  }

  if (step === 'form' && selectedOperator) {
    const amountNum = parseFloat(amount) || 0;
    const fee = calculateFee();
    const total = calculateTotal();

    return (
      <ScrollView style={[styles.container, {backgroundColor: colors.background}]}>
        <View style={[styles.header, {backgroundColor: COLORS.primary}]}>
          <TouchableOpacity onPress={() => setStep('operator')} style={styles.backButton}>
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Mobile Money</Text>
          <View style={{width: 40}} />
        </View>

        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Solde disponible</Text>
          <Text style={styles.balanceAmount}>{formatAmount(balance)} Ar</Text>
        </View>

        <View style={styles.formCard}>
          <View style={styles.selectedOperatorCard}>
            <View style={[styles.operatorBadge, {backgroundColor: selectedOperator.color + '20'}]}>
              <Text style={styles.operatorIcon}>{selectedOperator.icon}</Text>
            </View>
            <Text style={[styles.operatorName, {color: colors.text}]}>{selectedOperator.name}</Text>
            <TouchableOpacity onPress={() => setStep('operator')}>
              <Text style={styles.changeOperatorText}>Changer</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Numéro de téléphone</Text>
            <TextInput
              style={[styles.input, {borderColor: colors.border, color: colors.text}]}
              placeholder="034 12 345 67"
              placeholderTextColor={COLORS.gray500}
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
            />
            <Text style={styles.inputHint}>Format: 9 ou 10 chiffres</Text>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Montant (Ar)</Text>
            <TextInput
              style={[styles.input, styles.amountInput, {borderColor: colors.border, color: colors.text}]}
              placeholder="0"
              placeholderTextColor={COLORS.gray500}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
            />
            <View style={styles.quickAmounts}>
              {quickAmounts.map((preset) => (
                <TouchableOpacity
                  key={preset}
                  style={[styles.quickAmountButton, parseFloat(amount) === preset && styles.quickAmountActive]}
                  onPress={() => setAmount(preset.toString())}>
                  <Text style={[styles.quickAmountText, parseFloat(amount) === preset && styles.quickAmountTextActive]}>
                    {formatAmount(preset)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {amountNum > 0 && (
            <View style={styles.feePreview}>
              <View style={styles.feeRow}>
                <Text style={styles.feeLabel}>Montant</Text>
                <Text style={styles.feeValue}>{formatAmount(amountNum)} Ar</Text>
              </View>
              <View style={styles.feeRow}>
                <Text style={styles.feeLabel}>Frais ({selectedOperator.id === 'airtel' ? '0.5' : '0.5'}%)</Text>
                <Text style={styles.feeValue}>+ {formatAmount(fee)} Ar</Text>
              </View>
              <View style={styles.feeDivider} />
              <View style={styles.feeRow}>
                <Text style={[styles.feeLabel, styles.totalLabel]}>Total à débiter</Text>
                <Text style={[styles.feeValue, styles.totalValue]}>{formatAmount(total)} Ar</Text>
              </View>
            </View>
          )}

          <TouchableOpacity
            style={[styles.continueButton, (!phoneNumber || !amount) && styles.continueButtonDisabled]}
            onPress={goToConfirmation}
            disabled={!phoneNumber || !amount}>
            <Text style={styles.continueButtonText}>Continuer</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={[styles.container, {backgroundColor: colors.background}]}>
      <View style={[styles.header, {backgroundColor: COLORS.primary}]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mobile Money</Text>
        <View style={{width: 40}} />
      </View>

      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Solde disponible</Text>
        <Text style={styles.balanceAmount}>{formatAmount(balance)} Ar</Text>
      </View>

      <Text style={[styles.sectionTitle, {color: colors.text}]}>Choisissez votre opérateur</Text>
      <View style={styles.operatorsGrid}>
        {operators.map((op) => (
          <TouchableOpacity
            key={op.id}
            style={[styles.operatorCard, {backgroundColor: colors.card}]}
            onPress={() => selectOperator(op)}>
            <View style={[styles.operatorIconCircle, {backgroundColor: op.color + '20'}]}>
              <Text style={styles.operatorIconEmoji}>{op.icon}</Text>
            </View>
            <Text style={[styles.operatorCardName, {color: colors.text}]}>{op.name}</Text>
            <Text style={styles.operatorPrefix}>{op.prefix}</Text>
          </TouchableOpacity>
        ))}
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
  balanceCard: {
    backgroundColor: COLORS.white,
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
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
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginHorizontal: 20,
    marginTop: 24,
    marginBottom: 12,
  },
  operatorsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: 20,
    gap: 12,
  },
  operatorCard: {
    width: '31%',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    shadowColor: COLORS.black,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  operatorIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  operatorIconEmoji: {
    fontSize: 24,
  },
  operatorCardName: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  operatorPrefix: {
    fontSize: 10,
    color: COLORS.gray500,
    marginTop: 4,
  },
  formCard: {
    backgroundColor: COLORS.white,
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    padding: 20,
    marginBottom: 40,
  },
  selectedOperatorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: COLORS.gray100,
    borderRadius: 12,
    marginBottom: 20,
    gap: 12,
  },
  operatorBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  operatorIcon: {
    fontSize: 20,
  },
  operatorName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  changeOperatorText: {
    fontSize: 12,
    color: COLORS.primary,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.gray700,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
  },
  inputHint: {
    fontSize: 11,
    color: COLORS.gray500,
    marginTop: 4,
  },
  amountInput: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  quickAmounts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
    gap: 8,
  },
  quickAmountButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: COLORS.gray100,
  },
  quickAmountActive: {
    backgroundColor: COLORS.primary,
  },
  quickAmountText: {
    fontSize: 12,
    color: COLORS.gray700,
  },
  quickAmountTextActive: {
    color: COLORS.white,
  },
  feePreview: {
    backgroundColor: COLORS.gray100,
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    marginBottom: 20,
  },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  feeLabel: {
    fontSize: 14,
    color: COLORS.gray600,
  },
  feeValue: {
    fontSize: 14,
    color: COLORS.gray900,
  },
  feeDivider: {
    height: 1,
    backgroundColor: COLORS.gray300,
    marginVertical: 10,
  },
  totalLabel: {
    fontWeight: 'bold',
    color: COLORS.gray900,
  },
  totalValue: {
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  continueButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  continueButtonDisabled: {
    backgroundColor: COLORS.gray300,
  },
  continueButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  confirmCard: {
    backgroundColor: COLORS.white,
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
  },
  confirmIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.success,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  confirmIconText: {
    fontSize: 32,
    color: COLORS.white,
  },
  confirmTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.gray900,
    marginBottom: 20,
  },
  confirmDetails: {
    width: '100%',
    marginBottom: 24,
  },
  confirmRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  confirmLabel: {
    fontSize: 14,
    color: COLORS.gray600,
  },
  confirmValue: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.gray900,
  },
  amountValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  insufficientBalance: {
    color: COLORS.error,
  },
  confirmDivider: {
    height: 1,
    backgroundColor: COLORS.gray200,
    marginVertical: 8,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  confirmButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: COLORS.gray100,
  },
  cancelButtonText: {
    color: COLORS.gray700,
    fontWeight: '600',
  },
  confirmButtonActive: {
    backgroundColor: COLORS.primary,
  },
  confirmButtonText: {
    color: COLORS.white,
    fontWeight: 'bold',
  },
});