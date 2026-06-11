// src/services/FriendService.ts
import axios from 'axios';
import { API_URL } from '../config';
import { Friend } from '../types';

export const FriendService = {
  getFriends: async (): Promise<Friend[]> => {
    const response = await axios.get(`${API_URL}/friends`);
    return response.data;
  },

  getFriendRequests: async (): Promise<any[]> => {
    const response = await axios.get(`${API_URL}/friends/requests`);
    return response.data;
  },

  getSuggestions: async (): Promise<any[]> => {
    const response = await axios.get(`${API_URL}/friends/suggestions`);
    return response.data;
  },

  getBlockedUsers: async (): Promise<Friend[]> => {
    const response = await axios.get(`${API_URL}/friends/blocked`);
    return response.data;
  },

  searchUsers: async (query: string): Promise<any[]> => {
    const response = await axios.get(`${API_URL}/friends/search`, {params: {q: query}});
    return response.data;
  },

  sendFriendRequest: async (friendId: string): Promise<any> => {
    const response = await axios.post(`${API_URL}/friends/request/${friendId}`);
    return response.data;
  },

  acceptFriendRequest: async (requestId: string): Promise<any> => {
    const response = await axios.post(`${API_URL}/friends/accept/${requestId}`);
    return response.data;
  },

  declineFriendRequest: async (requestId: string): Promise<any> => {
    const response = await axios.post(`${API_URL}/friends/decline/${requestId}`);
    return response.data;
  },

  removeFriend: async (friendId: string): Promise<any> => {
    const response = await axios.delete(`${API_URL}/friends/${friendId}`);
    return response.data;
  },

  blockUser: async (userId: string): Promise<any> => {
    const response = await axios.post(`${API_URL}/friends/block/${userId}`);
    return response.data;
  },

  unblockUser: async (userId: string): Promise<any> => {
    const response = await axios.post(`${API_URL}/friends/unblock/${userId}`);
    return response.data;
  },
};