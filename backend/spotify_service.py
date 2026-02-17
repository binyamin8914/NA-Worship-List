import os
import base64
import requests
from typing import Dict, List, Optional
from urllib.parse import urlencode
import logging
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

logger = logging.getLogger(__name__)

SPOTIFY_CLIENT_ID = os.getenv('SPOTIFY_CLIENT_ID')
SPOTIFY_CLIENT_SECRET = os.getenv('SPOTIFY_CLIENT_SECRET')
SPOTIFY_REDIRECT_URI = os.getenv('SPOTIFY_REDIRECT_URI')

# Debug log
logger.info(f"Spotify Config: client_id={SPOTIFY_CLIENT_ID[:8] if SPOTIFY_CLIENT_ID else 'None'}..., redirect_uri={SPOTIFY_REDIRECT_URI}")

SPOTIFY_AUTH_URL = 'https://accounts.spotify.com/authorize'
SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token'
SPOTIFY_API_BASE = 'https://api.spotify.com/v1'


class SpotifyService:
    """Service for Spotify API interactions"""
    
    @staticmethod
    def get_authorization_url(state: str) -> str:
        """Generate Spotify OAuth authorization URL"""
        scopes = [
            'user-read-private',
            'user-read-email',
            'playlist-read-private',
            'playlist-read-collaborative',
            'user-library-read',
            'user-top-read'
        ]
        
        params = {
            'client_id': SPOTIFY_CLIENT_ID,
            'response_type': 'code',
            'redirect_uri': SPOTIFY_REDIRECT_URI,
            'scope': ' '.join(scopes),
            'state': state,
            'show_dialog': 'false'
        }
        
        return f"{SPOTIFY_AUTH_URL}?{urlencode(params)}"
    
    @staticmethod
    def exchange_code_for_token(code: str) -> Dict:
        """Exchange authorization code for access token"""
        auth_header = base64.b64encode(
            f"{SPOTIFY_CLIENT_ID}:{SPOTIFY_CLIENT_SECRET}".encode()
        ).decode()
        
        headers = {
            'Authorization': f'Basic {auth_header}',
            'Content-Type': 'application/x-www-form-urlencoded'
        }
        
        data = {
            'grant_type': 'authorization_code',
            'code': code,
            'redirect_uri': SPOTIFY_REDIRECT_URI
        }
        
        response = requests.post(SPOTIFY_TOKEN_URL, headers=headers, data=data)
        response.raise_for_status()
        
        return response.json()
    
    @staticmethod
    def refresh_access_token(refresh_token: str) -> Dict:
        """Refresh an expired access token"""
        auth_header = base64.b64encode(
            f"{SPOTIFY_CLIENT_ID}:{SPOTIFY_CLIENT_SECRET}".encode()
        ).decode()
        
        headers = {
            'Authorization': f'Basic {auth_header}',
            'Content-Type': 'application/x-www-form-urlencoded'
        }
        
        data = {
            'grant_type': 'refresh_token',
            'refresh_token': refresh_token
        }
        
        response = requests.post(SPOTIFY_TOKEN_URL, headers=headers, data=data)
        response.raise_for_status()
        
        return response.json()
    
    @staticmethod
    def get_user_playlists(access_token: str, limit: int = 50) -> List[Dict]:
        """Get user's Spotify playlists"""
        headers = {'Authorization': f'Bearer {access_token}'}
        
        response = requests.get(
            f"{SPOTIFY_API_BASE}/me/playlists",
            headers=headers,
            params={'limit': limit}
        )
        response.raise_for_status()
        
        return response.json().get('items', [])
    
    @staticmethod
    def get_playlist_tracks(access_token: str, playlist_id: str) -> List[Dict]:
        """Get tracks from a playlist"""
        headers = {'Authorization': f'Bearer {access_token}'}
        
        response = requests.get(
            f"{SPOTIFY_API_BASE}/playlists/{playlist_id}/tracks",
            headers=headers
        )
        response.raise_for_status()
        
        tracks = response.json().get('items', [])
        return [item['track'] for item in tracks if item['track']]
    
    @staticmethod
    def get_track_audio_features(access_token: str, track_id: str) -> Optional[Dict]:
        """Get audio features for a track (BPM, key, energy, etc.)"""
        headers = {'Authorization': f'Bearer {access_token}'}
        
        response = requests.get(
            f"{SPOTIFY_API_BASE}/audio-features/{track_id}",
            headers=headers
        )
        
        if response.status_code == 200:
            return response.json()
        return None
    
    @staticmethod
    def get_recommendations(
        access_token: str,
        seed_tracks: List[str] = None,
        seed_artists: List[str] = None,
        target_tempo: Optional[int] = None,
        target_energy: Optional[float] = None,
        limit: int = 20
    ) -> List[Dict]:
        """Get track recommendations based on seeds"""
        headers = {'Authorization': f'Bearer {access_token}'}
        
        params = {'limit': limit}
        
        if seed_tracks:
            params['seed_tracks'] = ','.join(seed_tracks[:5])  # Max 5
        if seed_artists:
            params['seed_artists'] = ','.join(seed_artists[:5])
        if target_tempo:
            params['target_tempo'] = target_tempo
            params['min_tempo'] = max(40, target_tempo - 20)
            params['max_tempo'] = min(200, target_tempo + 20)
        if target_energy is not None:
            params['target_energy'] = target_energy
        
        response = requests.get(
            f"{SPOTIFY_API_BASE}/recommendations",
            headers=headers,
            params=params
        )
        response.raise_for_status()
        
        return response.json().get('tracks', [])
    
    @staticmethod
    def search_tracks(access_token: str, query: str, limit: int = 20) -> List[Dict]:
        """Search for tracks on Spotify"""
        headers = {'Authorization': f'Bearer {access_token}'}
        
        params = {
            'q': query,
            'type': 'track',
            'limit': limit
        }
        
        response = requests.get(
            f"{SPOTIFY_API_BASE}/search",
            headers=headers,
            params=params
        )
        response.raise_for_status()
        
        return response.json().get('tracks', {}).get('items', [])
