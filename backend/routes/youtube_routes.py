"""
YouTube search route
"""
import logging
from typing import Dict, Any
from fastapi import APIRouter, HTTPException, Depends
import yt_dlp

from dependencies import verify_firebase_token

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/youtube", tags=["YouTube"])


@router.get("/search")
async def youtube_search(
    query: str,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Search YouTube for worship songs"""
    try:
        ydl_opts = {
            'quiet': True,
            'no_warnings': True,
            'default_search': 'ytsearch5',
            'extract_flat': True
        }
        
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            result = ydl.extract_info(f"ytsearch5:{query}", download=False)
            
            if result and 'entries' in result:
                videos = []
                for entry in result['entries']:
                    if entry:
                        videos.append({
                            'id': entry.get('id'),
                            'title': entry.get('title'),
                            'url': entry.get('url', f"https://www.youtube.com/watch?v={entry.get('id')}"),
                            'duration': entry.get('duration'),
                            'channel': entry.get('channel')
                        })
                
                return {"results": videos}
            else:
                return {"results": []}
    
    except Exception as e:
        logger.error(f"YouTube search failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
