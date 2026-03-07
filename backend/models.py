"""
Pydantic models for request/response validation
"""
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime


class SongMetadata(BaseModel):
    title: str
    artist: Optional[str] = None
    youtube_url: str
    bpm: Optional[int] = None
    key: Optional[str] = None
    mood: Optional[str] = None  # "Fast/High-Energy" or "Slow/Intimate"
    theme: Optional[str] = None  # Theological theme
    lyrics: Optional[str] = None
    description: Optional[str] = None
    embedding: Optional[List[float]] = None
    # Tags system: AI-suggested tags with manual override priority
    tags: Optional[List[str]] = None  # User-edited tags (priority over AI)
    suggested_tags: Optional[List[str]] = None  # AI-suggested tags


class Song(BaseModel):
    id: Optional[str] = None
    user_id: str
    metadata: SongMetadata
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class YouTubeImportRequest(BaseModel):
    youtube_url: str


class YouTubePlaylistImportRequest(BaseModel):
    playlist_url: str
    max_songs: Optional[int] = 200  # Limit to avoid too many imports


class PlaylistLinkRequest(BaseModel):
    playlist_url: str
    link_playlist: bool = False  # If True, link for sync; if False, just import songs


class LinkedPlaylist(BaseModel):
    id: Optional[str] = None
    user_id: str
    playlist_id: str  # YouTube playlist ID
    playlist_url: str
    playlist_title: Optional[str] = None
    last_synced: Optional[datetime] = None
    created_at: Optional[datetime] = None


class SongUpdateRequest(BaseModel):
    bpm: Optional[int] = None
    key: Optional[str] = None
    mood: Optional[str] = None
    theme: Optional[str] = None
    tags: Optional[List[str]] = None  # Manual tag editing (user's additional tags)
    suggested_tags: Optional[List[str]] = None  # AI tags (user can remove incorrect ones)


class ThemeSearchRequest(BaseModel):
    theme: str
    limit: int = 10


class YouTubeCodeExchangeRequest(BaseModel):
    code: str


class SetlistBlockConfig(BaseModel):
    block_type: str  # "praise", "worship", "offering", "response", "closing"
    song_count: int
    mood_filter: Optional[str] = None


class SetlistTemplate(BaseModel):
    id: Optional[str] = None
    user_id: str
    name: str
    blocks: List[SetlistBlockConfig]
    created_at: Optional[datetime] = None


class Setlist(BaseModel):
    id: Optional[str] = None
    user_id: str
    template_id: Optional[str] = None
    name: str
    songs: List[str]  # Song IDs
    created_at: Optional[datetime] = None


class SaveSetlistRequest(BaseModel):
    id: Optional[str] = None
    name: str
    theme: str
    blocks: List[Dict[str, Any]]  # [{type: "rapidas", songs: ["song_id1", ...]}]


class AISuggestionRequest(BaseModel):
    theme: str
    block_type: str  # "rapidas", "lentas", "ofrenda", "final"
    existing_songs: List[str] = []  # Song IDs already in the setlist


class YouTubeAISuggestionRequest(BaseModel):
    theme: str
    block_type: str
    existing_titles: List[str] = []  # Titles of songs already selected
