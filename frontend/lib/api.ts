const API_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL + '/api';

export interface Song {
  id: string;
  user_id: string;
  metadata: {
    title: string;
    artist?: string;
    youtube_url: string;
    bpm?: number;
    key?: string;
    mood?: string;
    theme?: string;
    lyrics?: string;
    description?: string;
    tags?: string[];  // User-edited tags (priority)
    suggested_tags?: string[];  // AI-suggested tags
  };
  created_at: string;
  updated_at: string;
}

export class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    return response.json();
  }

  async importSong(youtubeUrl: string) {
    return this.request('/songs/import', {
      method: 'POST',
      body: JSON.stringify({ youtube_url: youtubeUrl }),
    });
  }

  async importPlaylist(playlistUrl: string, maxSongs: number = 50) {
    return this.request('/songs/import-playlist', {
      method: 'POST',
      body: JSON.stringify({ playlist_url: playlistUrl, max_songs: maxSongs }),
    });
  }

  async importBatch(urls: string[]) {
    return this.request('/songs/import-batch', {
      method: 'POST',
      body: JSON.stringify(urls),
    });
  }

  // Playlist linking methods
  async linkPlaylist(playlistUrl: string, linkPlaylist: boolean) {
    return this.request('/playlists/link', {
      method: 'POST',
      body: JSON.stringify({ playlist_url: playlistUrl, link_playlist: linkPlaylist }),
    });
  }

  async getLinkedPlaylist() {
    return this.request('/playlists/linked');
  }

  async unlinkPlaylist() {
    return this.request('/playlists/unlink', {
      method: 'DELETE',
    });
  }

  async checkPlaylistSync() {
    return this.request('/playlists/check-sync');
  }

  async getSongs(): Promise<{ songs: Song[] }> {
    return this.request('/songs');
  }

  async getSong(songId: string): Promise<Song> {
    return this.request(`/songs/${songId}`);
  }

  async updateSong(
    songId: string,
    updates: {
      bpm?: number;
      key?: string;
      mood?: string;
      theme?: string;
      tags?: string[];  // Manual tag editing
    }
  ) {
    return this.request(`/songs/${songId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deleteSong(songId: string) {
    return this.request(`/songs/${songId}`, {
      method: 'DELETE',
    });
  }

  async searchByTheme(theme: string, limit: number = 10) {
    return this.request('/songs/search', {
      method: 'POST',
      body: JSON.stringify({ theme, limit }),
    });
  }

  async searchByText(query: string): Promise<{ songs: Song[] }> {
    return this.request(`/songs/search-text?q=${encodeURIComponent(query)}`);
  }

  async getSuggestionsFor(songId: string) {
    return this.request(`/songs/suggest?song_id=${songId}`, {
      method: 'POST',
    });
  }

  // YouTube methods (non-authenticated)
  async searchYouTube(query: string, maxResults: number = 20) {
    return this.request(`/youtube/search?query=${encodeURIComponent(query)}&max_results=${maxResults}`);
  }

  // Setlist methods
  async saveSetlist(data: { name: string; theme: string; blocks: any[] }) {
    return this.request('/setlists', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getSetlists() {
    return this.request('/setlists');
  }

  async getSetlistDetail(setlistId: string) {
    return this.request(`/setlists/${setlistId}`);
  }

  async deleteSetlist(setlistId: string) {
    return this.request(`/setlists/${setlistId}`, {
      method: 'DELETE',
    });
  }

  // AI Suggestions
  async getAISuggestions(data: { theme: string; block_type: string; existing_songs: string[] }) {
    return this.request('/suggestions/ai', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getYouTubeAISuggestions(data: { theme: string; block_type: string; existing_titles: string[] }) {
    return this.request('/suggestions/youtube-ai', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }
}

export const apiClient = new ApiClient();
