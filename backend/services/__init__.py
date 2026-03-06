"""Services package - Business logic layer"""
from .firebase_service import firebase_app, db
from .youtube_service import (
    get_youtube_oauth_token,
    refresh_youtube_token,
    get_youtube_service,
    fetch_playlist_with_oauth,
    fetch_youtube_metadata,
    fetch_youtube_captions,
    extract_video_id
)
from .ai_service import analyze_song_with_ai, generate_embedding
from .cache_service import (
    get_shared_analysis,
    save_shared_analysis,
    get_analysis_from_songs_cache,
    get_or_create_analysis
)
from .batch_service import (
    process_single_song,
    process_songs_in_batches,
    get_import_progress,
    import_progress_cache
)

__all__ = [
    'firebase_app',
    'db',
    'get_youtube_oauth_token',
    'refresh_youtube_token',
    'get_youtube_service',
    'fetch_playlist_with_oauth',
    'fetch_youtube_metadata',
    'fetch_youtube_captions',
    'extract_video_id',
    'analyze_song_with_ai',
    'generate_embedding',
    'get_shared_analysis',
    'save_shared_analysis',
    'get_analysis_from_songs_cache',
    'get_or_create_analysis',
    'process_single_song',
    'process_songs_in_batches',
    'get_import_progress',
    'import_progress_cache'
]
