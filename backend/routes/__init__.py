"""Routes package - API endpoints"""
from . import (
    auth_routes,
    songs_routes,
    playlists_routes,
    setlists_routes,
    youtube_routes,
    suggestions_routes
)

__all__ = [
    'auth_routes',
    'songs_routes',
    'playlists_routes',
    'setlists_routes',
    'youtube_routes',
    'suggestions_routes'
]
