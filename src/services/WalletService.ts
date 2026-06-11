// src/services/WalletService.ts
import axios from 'axios';
import { API_URL } from '../config';
import { Wallet } from '../types';

export const WalletService = {
  getWallet: async (): Promise<Wallet> => {
    const response = await axios.get(`${API_URL}/wallet`);
    return response.data;
  },

  getBalance: async (): Promise<number> => {
    const response = await axios.get(`${API_URL}/wallet`);
    return response.data.balance;
  },

  generateReceiveQRCode: async (amount?: number): Promise<{qrCode: string; expiresAt: Date; data: any}> => {
    const response = await axios.post(`${API_URL}/wallet/generate-qr`, amount ? {amount} : {});
    return response.data;
  },

  scanQRCode: async (qrData: string): Promise<any> => {
    const response = await axios.post(`${API_URL}/wallet/scan-qr`, {qrData});
    return response.data;
  },

  transferMoney: async (data: {receiverId: string; amount: number; description?: string}): Promise<any> => {
    const response = await axios.post(`${API_URL}/wallet/send-money`, data);
    return response.data;
  },
};