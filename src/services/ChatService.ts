import axios from 'axios';
import { API_URL, SOCKET_URL } from '../config';
import { Conversation, Message } from '../types';

// Utiliser Expo Camera à la place de react-native-vision-camera
class ChatService {
  private socket: any = null;
  private messageCallbacks: ((msg: Message) => void)[] = [];
  private typingCallbacks: ((data: {userId: string; isTyping: boolean}) => void)[] = [];
  private onlineCallbacks: ((data: {userId: string; isOnline: boolean}) => void)[] = [];

  async connect(token: string) {
    if (this.socket?.connected) return;
    
    // Importer dynamiquement socket.io-client
    const io = (await import('socket.io-client')).default;
    
    this.socket = io(SOCKET_URL, {
      auth: {token},
      transports: ['websocket'],
    });

    this.socket.on('newMessage', (msg: Message) => {
      this.messageCallbacks.forEach(cb => cb(msg));
    });

    this.socket.on('userTyping', (data) => {
      this.typingCallbacks.forEach(cb => cb(data));
    });

    this.socket.on('userOnline', (data) => {
      this.onlineCallbacks.forEach(cb => cb(data));
    });
  }

  disconnect() {
    this.socket?.disconnect();
    this.socket = null;
  }

  onNewMessage(callback: (msg: Message) => void) {
    this.messageCallbacks.push(callback);
    return () => {
      this.messageCallbacks = this.messageCallbacks.filter(cb => cb !== callback);
    };
  }

  onTyping(callback: (data: {userId: string; isTyping: boolean}) => void) {
    this.typingCallbacks.push(callback);
    return () => {
      this.typingCallbacks = this.typingCallbacks.filter(cb => cb !== callback);
    };
  }

  onOnlineStatus(callback: (data: {userId: string; isOnline: boolean}) => void) {
    this.onlineCallbacks.push(callback);
    return () => {
      this.onlineCallbacks = this.onlineCallbacks.filter(cb => cb !== callback);
    };
  }

  sendMessage(message: any) {
    this.socket?.emit('sendMessage', message);
  }

  sendTyping(receiverId: string, isTyping: boolean) {
    this.socket?.emit('typing', {receiverId, isTyping});
  }

  markAsRead(senderId: string): Promise<void> {
    return axios.post(`${API_URL}/chat/read/${senderId}`);
  }

  getConversations(): Promise<Conversation[]> {
    return axios.get(`${API_URL}/chat/conversations`).then(res => res.data);
  }

  getMessages(userId: string): Promise<Message[]> {
    return axios.get(`${API_URL}/chat/messages/${userId}`).then(res => res.data);
  }

  uploadFile(file: any): Promise<{url: string; fileName: string; fileSize: number}> {
    const formData = new FormData();
    formData.append('file', {
      uri: file.uri,
      type: file.type,
      name: file.fileName,
    });
    return axios.post(`${API_URL}/chat/upload`, formData, {
      headers: {'Content-Type': 'multipart/form-data'},
    }).then(res => res.data);
  }
}

export const chatService = new ChatService();