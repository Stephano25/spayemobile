// src/services/TransactionService.ts
import axios from 'axios';
import { API_URL } from '../config';
import { DashboardStats, Transaction } from '../types';

export const TransactionService = {
  getAllTransactions: async (): Promise<Transaction[]> => {
    const response = await axios.get(`${API_URL}/transactions/all`);
    return response.data;
  },

  getUserTransactions: async (): Promise<Transaction[]> => {
    const response = await axios.get(`${API_URL}/transactions/user`);
    return response.data;
  },

  getUserDashboardStats: async (): Promise<DashboardStats> => {
    const response = await axios.get(`${API_URL}/transactions/user/stats`);
    return response.data;
  },

  sendMoney: async (data: {receiverId: string; amount: number; description?: string}): Promise<Transaction> => {
    const response = await axios.post(`${API_URL}/transactions/send`, data);
    return response.data;
  },

  mobileMoneyTransfer: async (data: {operator: string; phoneNumber: string; amount: number}): Promise<Transaction> => {
    const response = await axios.post(`${API_URL}/transactions/mobile-money`, data);
    return response.data;
  },

  scanAndPay: async (data: {receiverQrCode: string; amount: number; description?: string}): Promise<Transaction> => {
    const response = await axios.post(`${API_URL}/transactions/scan-pay`, data);
    return response.data;
  },
};