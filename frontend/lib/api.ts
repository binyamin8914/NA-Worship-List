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

  async getSuggestionsFor(songId: string) {
    return this.request(`/songs/suggest?song_id=${songId}`, {
      method: 'POST',
    });
  }

  // Spotify methods
  async getSpotifyAuthUrl() {
    return this.request('/auth/spotify/login');
  }

  async getSpotifyStatus() {
    return this.request('/spotify/status');
  }

  async getSpotifyPlaylists() {
    return this.request('/spotify/playlists');
  }

  async getSpotifyPlaylistTracks(playlistId: string) {
    return this.request(`/spotify/playlist/${playlistId}/tracks`);
  }

  async searchSpotify(query: string, limit: number = 20) {
    return this.request(`/spotify/search?query=${encodeURIComponent(query)}&limit=${limit}`);
  }

  // YouTube Music methods
  async getYouTubeMusicAuthUrl() {
    return this.request('/auth/youtube/login');
  }

  async getYouTubeMusicStatus() {
    return this.request('/youtube/status');
  }

  async getYouTubeMusicPlaylists() {
    return this.request('/youtube/playlists');
  }

  async getYouTubeMusicPlaylistTracks(playlistId: string) {
    return this.request(`/youtube/playlist/${playlistId}/tracks`);
  }

  async searchYouTubeMusicAuth(query: string, maxResults: number = 20) {
    return this.request(`/youtube/search_auth?query=${encodeURIComponent(query)}&max_results=${maxResults}`);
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
