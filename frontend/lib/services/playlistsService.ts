/**
 * Playlists Service - YouTube playlist linking and syncing
 */
import { httpRequest } from './apiConfig';

/**
 * Link or import a YouTube playlist
 */
export async function linkPlaylist(
  playlistUrl: string,
  linkPlaylist: boolean,
  token: string
): Promise<any> {
  return await httpRequest('/playlists/link', {
    method: 'POST',
    body: JSON.stringify({ playlist_url: playlistUrl, link_playlist: linkPlaylist }),
  }, token);
}

/**
 * Get the user's linked playlist
 */
export async function getLinkedPlaylist(token: string): Promise<{ linked_playlist: any }> {
  return await httpRequest<{ linked_playlist: any }>('/playlists/linked', {
    method: 'GET',
  }, token);
}

/**
 * Unlink the current playlist
 */
export async function unlinkPlaylist(token: string): Promise<{ success: boolean; message: string }> {
  return await httpRequest<{ success: boolean; message: string }>('/playlists/unlink', {
    method: 'DELETE',
  }, token);
}

/**
 * Check for playlist sync updates
 */
export async function checkPlaylistSync(token: string): Promise<{
  has_updates: boolean;
  new_songs: any[];
  count: number;
}> {
  return await httpRequest('/playlists/check-sync', {
    method: 'GET',
  }, token);
}
