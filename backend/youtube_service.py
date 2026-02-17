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

YOUTUBE_CLIENT_ID = os.getenv('YOUTUBE_CLIENT_ID')
YOUTUBE_CLIENT_SECRET = os.getenv('YOUTUBE_CLIENT_SECRET')
YOUTUBE_REDIRECT_URI = os.getenv('YOUTUBE_REDIRECT_URI')

# Debug log
logger.info(f"YouTube Config: client_id={YOUTUBE_CLIENT_ID[:8] if YOUTUBE_CLIENT_ID else 'None'}..., redirect_uri={YOUTUBE_REDIRECT_URI}")

YOUTUBE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
YOUTUBE_TOKEN_URL = 'https://oauth2.googleapis.com/token'
YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3'


class YouTubeMusicService:
    """Service for YouTube Music API interactions"""
    
    @staticmethod
    def get_authorization_url(state: str) -> str:
        """Generate YouTube OAuth authorization URL"""
        scopes = [
            'https://www.googleapis.com/auth/youtube.readonly',
            'https://www.googleapis.com/auth/youtube.force-ssl'
        ]
        
        params = {
            'client_id': YOUTUBE_CLIENT_ID,
            'response_type': 'code',
            'redirect_uri': YOUTUBE_REDIRECT_URI,
            'scope': ' '.join(scopes),
            'state': state,
            'access_type': 'offline',
            'prompt': 'consent'
        }
        
        return f"{YOUTUBE_AUTH_URL}?{urlencode(params)}"
    
    @staticmethod
    def exchange_code_for_token(code: str) -> Dict:
        """Exchange authorization code for access token"""
        data = {
            'grant_type': 'authorization_code',
            'code': code,
            'redirect_uri': YOUTUBE_REDIRECT_URI,
            'client_id': YOUTUBE_CLIENT_ID,
            'client_secret': YOUTUBE_CLIENT_SECRET
        }
        
        response = requests.post(YOUTUBE_TOKEN_URL, data=data)
        response.raise_for_status()
        return response.json()
    
    @staticmethod
    def refresh_access_token(refresh_token: str) -> Dict:
        """Refresh access token using refresh token"""
        data = {
            'grant_type': 'refresh_token',
            'refresh_token': refresh_token,
            'client_id': YOUTUBE_CLIENT_ID,
            'client_secret': YOUTUBE_CLIENT_SECRET
        }
        
        response = requests.post(YOUTUBE_TOKEN_URL, data=data)
        response.raise_for_status()
        return response.json()
    
    @staticmethod
    def get_user_playlists(access_token: str, max_results: int = 50) -> Dict:
        """Get user's YouTube playlists"""
        headers = {
            'Authorization': f'Bearer {access_token}'
        }
        
        params = {
            'part': 'snippet,contentDetails',
            'mine': 'true',
            'maxResults': max_results
        }
        
        response = requests.get(
            f"{YOUTUBE_API_BASE}/playlists",
            headers=headers,
            params=params
        )
        response.raise_for_status()
        return response.json()
    
    @staticmethod
    def get_playlist_items(access_token: str, playlist_id: str, max_results: int = 50) -> Dict:
        """Get videos from a YouTube playlist"""
        headers = {
            'Authorization': f'Bearer {access_token}'
        }
        
        params = {
            'part': 'snippet,contentDetails',
            'playlistId': playlist_id,
            'maxResults': max_results
        }
        
        response = requests.get(
            f"{YOUTUBE_API_BASE}/playlistItems",
            headers=headers,
            params=params
        )
        response.raise_for_status()
        return response.json()
    
    @staticmethod
    def search_videos(access_token: str, query: str, max_results: int = 20) -> Dict:
        """Search YouTube videos"""
        headers = {
            'Authorization': f'Bearer {access_token}'
        }
        
        params = {
            'part': 'snippet',
            'q': query,
            'type': 'video',
            'maxResults': max_results,
            'videoCategoryId': '10'  # Music category
        }
        
        response = requests.get(
            f"{YOUTUBE_API_BASE}/search",
            headers=headers,
            params=params
        )
        response.raise_for_status()
        return response.json()
