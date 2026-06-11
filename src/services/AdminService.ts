import { AdminDashboardStats, SystemSettings, Transaction, User } from '../types';
import api from './api';

export const AdminService = {
  getDashboardStats: async (): Promise<AdminDashboardStats> => {
    const response = await api.get('/admin/dashboard/stats');
    return response.data;
  },

  getAllUsers: async (): Promise<User[]> => {
    const response = await api.get('/admin/users');
    return response.data;
  },

  getAllTransactions: async (): Promise<Transaction[]> => {
    const response = await api.get('/admin/transactions');
    return response.data;
  },

  updateUserStatus: async (userId: string, isActive: boolean): Promise<User> => {
    const response = await api.patch(`/admin/users/${userId}/status`, {isActive});
    return response.data;
  },

  updateUserRole: async (userId: string, role: string): Promise<User> => {
    const response = await api.patch(`/admin/users/${userId}/role`, {role});
    return response.data;
  },

  deleteUser: async (userId: string): Promise<void> => {
    await api.delete(`/admin/users/${userId}`);
  },

  getSettings: async (): Promise<SystemSettings> => {
    const response = await api.get('/admin/settings');
    return response.data;
  },

  updateSettings: async (settings: SystemSettings): Promise<SystemSettings> => {
    const response = await api.patch('/admin/settings', settings);
    return response.data;
  },

  getSystemLogs: async (): Promise<any[]> => {
    const response = await api.get('/admin/system/logs');
    return response.data;
  },

  getSystemStats: async (): Promise<any> => {
    const response = await api.get('/admin/system/stats');
    return response.data;
  },

  clearCache: async (): Promise<void> => {
    await api.post('/admin/system/clear-cache');
  },
};