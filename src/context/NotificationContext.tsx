// src/context/NotificationContext.tsx
import React, { createContext, useContext, useEffect, useRef } from 'react';
import { Alert, Platform, Vibration } from 'react-native';
import Sound from 'react-native-sound';

interface NotificationContextType {
  showSuccess: (message: string) => void;
  showError: (message: string) => void;
  showInfo: (message: string) => void;
  showWarning: (message: string) => void;
  playNotificationSound: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useNotification must be used within NotificationProvider');
  return context;
};

export const NotificationProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const soundRef = useRef<Sound | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'ios') {
      Sound.setCategory('Playback');
    }
    soundRef.current = new Sound('notification.mp3', Sound.MAIN_BUNDLE, (error) => {
      if (error) console.log('Failed to load sound', error);
    });
    return () => {
      soundRef.current?.release();
    };
  }, []);

  const playNotificationSound = () => {
    soundRef.current?.play((success) => {
      if (!success) console.log('Sound playback failed');
    });
    Vibration.vibrate(100);
  };

  const showAlert = (title: string, message: string) => {
    Alert.alert(title, message);
    playNotificationSound();
  };

  const showSuccess = (message: string) => showAlert('Succès', message);
  const showError = (message: string) => showAlert('Erreur', message);
  const showInfo = (message: string) => showAlert('Information', message);
  const showWarning = (message: string) => showAlert('Attention', message);

  return (
    <NotificationContext.Provider
      value={{showSuccess, showError, showInfo, showWarning, playNotificationSound}}>
      {children}
    </NotificationContext.Provider>
  );
};