/**
 * API Client - Backward compatible wrapper using new services
 * This maintains the same interface as the old ApiClient while using the new modular services
 */
import NetInfo from '@react-native-community/netinfo';
import * as songsService from './services/songsService';
import * as importService from './services/importService';
import * as playlistsService from './services/playlistsService';
import * as youtubeService from './services/youtubeService';
import * as setlistsService from './services/setlistsService';
import * as suggestionsService from './services/suggestionsService';
import * as syncService from './services/syncService';

export type { Song } from './services/apiConfig';
export type { Setlist } from './services/setlistsService';

export class ApiClient {
  private token: string | null = null;
  private isOnline: boolean = true;
  private unsubscribe: (() => void) | null = null;

  constructor() {
    // Subscribe to network status
    const unsubscribe1 = syncService.subscribeToOnlineStatus((online) => {
      this.isOnline = online;
    });
    
    // Also monitor with NetInfo directly
    const unsubscribe2 = NetInfo.addEventListener(state => {
      this.isOnline = state.isConnected ?? false;
    });

    this.unsubscribe = () => {
      unsubscribe1();
      unsubscribe2();
    };
  }

  setToken(token: string | null) {
    this.token = token;
  }

  getIsOnline(): boolean {
    return this.isOnline;
  }

  // ============ Songs Service Methods ============
  
  async getSongs() {
    if (!this.token) throw new Error('No authentication token');
    return await songsService.getSongs(this.token);
  }

  async getSong(songId: string) {
    if (!this.token) throw new Error('No authentication token');
    return await songsService.getSong(songId, this.token);
  }

  async updateSong(songId: string, updates: any) {
    return await songsService.updateSong(songId, updates, this.token, this.isOnline);
  }

  async deleteSong(songId: string) {
    if (!this.token) throw new Error('No authentication token');
    return await songsService.deleteSong(songId, this.token);
  }

  async searchByTheme(theme: string, limit: number = 10) {
    if (!this.token) throw new Error('No authentication token');
    return await songsService.searchByTheme(theme, limit, this.token);
  }

  async searchByText(query: string) {
    if (!this.token) throw new Error('No authentication token');
    return await songsService.searchByText(query, this.token);
  }

  async getSuggestionsFor(songId: string) {
    if (!this.token) throw new Error('No authentication token');
    return await songsService.getSuggestionsFor(songId, this.token);
  }

  // ============ Import Service Methods ============

  async importSong(youtubeUrl: string) {
    if (!this.token) throw new Error('No authentication token');
    return await importService.importSong(youtubeUrl, this.token);
  }

  async importPlaylist(playlistUrl: string, maxSongs: number = 50) {
    if (!this.token) throw new Error('No authentication token');
    return await importService.importPlaylist(playlistUrl, maxSongs, this.token);
  }

  async importBatch(urls: string[]) {
    if (!this.token) throw new Error('No authentication token');
    return await importService.importBatch(urls, this.token);
  }

  async getImportProgress() {
    if (!this.token) throw new Error('No authentication token');
    return await importService.getImportProgress(this.token);
  }

  // ============ Playlists Service Methods ============

  async linkPlaylist(playlistUrl: string, linkPlaylist: boolean) {
    if (!this.token) throw new Error('No authentication token');
    return await playlistsService.linkPlaylist(playlistUrl, linkPlaylist, this.token);
  }

  async getLinkedPlaylist() {
    if (!this.token) throw new Error('No authentication token');
    return await playlistsService.getLinkedPlaylist(this.token);
  }

  async unlinkPlaylist() {
    if (!this.token) throw new Error('No authentication token');
    return await playlistsService.unlinkPlaylist(this.token);
  }

  async checkPlaylistSync() {
    if (!this.token) throw new Error('No authentication token');
    return await playlistsService.checkPlaylistSync(this.token);
  }

  // ============ YouTube Service Methods ============

  async getYouTubeAuthUrl() {
    if (!this.token) throw new Error('No authentication token');
    return await youtubeService.getYouTubeAuthUrl(this.token);
  }

  async exchangeYouTubeCode(code: string) {
    if (!this.token) throw new Error('No authentication token');
    return await youtubeService.exchangeYouTubeCode(code, this.token);
  }

  async getYouTubeAuthStatus() {
    if (!this.token) throw new Error('No authentication token');
    return await youtubeService.getYouTubeAuthStatus(this.token);
  }

  async revokeYouTubeAuth() {
    if (!this.token) throw new Error('No authentication token');
    return await youtubeService.revokeYouTubeAuth(this.token);
  }

  async searchYouTube(query: string, maxResults: number = 20) {
    if (!this.token) throw new Error('No authentication token');
    return await youtubeService.searchYouTube(query, maxResults, this.token);
  }

  // ============ Setlists Service Methods ============

  async saveSetlist(data: { id?: string; name: string; theme: string; blocks: any[] }) {
    return await setlistsService.saveSetlist(data, this.token, this.isOnline);
  }

  async getSetlists() {
    if (!this.token) throw new Error('No authentication token');
    return await setlistsService.getSetlists(this.token);
  }

  async getSetlistDetail(setlistId: string) {
    if (!this.token) throw new Error('No authentication token');
    return await setlistsService.getSetlistDetail(setlistId, this.token);
  }

  async deleteSetlist(setlistId: string) {
    if (!this.token) throw new Error('No authentication token');
    return await setlistsService.deleteSetlist(setlistId, this.token);
  }

  // ============ Suggestions Service Methods ============

  async getAISuggestions(data: { theme: string; block_type: string; existing_songs: string[] }) {
    if (!this.token) throw new Error('No authentication token');
    return await suggestionsService.getAISuggestions(data, this.token);
  }

  async getYouTubeAISuggestions(data: { theme: string; block_type: string; existing_titles: string[] }) {
    if (!this.token) throw new Error('No authentication token');
    return await suggestionsService.getYouTubeAISuggestions(data, this.token);
  }

  // ============ Sync Service Methods ============

  async syncPendingOperations() {
    await syncService.syncPendingOperations();
  }

  async forceSyncNow() {
    await syncService.forceSyncNow();
  }

  async getPendingSyncCount() {
    return await syncService.getPendingSyncCount();
  }

  // Cleanup
  destroy() {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
  }
}

// Export singleton instance
export const apiClient = new ApiClient();
