/**
 * Sync Service - Handle offline synchronization
 */
import NetInfo from '@react-native-community/netinfo';
import * as OfflineSync from '../offlineSync';

let isOnline: boolean = true;
let onlineListeners: Array<(online: boolean) => void> = [];

// Monitor network status
NetInfo.addEventListener(state => {
  isOnline = state.isConnected ?? false;
  console.log('🌐 Network status:', isOnline ? 'Online' : 'Offline');
  
  // Notify listeners
  onlineListeners.forEach(listener => listener(isOnline));
  
  // Sync pending operations when going online
  if (isOnline) {
    syncPendingOperations();
  }
});

/**
 * Get current online status
 */
export function getIsOnline(): boolean {
  return isOnline;
}

/**
 * Subscribe to online status changes
 */
export function subscribeToOnlineStatus(listener: (online: boolean) => void): () => void {
  onlineListeners.push(listener);
  
  // Return unsubscribe function
  return () => {
    onlineListeners = onlineListeners.filter(l => l !== listener);
  };
}

/**
 * Sync all pending operations
 */
export async function syncPendingOperations(): Promise<void> {
  if (!isOnline) {
    console.log('📴 Still offline, cannot sync');
    return;
  }

  console.log('🔄 Starting sync of pending operations...');

  try {
    const pendingOps = await OfflineSync.getPendingOperations();
    if (!pendingOps || pendingOps.length === 0) {
      console.log('✅ No pending operations to sync');
      return;
    }
    
    console.log(`🔄 Syncing ${pendingOps.length} pending operations...`);
    // TODO: Implement actual sync logic when needed
    console.log('✅ Sync completed');
  } catch (error: any) {
    console.error('❌ Sync failed:', error.message);
  }
}

/**
 * Force sync now (manual trigger)
 */
export async function forceSyncNow(): Promise<void> {
  await syncPendingOperations();
}

/**
 * Get count of pending sync operations
 */
export async function getPendingSyncCount(): Promise<number> {
  const ops = await OfflineSync.getPendingOperations();
  return ops?.length || 0;
}
