import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { PERMISSIONS, request, RESULTS } from 'react-native-permissions';
import QRCode from 'react-native-qrcode-svg';
import Share from 'react-native-share';
import { Camera, useCameraDevices } from 'react-native-vision-camera';
import { COLORS } from '../../config';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import { FriendService } from '../../services/FriendService';
import { Friend } from '../../types';

export default function FriendsScreen({navigation}: any) {
  const {colors} = useTheme();
  const {user} = useAuth();
  const {showError, showSuccess} = useNotification();
  
  const [friends, setFriends] = useState<Friend[]>([]);
  const [friendRequests, setFriendRequests] = useState<any[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<Friend[]>([]);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [showBlockedUsers, setShowBlockedUsers] = useState(false);
  const [showMyQRCode, setShowMyQRCode] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState(false);
  
  const devices = useCameraDevices();
  const device = devices.back;

  useEffect(() => {
    checkCameraPermission();
    loadData();
  }, []);

  const checkCameraPermission = async () => {
    const permission = await request(
      Platform.OS === 'ios' 
        ? PERMISSIONS.IOS.CAMERA 
        : PERMISSIONS.ANDROID.CAMERA
    );
    setHasCameraPermission(permission === RESULTS.GRANTED);
  };

  const loadData = async () => {
    try {
      const [friendsList, requests, blocked, suggestionsList] = await Promise.all([
        FriendService.getFriends(),
        FriendService.getFriendRequests(),
        FriendService.getBlockedUsers(),
        FriendService.getSuggestions(),
      ]);
      setFriends(friendsList.filter(f => f.status === 'accepted'));
      setFriendRequests(requests);
      setBlockedUsers(blocked);
      setSuggestions(suggestionsList);
    } catch (error) {
      showError('Erreur chargement des amis');
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const searchUsers = async () => {
    if (searchQuery.length < 2) return;
    try {
      const results = await FriendService.searchUsers(searchQuery);
      setSearchResults(results);
    } catch (error) {
      showError('Erreur recherche');
    }
  };

  const sendFriendRequest = async (userId: string) => {
    try {
      await FriendService.sendFriendRequest(userId);
      showSuccess('Demande d\'ami envoyée');
      setSearchResults([]);
      setSearchQuery('');
      setShowAddFriend(false);
      loadData();
    } catch (error: any) {
      showError(error.response?.data?.message || 'Erreur');
    }
  };

  const acceptRequest = async (requestId: string) => {
    try {
      await FriendService.acceptFriendRequest(requestId);
      showSuccess('Demande acceptée');
      loadData();
    } catch (error) {
      showError('Erreur');
    }
  };

  const declineRequest = async (requestId: string) => {
    try {
      await FriendService.declineFriendRequest(requestId);
      showSuccess('Demande refusée');
      loadData();
    } catch (error) {
      showError('Erreur');
    }
  };

  const removeFriend = async (friendId: string, friendName: string) => {
    Alert.alert(
      'Supprimer un ami',
      `Voulez-vous vraiment supprimer ${friendName} de vos amis ?`,
      [
        {text: 'Annuler', style: 'cancel'},
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await FriendService.removeFriend(friendId);
              showSuccess('Ami supprimé');
              loadData();
            } catch (error) {
              showError('Erreur');
            }
          },
        },
      ]
    );
  };

  const blockUser = async (userId: string, userName: string) => {
    Alert.alert(
      'Bloquer un utilisateur',
      `Voulez-vous vraiment bloquer ${userName} ?`,
      [
        {text: 'Annuler', style: 'cancel'},
        {
          text: 'Bloquer',
          style: 'destructive',
          onPress: async () => {
            try {
              await FriendService.blockUser(userId);
              showSuccess('Utilisateur bloqué');
              loadData();
            } catch (error) {
              showError('Erreur');
            }
          },
        },
      ]
    );
  };

  const unblockUser = async (userId: string, userName: string) => {
    Alert.alert(
      'Débloquer un utilisateur',
      `Voulez-vous vraiment débloquer ${userName} ?`,
      [
        {text: 'Annuler', style: 'cancel'},
        {
          text: 'Débloquer',
          onPress: async () => {
            try {
              await FriendService.unblockUser(userId);
              showSuccess('Utilisateur débloqué');
              loadData();
            } catch (error) {
              showError('Erreur');
            }
          },
        },
      ]
    );
  };

  const startChat = (friendId: string) => {
    navigation.navigate('Chat', {friendId});
  };

  // QR Code pour ajout d'ami
  const getQRData = () => {
    const qrData = JSON.stringify({
      type: 'add_friend',
      userId: user?.id,
      userName: `${user?.firstName} ${user?.lastName}`,
      timestamp: new Date().toISOString(),
    });
    return qrData;
  };

  const shareQRCode = async () => {
    try {
      const shareOptions = {
        title: 'Mon QR Code SPaye',
        message: `Ajoutez-moi comme ami sur SPaye !\nMon code: ${user?.qrCode}`,
        url: `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(getQRData())}`,
      };
      await Share.open(shareOptions);
    } catch (error) {
      console.log(error);
    }
  };

  // Scanner de QR Code
  const handleBarCodeScanned = async (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.codeStringValue);
      if (data.type === 'add_friend' && data.userId) {
        setShowScanner(false);
        Alert.alert(
          'Ajouter un ami',
          `Voulez-vous envoyer une demande d'ami à ${data.userName || 'cet utilisateur'} ?`,
          [
            {text: 'Annuler', style: 'cancel'},
            {
              text: 'Ajouter',
              onPress: () => sendFriendRequest(data.userId),
            },
          ]
        );
      } else {
        showError('QR code invalide');
      }
    } catch (error) {
      // Si ce n'est pas du JSON, essayer comme ID direct
      const qrText = event.nativeEvent.codeStringValue;
      if (qrText && qrText.length > 0) {
        setShowScanner(false);
        Alert.alert(
          'Ajouter un ami',
          `Voulez-vous envoyer une demande d'ami à cet utilisateur ?`,
          [
            {text: 'Annuler', style: 'cancel'},
            {text: 'Ajouter', onPress: () => sendFriendRequest(qrText)},
          ]
        );
      } else {
        showError('QR code invalide');
      }
    }
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`;
  };

  const onlineFriends = friends.filter(f => f.friend?.isOnline === true);
  const acceptedFriends = friends.filter(f => f.status === 'accepted');

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, {backgroundColor: colors.background}]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, {backgroundColor: colors.background}]}>
      {/* Header */}
      <View style={[styles.header, {backgroundColor: COLORS.primary}]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mes Amis</Text>
        <View style={styles.headerActions}>
          {/* QR Code Scanner */}
          <TouchableOpacity
            style={styles.headerAction}
            onPress={() => setShowScanner(true)}>
            <Text style={styles.headerActionIcon}>📷</Text>
          </TouchableOpacity>
          {/* Show My QR Code */}
          <TouchableOpacity
            style={styles.headerAction}
            onPress={() => setShowMyQRCode(true)}>
            <Text style={styles.headerActionIcon}>📱</Text>
          </TouchableOpacity>
          {/* Add Friend */}
          <TouchableOpacity
            style={styles.headerAction}
            onPress={() => setShowAddFriend(true)}>
            <Text style={styles.headerActionIcon}>➕</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        
        {/* Online Friends Section */}
        {onlineFriends.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.onlineDot} />
              <Text style={[styles.sectionTitle, {color: colors.text}]}>
                En ligne ({onlineFriends.length})
              </Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.onlineList}>
              {onlineFriends.map((friend) => (
                <TouchableOpacity
                  key={friend.id}
                  style={styles.onlineItem}
                  onPress={() => startChat(friend.friend!.id)}>
                  <View style={styles.onlineAvatar}>
                    <Text style={styles.onlineAvatarText}>
                      {getInitials(friend.friend!.firstName, friend.friend!.lastName)}
                    </Text>
                    <View style={styles.onlineIndicator} />
                  </View>
                  <Text style={[styles.onlineName, {color: colors.text}]} numberOfLines={1}>
                    {friend.friend!.firstName}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Friend Requests Section */}
        {friendRequests.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, {color: colors.text}]}>
              Demandes reçues ({friendRequests.length})
            </Text>
            {friendRequests.map((request) => (
              <View key={request.id} style={[styles.requestCard, {backgroundColor: colors.card}]}>
                <View style={styles.requestAvatar}>
                  <Text style={styles.requestAvatarText}>
                    {getInitials(request.sender.firstName, request.sender.lastName)}
                  </Text>
                </View>
                <View style={styles.requestInfo}>
                  <Text style={[styles.requestName, {color: colors.text}]}>
                    {request.sender.firstName} {request.sender.lastName}
                  </Text>
                  <Text style={styles.requestEmail}>{request.sender.email}</Text>
                </View>
                <View style={styles.requestActions}>
                  <TouchableOpacity
                    style={[styles.requestButton, styles.acceptButton]}
                    onPress={() => acceptRequest(request.id)}>
                    <Text style={styles.acceptButtonText}>✓</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.requestButton, styles.declineButton]}
                    onPress={() => declineRequest(request.id)}>
                    <Text style={styles.declineButtonText}>✗</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Friends List */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, {color: colors.text}]}>
            Mes amis ({acceptedFriends.length})
          </Text>
          {acceptedFriends.length === 0 ? (
            <View style={[styles.emptyCard, {backgroundColor: colors.card}]}>
              <Text style={styles.emptyEmoji}>👥</Text>
              <Text style={[styles.emptyTitle, {color: colors.text}]}>
                Aucun ami
              </Text>
              <Text style={styles.emptyText}>
                Ajoutez des amis pour leur envoyer de l'argent et discuter
              </Text>
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => setShowAddFriend(true)}>
                <Text style={styles.emptyButtonText}>Ajouter un ami</Text>
              </TouchableOpacity>
            </View>
          ) : (
            acceptedFriends.map((friend) => (
              <View key={friend.id} style={[styles.friendCard, {backgroundColor: colors.card}]}>
                <TouchableOpacity
                  style={styles.friendInfo}
                  onPress={() => startChat(friend.friend!.id)}>
                  <View style={styles.friendAvatar}>
                    <Text style={styles.friendAvatarText}>
                      {getInitials(friend.friend!.firstName, friend.friend!.lastName)}
                    </Text>
                    {friend.friend?.isOnline && <View style={styles.friendOnlineDot} />}
                  </View>
                  <View>
                    <Text style={[styles.friendName, {color: colors.text}]}>
                      {friend.friend!.firstName} {friend.friend!.lastName}
                    </Text>
                    <Text style={styles.friendStatus}>
                      {friend.friend?.isOnline ? 'En ligne' : 'Hors ligne'}
                    </Text>
                  </View>
                </TouchableOpacity>
                <View style={styles.friendActions}>
                  <TouchableOpacity
                    style={styles.friendAction}
                    onPress={() => navigation.navigate('SendMoney', {friendId: friend.friend!.id})}>
                    <Text style={styles.friendActionIcon}>💰</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.friendAction}
                    onPress={() => startChat(friend.friend!.id)}>
                    <Text style={styles.friendActionIcon}>💬</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.friendAction}
                    onPress={() => removeFriend(friend.friend!.id, friend.friend!.firstName)}>
                    <Text style={styles.friendActionIcon}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Add Friend Modal */}
      <Modal visible={showAddFriend} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, {backgroundColor: colors.card}]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, {color: colors.text}]}>
                Ajouter un ami
              </Text>
              <TouchableOpacity onPress={() => setShowAddFriend(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.addMethods}>
              <TouchableOpacity
                style={styles.addMethod}
                onPress={() => {
                  setShowAddFriend(false);
                  setShowScanner(true);
                }}>
                <Text style={styles.addMethodIcon}>📷</Text>
                <Text style={[styles.addMethodText, {color: colors.text}]}>
                  Scanner QR Code
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.addMethod}
                onPress={() => {
                  setShowAddFriend(false);
                  setShowMyQRCode(true);
                }}>
                <Text style={styles.addMethodIcon}>📱</Text>
                <Text style={[styles.addMethodText, {color: colors.text}]}>
                  Mon QR Code
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.searchDivider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>ou recherche par email</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.searchContainer}>
              <TextInput
                style={[styles.searchInput, {borderColor: colors.border, color: colors.text}]}
                placeholder="Email ou téléphone"
                placeholderTextColor={COLORS.gray500}
                value={searchQuery}
                onChangeText={setSearchQuery}
                onSubmitEditing={searchUsers}
              />
              <TouchableOpacity style={styles.searchButton} onPress={searchUsers}>
                <Text style={styles.searchButtonText}>🔍</Text>
              </TouchableOpacity>
            </View>

            {searchResults.length > 0 && (
              <ScrollView style={styles.searchResults}>
                {searchResults.map((result) => (
                  <View key={result.id} style={styles.searchResultItem}>
                    <View style={styles.searchResultAvatar}>
                      <Text style={styles.searchResultAvatarText}>
                        {getInitials(result.firstName, result.lastName)}
                      </Text>
                    </View>
                    <View style={styles.searchResultInfo}>
                      <Text style={[styles.searchResultName, {color: colors.text}]}>
                        {result.firstName} {result.lastName}
                      </Text>
                      <Text style={styles.searchResultEmail}>{result.email}</Text>
                    </View>
                    {result.isFriend ? (
                      <View style={styles.alreadyFriendBadge}>
                        <Text style={styles.alreadyFriendText}>Ami</Text>
                      </View>
                    ) : result.hasPendingRequest ? (
                      <View style={styles.pendingBadge}>
                        <Text style={styles.pendingText}>Envoyée</Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.addFriendButton}
                        onPress={() => sendFriendRequest(result.id)}>
                        <Text style={styles.addFriendButtonText}>Ajouter</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* My QR Code Modal */}
      <Modal visible={showMyQRCode} animationType="fade" transparent>
        <View style={styles.qrModalOverlay}>
          <View style={[styles.qrModalContent, {backgroundColor: colors.card}]}>
            <TouchableOpacity
              style={styles.qrModalClose}
              onPress={() => setShowMyQRCode(false)}>
              <Text style={styles.qrModalCloseText}>✕</Text>
            </TouchableOpacity>
            <Text style={[styles.qrModalTitle, {color: colors.text}]}>
              Mon QR Code
            </Text>
            <Text style={styles.qrModalSubtitle}>
              Scannez ce code pour m'ajouter comme ami
            </Text>
            
            <View style={styles.qrCodeContainer}>
              <QRCode
                value={getQRData()}
                size={250}
                color={COLORS.primary}
                backgroundColor="white"
              />
            </View>
            
            <Text style={styles.qrCodeHint}>
              {user?.firstName} {user?.lastName}
            </Text>
            
            <View style={styles.qrActions}>
              <TouchableOpacity style={styles.qrAction} onPress={shareQRCode}>
                <Text style={styles.qrActionIcon}>📤</Text>
                <Text style={styles.qrActionText}>Partager</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.qrAction}
                onPress={() => {
                  setShowMyQRCode(false);
                  setShowScanner(true);
                }}>
                <Text style={styles.qrActionIcon}>📷</Text>
                <Text style={styles.qrActionText}>Scanner</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* QR Code Scanner Modal */}
      <Modal visible={showScanner} animationType="slide">
        <View style={styles.scannerContainer}>
          <View style={styles.scannerHeader}>
            <Text style={styles.scannerTitle}>Scanner un QR Code</Text>
            <TouchableOpacity onPress={() => setShowScanner(false)}>
              <Text style={styles.scannerClose}>✕</Text>
            </TouchableOpacity>
          </View>
          
          {hasCameraPermission && device ? (
            <Camera
              style={styles.scanner}
              device={device}
              isActive={showScanner}
              onBarCodeScanned={handleBarCodeScanned}
              codeScannerOptions={{
                codeTypes: ['qr', 'ean-13', 'ean-8', 'code-128'],
              }}
            />
          ) : (
            <View style={styles.noCameraContainer}>
              <Text style={styles.noCameraText}>
                Permission caméra non accordée
              </Text>
              <TouchableOpacity
                style={styles.noCameraButton}
                onPress={checkCameraPermission}>
                <Text style={styles.noCameraButtonText}>
                  Autoriser la caméra
                </Text>
              </TouchableOpacity>
            </View>
          )}
          
          <View style={styles.scannerInstructions}>
            <Text style={styles.scannerInstructionsText}>
              Placez le QR code dans le cadre
            </Text>
          </View>
        </View>
      </Modal>
    </View>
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
  headerActions: {
    flexDirection: 'row',
    gap: 16,
  },
  headerAction: {
    padding: 8,
  },
  headerActionIcon: {
    fontSize: 20,
  },
  section: {
    marginTop: 20,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.success,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  onlineList: {
    flexDirection: 'row',
  },
  onlineItem: {
    alignItems: 'center',
    marginRight: 16,
    width: 70,
  },
  onlineAvatar: {
    position: 'relative',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  onlineAvatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.success,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  onlineName: {
    fontSize: 12,
    textAlign: 'center',
  },
  requestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    gap: 12,
  },
  requestAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  requestAvatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  requestInfo: {
    flex: 1,
  },
  requestName: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  requestEmail: {
    fontSize: 12,
    color: COLORS.gray500,
  },
  requestActions: {
    flexDirection: 'row',
    gap: 8,
  },
  requestButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  acceptButton: {
    backgroundColor: COLORS.success,
  },
  acceptButtonText: {
    fontSize: 18,
    color: COLORS.white,
  },
  declineButton: {
    backgroundColor: COLORS.error,
  },
  declineButtonText: {
    fontSize: 18,
    color: COLORS.white,
  },
  friendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  friendInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  friendAvatar: {
    position: 'relative',
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  friendAvatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  friendOnlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.success,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  friendName: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  friendStatus: {
    fontSize: 12,
    color: COLORS.gray500,
  },
  friendActions: {
    flexDirection: 'row',
    gap: 8,
  },
  friendAction: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.gray100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  friendActionIcon: {
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalClose: {
    fontSize: 20,
    padding: 8,
    color: COLORS.gray500,
  },
  addMethods: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  addMethod: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    backgroundColor: COLORS.gray100,
    borderRadius: 12,
    gap: 8,
  },
  addMethodIcon: {
    fontSize: 32,
  },
  addMethodText: {
    fontSize: 14,
    fontWeight: '500',
  },
  searchDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.gray300,
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
    color: COLORS.gray500,
  },
  searchContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
  },
  searchButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchButtonText: {
    fontSize: 20,
  },
  searchResults: {
    maxHeight: 300,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray200,
    gap: 12,
  },
  searchResultAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchResultAvatarText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  searchResultInfo: {
    flex: 1,
  },
  searchResultName: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  searchResultEmail: {
    fontSize: 12,
    color: COLORS.gray500,
  },
  alreadyFriendBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: COLORS.success + '20',
    borderRadius: 20,
  },
  alreadyFriendText: {
    fontSize: 12,
    color: COLORS.success,
  },
  pendingBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: COLORS.warning + '20',
    borderRadius: 20,
  },
  pendingText: {
    fontSize: 12,
    color: COLORS.warning,
  },
  addFriendButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 20,
  },
  addFriendButtonText: {
    fontSize: 12,
    color: COLORS.white,
    fontWeight: '500',
  },
  emptyCard: {
    alignItems: 'center',
    padding: 32,
    borderRadius: 16,
  },
  emptyEmoji: {
    fontSize: 48,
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
    textAlign: 'center',
    marginBottom: 20,
  },
  emptyButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: COLORS.primary,
    borderRadius: 20,
  },
  emptyButtonText: {
    color: COLORS.white,
    fontWeight: '500',
  },
  qrModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrModalContent: {
    width: '85%',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    position: 'relative',
  },
  qrModalClose: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 8,
  },
  qrModalCloseText: {
    fontSize: 18,
    color: COLORS.gray500,
  },
  qrModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  qrModalSubtitle: {
    fontSize: 14,
    color: COLORS.gray500,
    marginBottom: 24,
  },
  qrCodeContainer: {
    padding: 16,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    marginBottom: 16,
  },
  qrCodeHint: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 20,
  },
  qrActions: {
    flexDirection: 'row',
    gap: 20,
  },
  qrAction: {
    alignItems: 'center',
    gap: 8,
  },
  qrActionIcon: {
    fontSize: 24,
  },
  qrActionText: {
    fontSize: 12,
    color: COLORS.gray600,
  },
  scannerContainer: {
    flex: 1,
    backgroundColor: COLORS.black,
  },
  scannerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: COLORS.black,
  },
  scannerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  scannerClose: {
    fontSize: 20,
    color: COLORS.white,
    padding: 8,
  },
  scanner: {
    flex: 1,
  },
  scannerInstructions: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  scannerInstructionsText: {
    color: COLORS.white,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    fontSize: 14,
  },
  noCameraContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noCameraText: {
    color: COLORS.white,
    fontSize: 16,
    marginBottom: 20,
  },
  noCameraButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: COLORS.primary,
    borderRadius: 20,
  },
  noCameraButtonText: {
    color: COLORS.white,
    fontWeight: '500',
  },
});