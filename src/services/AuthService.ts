import AsyncStorage from '@react-native-async-storage/async-storage';
import { LoginResponse, User } from '../types';
import api from './api';

export const AuthService = {
  /**
   * Connexion utilisateur
   */
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const response = await api.post('/auth/login', {email, password});
    return response.data;
  },

  /**
   * Inscription utilisateur
   */
  register: async (data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    phoneNumber?: string;
  }): Promise<LoginResponse> => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  /**
   * Récupérer le profil utilisateur
   */
  getProfile: async (): Promise<User> => {
    const response = await api.get('/auth/profile');
    return response.data;
  },

  /**
   * Changer le mot de passe
   */
  changePassword: async (currentPassword: string, newPassword: string): Promise<void> => {
    await api.post('/auth/change-password', {currentPassword, newPassword});
  },

  /**
   * Déconnexion - Nettoie le stockage local
   */
  logout: async (): Promise<void> => {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
    delete api.defaults.headers.Authorization;
  },

  /**
   * Sauvegarder le token et l'utilisateur localement
   */
  saveSession: async (token: string, user: User): Promise<void> => {
    await AsyncStorage.setItem('token', token);
    await AsyncStorage.setItem('user', JSON.stringify(user));
    api.defaults.headers.Authorization = `Bearer ${token}`;
  },

  /**
   * Récupérer le token stocké
   */
  getToken: async (): Promise<string | null> => {
    return await AsyncStorage.getItem('token');
  },

  /**
   * Récupérer l'utilisateur stocké
   */
  getUser: async (): Promise<User | null> => {
    const userStr = await AsyncStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  /**
   * Vérifier si l'utilisateur est authentifié
   */
  isAuthenticated: async (): Promise<boolean> => {
    const token = await AuthService.getToken();
    return token !== null;
  },

  /**
   * Vérifier si l'utilisateur est admin
   */
  isAdmin: async (): Promise<boolean> => {
    const user = await AuthService.getUser();
    return user?.role === 'admin' || user?.role === 'super_admin';
  },

  /**
   * Mettre à jour le profil utilisateur
   */
  updateProfile: async (data: Partial<User>): Promise<User> => {
    const response = await api.put('/users/profile', data);
    const updatedUser = response.data;
    await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
    return updatedUser;
  },

  /**
   * Uploader une photo de profil
   */
  uploadProfilePicture: async (formData: FormData): Promise<{profilePictureUrl: string}> => {
    const response = await api.post('/users/upload-profile-picture', formData, {
      headers: {'Content-Type': 'multipart/form-data'},
    });
    return response.data;
  },

  /**
   * Supprimer la photo de profil
   */
  deleteProfilePicture: async (): Promise<void> => {
    await api.delete('/users/profile-picture');
    const user = await AuthService.getUser();
    if (user) {
      user.profilePicture = undefined;
      await AsyncStorage.setItem('user', JSON.stringify(user));
    }
  },

  /**
   * Rafraîchir les informations utilisateur
   */
  refreshUser: async (): Promise<User> => {
    const user = await AuthService.getProfile();
    await AsyncStorage.setItem('user', JSON.stringify(user));
    return user;
  },
};