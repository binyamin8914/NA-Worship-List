/**
 * Offline Status Banner
 * Shows when device is offline and pending sync operations
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import NetInfo from '@react-native-community/netinfo';
import { apiClient } from '../lib/api';
import { QuadrangularTheme, getTheme } from '../constants/theme';

export const OfflineStatusBanner: React.FC = () => {
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const colorScheme = useColorScheme();
  const theme = getTheme(colorScheme === 'dark');

  useEffect(() => {
    // Monitor connection status
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsOnline(state.isConnected ?? false);
    });

    // Check pending operations
    checkPendingOperations();

    // Refresh every 30 seconds
    const interval = setInterval(checkPendingOperations, 30000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, []);

  const checkPendingOperations = async () => {
    try {
      const count = await apiClient.getPendingSyncCount();
      setPendingCount(count);
    } catch (error) {
      console.error('Error checking pending operations:', error);
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      await apiClient.forceSyncNow();
      await checkPendingOperations();
    } catch (error) {
      console.error('Error al sincronizar:', error);
    } finally {
      setSyncing(false);
    }
  };

  // Don't show if online and no pending operations
  if (isOnline && pendingCount === 0) {
    return null;
  }

  return (
    <View style={[styles.banner, !isOnline && styles.bannerOffline]}>
      <View style={styles.bannerContent}>
        <Ionicons 
          name={isOnline ? "cloud-upload-outline" : "cloud-offline-outline"} 
          size={18} 
          color="#fff" 
        />
        <Text style={styles.bannerText}>
          {!isOnline 
            ? 'Sin conexión - Trabajando offline' 
            : `${pendingCount} cambio(s) pendiente(s) de sincronizar`
          }
        </Text>
      </View>
      
      {isOnline && pendingCount > 0 && (
        <TouchableOpacity 
          onPress={handleSyncNow} 
          disabled={syncing}
          style={styles.syncButton}
        >
          <Text style={styles.syncButtonText}>
            {syncing ? 'Sincronizando...' : 'Sincronizar'}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    backgroundColor: QuadrangularTheme.purple,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: QuadrangularTheme.background.card,
  },
  bannerOffline: {
    backgroundColor: '#f59e0b', // Orange
  },
  bannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  bannerText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  syncButton: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  syncButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
});
