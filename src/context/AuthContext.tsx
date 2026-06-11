import { router } from 'expo-router';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthService } from '../services/AuthService';
import { User } from '../types';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
  uploadProfilePicture: (formData: FormData) => Promise<string>;
  updateUser: (user: User) => void;
  refreshUser: () => Promise<void>;
}

interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phoneNumber?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export const AuthProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStoredUser();
  }, []);

  const loadStoredUser = async () => {
    try {
      const storedUser = await AuthService.getUser();
      const token = await AuthService.getToken();
      if (storedUser && token) {
        setUser(storedUser);
      }
    } catch (error) {
      console.error('Error loading user:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const response = await AuthService.login(email, password);
    const {access_token, user: userData} = response;
    await AuthService.saveSession(access_token, userData);
    setUser(userData);
  };

  const register = async (data: RegisterData) => {
    const response = await AuthService.register(data);
    const {access_token, user: userData} = response;
    await AuthService.saveSession(access_token, userData);
    setUser(userData);
  };

  const logout = async () => {
    await AuthService.logout();
    setUser(null);
    router.replace('/login');
  };

  const updateProfile = async (data: Partial<User>) => {
    const updatedUser = await AuthService.updateProfile(data);
    setUser(updatedUser);
  };

  const uploadProfilePicture = async (formData: FormData): Promise<string> => {
    const response = await AuthService.uploadProfilePicture(formData);
    const updatedUser = await AuthService.refreshUser();
    setUser(updatedUser);
    return response.profilePictureUrl;
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
    AsyncStorage.setItem('user', JSON.stringify(updatedUser));
  };

  const refreshUser = async () => {
    const refreshedUser = await AuthService.refreshUser();
    setUser(refreshedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        updateProfile,
        uploadProfilePicture,
        updateUser,
        refreshUser,
      }}>
      {children}
    </AuthContext.Provider>
  );
};