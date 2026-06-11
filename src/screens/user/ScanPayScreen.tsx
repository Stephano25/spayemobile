import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import React, { useState } from 'react';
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

export default function ScanPayScreen() {
  const {colors} = useTheme();
  const {showError, showSuccess} = useNotification();
  const {user} = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [isScanning, setIsScanning] = useState(true);
  const [scannedData, setScannedData] = useState<any>(null);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [balance, setBalance] = useState(0);
  const [showPaymentForm, setShowPaymentForm] = useState(false);

  const quickAmounts = [1000, 5000, 10000, 20000, 50000, 100000];

  const handleBarCodeScanned = async (result: any) => {
    if (!isScanning) return;
    setIsScanning(false);
    
    try {
      let data;
      try {
        data = JSON.parse(result.data);
      } catch {
        data = { qrCode: result.data, type: 'payment' };
      }
      
      if (data.type === 'payment' || data.type === 'payment_request') {
        setScannedData(data);
        const wallet = await WalletService.getWallet();
        setBalance(wallet.balance);
        setShowPaymentForm(true);
        if (data.amount) setAmount(data.amount.toString());
      } else {
        showError('QR code invalide');
        setIsScanning(true);
      }
    } catch (error) {
      showError('Erreur lecture QR code');
      setIsScanning(true);
    }
  };

  const processPayment = async () => {
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum < 100) {
      showError('Montant minimum: 100 Ar');
      return;
    }
    if (amountNum > balance) {
      showError('Solde insuffisant');
      return;
    }
    
    setIsProcessing(true);
    try {
      await TransactionService.scanAndPay({
        receiverQrCode: scannedData?.qrCode || scannedData?.qrCode,
        amount: amountNum,
        description: description || 'Paiement par scan',
      });
      showSuccess(`Paiement de ${formatAmount(amountNum)} Ar effectué`);
      router.back();
    } catch (error: any) {
      showError(error.response?.data?.message || 'Erreur lors du paiement');
      setIsProcessing(false);
    }
  };

  const resetScanner = () => {
    setIsScanning(true);
    setShowPaymentForm(false);
    setScannedData(null);
    setAmount('');
    setDescription('');
  };

  if (!permission?.granted) {
    return (
      <View style={[styles.container, {backgroundColor: colors.background}]}>
        <View style={[styles.header, {backgroundColor: COLORS.primary}]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Scanner & Payer</Text>
          <View style={{width: 40}} />
        </View>
        <View style={styles.noCameraContainer}>
          <Text style={styles.noCameraText}>Permission caméra requise</Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Autoriser la caméra</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (showPaymentForm && scannedData) {
    const amountNum = parseFloat(amount) || 0;
    return (
      <ScrollView style={[styles.container, {backgroundColor: colors.background}]}>
        <View style={[styles.header, {backgroundColor: COLORS.primary}]}>
          <TouchableOpacity onPress={resetScanner} style={styles.backButton}>
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Paiement</Text>
          <View style={{width: 40}} />
        </View>

        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Votre solde</Text>
          <Text style={styles.balanceAmount}>{formatAmount(balance)} Ar</Text>
        </View>

        <View style={[styles.formCard, {backgroundColor: colors.card}]}>
          <View style={styles.userInfoCard}>
            <View style={styles.qrIconCircle}>
              <Text style={styles.qrIcon}>📷</Text>
            </View>
            <View>
              <Text style={[styles.userInfoTitle, {color: colors.text}]}>Paiement par QR code</Text>
              <Text style={styles.userInfoCode}>{scannedData.qrCode || scannedData.code}</Text>
            </View>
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

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Description (optionnelle)</Text>
            <TextInput
              style={[styles.input, styles.descriptionInput, {borderColor: colors.border, color: colors.text}]}
              placeholder="Ex: Paiement repas, cadeau..."
              placeholderTextColor={COLORS.gray500}
              value={description}
              onChangeText={setDescription}
              multiline
            />
          </View>

          <View style={styles.buttonRow}>
            <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={resetScanner}>
              <Text style={styles.cancelButtonText}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.payButton, (!amount || amountNum > balance) && styles.payButtonDisabled]}
              onPress={processPayment}
              disabled={!amount || amountNum > balance || isProcessing}>
              {isProcessing ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.payButtonText}>
                  Payer {amountNum > 0 ? formatAmount(amountNum) : ''} Ar
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={[styles.container, {backgroundColor: colors.background}]}>
      <View style={[styles.header, {backgroundColor: COLORS.primary}]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Scanner & Payer</Text>
        <View style={{width: 40}} />
      </View>

      <View style={styles.cameraContainer}>
        <CameraView
          style={styles.camera}
          facing="back"
          onBarcodeScanned={isScanning ? handleBarCodeScanned : undefined}
          barcodeScannerSettings={{
            barcodeTypes: ['qr'],
          }}
        />
        <View style={styles.scanOverlay}>
          <View style={styles.scanFrame} />
          <Text style={styles.scanText}>Placez le QR code dans le cadre</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.simulateButton} onPress={() => {
        handleBarCodeScanned({ data: JSON.stringify({ type: 'payment', qrCode: user?.qrCode }) });
      }}>
        <Text style={styles.simulateButtonText}>📷 Simuler un scan</Text>
      </TouchableOpacity>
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
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  scanOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: COLORS.white,
    borderRadius: 20,
    backgroundColor: 'transparent',
  },
  scanText: {
    marginTop: 20,
    color: COLORS.white,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    fontSize: 14,
  },
  simulateButton: {
    position: 'absolute',
    bottom: 30,
    alignSelf: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 30,
    shadowColor: COLORS.black,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  simulateButtonText: {
    color: COLORS.white,
    fontWeight: 'bold',
  },
  noCameraContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noCameraText: {
    fontSize: 16,
    color: COLORS.gray600,
    marginBottom: 20,
  },
  permissionButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  permissionButtonText: {
    color: COLORS.white,
    fontWeight: 'bold',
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
  formCard: {
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    padding: 20,
    marginBottom: 40,
    shadowColor: COLORS.black,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  userInfoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.gray100,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    gap: 12,
  },
  qrIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrIcon: {
    fontSize: 24,
  },
  userInfoTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  userInfoCode: {
    fontSize: 12,
    color: COLORS.gray500,
    fontFamily: 'monospace',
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
  amountInput: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  descriptionInput: {
    minHeight: 80,
    textAlignVertical: 'top',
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
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  button: {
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
  payButton: {
    backgroundColor: COLORS.primary,
  },
  payButtonDisabled: {
    backgroundColor: COLORS.gray300,
  },
  payButtonText: {
    color: COLORS.white,
    fontWeight: 'bold',
  },
});