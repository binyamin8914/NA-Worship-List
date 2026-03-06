/**
 * Import Service - YouTube song and playlist imports
 */
import { httpRequest, Song } from './apiConfig';

/**
 * Import a single song from YouTube
 */
export async function importSong(youtubeUrl: string, token: string): Promise<Song> {
  return await httpRequest<Song>('/songs/import', {
    method: 'POST',
    body: JSON.stringify({ youtube_url: youtubeUrl }),
  }, token);
}

/**
 * Import a YouTube playlist
 */
export async function importPlaylist(
  playlistUrl: string,
  maxSongs: number = 50,
  token: string
): Promise<any> {
  return await httpRequest('/songs/import-playlist', {
    method: 'POST',
    body: JSON.stringify({ playlist_url: playlistUrl, max_songs: maxSongs }),
  }, token);
}

/**
 * Import multiple songs in batch
 */
export async function importBatch(urls: string[], token: string): Promise<any> {
  return await httpRequest('/songs/import-batch', {
    method: 'POST',
    body: JSON.stringify({ urls }),
  }, token);
}

/**
 * Get import progress
 */
export async function getImportProgress(token: string): Promise<{
  current: number;
  total: number;
  current_song: string;
  processed_songs: string[];
}> {
  return await httpRequest('/songs/import-progress', {
    method: 'GET',
  }, token);
}
