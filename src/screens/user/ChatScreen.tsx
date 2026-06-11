// src/screens/user/ChatScreen.tsx
import { useEffect, useRef, useState } from 'react';
import {
    FlatList,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { COLORS } from '../../config';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import { chatService } from '../../services/ChatService';
import { FriendService } from '../../services/FriendService';
import { Conversation, Message } from '../../types';

export default function ChatScreen({navigation, route}: any) {
  const {colors} = useTheme();
  const {user, getToken} = useAuth();
  const {showError, playNotificationSound} = useNotification();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedContact, setSelectedContact] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);
  const flatListRef = useRef<FlatList>(null);

  const friendId = route.params?.friendId;

  useEffect(() => {
    const token = getToken();
    if (token) {
      chatService.connect(token);
    }

    loadConversations();

    const unsubscribeNewMessage = chatService.onNewMessage((msg) => {
      if (selectedContact && msg.senderId === selectedContact.userId) {
        setMessages(prev => [...prev, msg]);
        setTimeout(() => flatListRef.current?.scrollToEnd(), 100);
        chatService.markAsRead(selectedContact.userId);
      } else {
        playNotificationSound();
        loadConversations();
      }
    });

    const unsubscribeTyping = chatService.onTyping((data) => {
      if (selectedContact && data.userId === selectedContact.userId) {
        setIsTyping(data.isTyping);
      }
    });

    return () => {
      unsubscribeNewMessage();
      unsubscribeTyping();
      chatService.disconnect();
    };
  }, []);

  useEffect(() => {
    if (friendId) {
      loadConversationWithFriend(friendId);
    }
  }, [friendId]);

  const loadConversations = async () => {
    try {
      const convs = await chatService.getConversations();
      setConversations(convs);
    } catch (error) {
      showError('Erreur chargement conversations');
    }
  };

  const loadConversationWithFriend = async (userId: string) => {
    try {
      const convs = await chatService.getConversations();
      const existing = convs.find(c => c.userId === userId);
      if (existing) {
        selectConversation(existing);
      } else {
        const friends = await FriendService.getFriends();
        const friend = friends.find(f => f.friend?.id === userId)?.friend;
        if (friend) {
          const newConv: Conversation = {
            userId: friend.id,
            firstName: friend.firstName,
            lastName: friend.lastName,
            profilePicture: friend.profilePicture,
            lastMessageTime: new Date(),
            unreadCount: 0,
            isOnline: false,
          };
          setConversations(prev => [newConv, ...prev]);
          selectConversation(newConv);
        }
      }
    } catch (error) {
      showError('Erreur');
    }
  };

  const selectConversation = async (conv: Conversation) => {
    setSelectedContact(conv);
    try {
      const msgs = await chatService.getMessages(conv.userId);
      setMessages(msgs.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()));
      setTimeout(() => flatListRef.current?.scrollToEnd(), 100);
      await chatService.markAsRead(conv.userId);
      setConversations(prev =>
        prev.map(c =>
          c.userId === conv.userId ? {...c, unreadCount: 0} : c
        )
      );
    } catch (error) {
      showError('Erreur chargement messages');
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedContact) return;
    const tempMsg: Message = {
      id: 'temp-' + Date.now(),
      senderId: user!.id,
      receiverId: selectedContact.userId,
      type: 'text',
      content: newMessage,
      isRead: false,
      isDelivered: false,
      createdAt: new Date(),
    };
    setMessages(prev => [...prev, tempMsg]);
    setNewMessage('');
    setTimeout(() => flatListRef.current?.scrollToEnd(), 100);
    chatService.sendMessage({
      receiverId: selectedContact.userId,
      type: 'text',
      content: newMessage,
    });
    chatService.sendTyping(selectedContact.userId, false);
    if (typingTimeout) clearTimeout(typingTimeout);
  };

  const onTyping = () => {
    if (!selectedContact) return;
    chatService.sendTyping(selectedContact.userId, true);
    if (typingTimeout) clearTimeout(typingTimeout);
    const timeout = setTimeout(() => {
      chatService.sendTyping(selectedContact.userId, false);
    }, 1000);
    setTypingTimeout(timeout);
  };

  const formatTime = (date: Date) => {
    const d = new Date(date);
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`;
  };

  if (!selectedContact) {
    return (
      <View style={[styles.container, {backgroundColor: colors.background}]}>
        <View style={[styles.header, {backgroundColor: COLORS.primary}]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Messages</Text>
          <View style={{width: 40}} />
        </View>
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.userId}
          renderItem={({item}) => (
            <TouchableOpacity style={[styles.convItem, {backgroundColor: colors.card}]} onPress={() => selectConversation(item)}>
              <View style={styles.convAvatar}>
                <Text style={styles.convAvatarText}>{getInitials(item.firstName, item.lastName)}</Text>
                {item.isOnline && <View style={styles.onlineDot} />}
              </View>
              <View style={styles.convInfo}>
                <Text style={[styles.convName, {color: colors.text}]}>
                  {item.firstName} {item.lastName}
                </Text>
                <Text style={styles.convLastMsg} numberOfLines={1}>
                  {item.lastMessage?.content || 'Nouvelle conversation'}
                </Text>
              </View>
              {item.unreadCount > 0 && (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadText}>{item.unreadCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text style={styles.emptyText}>Aucune conversation</Text>
          }
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, {backgroundColor: colors.background}]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
      <View style={[styles.chatHeader, {backgroundColor: COLORS.primary}]}>
        <TouchableOpacity onPress={() => setSelectedContact(null)} style={styles.backButton}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <View style={styles.chatHeaderInfo}>
          <View style={styles.chatHeaderAvatar}>
            <Text style={styles.chatHeaderAvatarText}>
              {getInitials(selectedContact.firstName, selectedContact.lastName)}
            </Text>
          </View>
          <View>
            <Text style={styles.chatHeaderName}>
              {selectedContact.firstName} {selectedContact.lastName}
            </Text>
            <Text style={styles.chatHeaderStatus}>
              {isTyping ? 'En train d\'écrire...' : (selectedContact.isOnline ? 'En ligne' : 'Hors ligne')}
            </Text>
          </View>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Profile', {id: selectedContact.userId})}>
          <Text style={styles.infoButton}>ℹ️</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({item}) => (
          <View style={[styles.messageRow, item.senderId === user?.id ? styles.messageRowOwn : styles.messageRowOther]}>
            <View style={[styles.messageBubble, item.senderId === user?.id ? styles.messageBubbleOwn : styles.messageBubbleOther]}>
              <Text style={[styles.messageText, item.senderId === user?.id ? styles.messageTextOwn : styles.messageTextOther]}>
                {item.content || item.emoji}
              </Text>
              <Text style={styles.messageTime}>{formatTime(item.createdAt)}</Text>
            </View>
          </View>
        )}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
      />

      <View style={styles.inputContainer}>
        <TextInput
          style={[styles.input, {backgroundColor: colors.card, color: colors.text}]}
          placeholder="Écrire un message..."
          placeholderTextColor={COLORS.gray500}
          value={newMessage}
          onChangeText={setNewMessage}
          onKeyPress={onTyping}
          multiline
        />
        <TouchableOpacity
          style={[styles.sendButton, !newMessage.trim() && styles.sendButtonDisabled]}
          onPress={sendMessage}
          disabled={!newMessage.trim()}>
          <Text style={styles.sendButtonText}>📤</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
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
  convItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 12,
    gap: 12,
  },
  convAvatar: {
    position: 'relative',
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  convAvatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.success,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  convInfo: {
    flex: 1,
  },
  convName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  convLastMsg: {
    fontSize: 13,
    color: COLORS.gray500,
  },
  unreadBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  unreadText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyText: {
    textAlign: 'center',
    color: COLORS.gray500,
    marginTop: 40,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingBottom: 16,
    paddingHorizontal: 16,
  },
  chatHeaderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  chatHeaderAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatHeaderAvatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  chatHeaderName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  chatHeaderStatus: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  infoButton: {
    fontSize: 20,
    padding: 8,
  },
  messageRow: {
    flexDirection: 'row',
    marginVertical: 4,
    marginHorizontal: 12,
  },
  messageRowOwn: {
    justifyContent: 'flex-end',
  },
  messageRowOther: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 20,
  },
  messageBubbleOwn: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4,
  },
  messageBubbleOther: {
    backgroundColor: COLORS.gray200,
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 14,
  },
  messageTextOwn: {
    color: COLORS.white,
  },
  messageTextOther: {
    color: COLORS.gray900,
  },
  messageTime: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray200,
    gap: 8,
  },
  input: {
    flex: 1,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    maxHeight: 100,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.gray300,
  },
  sendButtonText: {
    fontSize: 20,
  },
});