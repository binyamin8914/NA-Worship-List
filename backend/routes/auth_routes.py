"""
YouTube OAuth authentication routes
"""
import logging
from typing import Dict, Any
from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import RedirectResponse
from google_auth_oauthlib.flow import Flow

from dependencies import verify_firebase_token
from models import YouTubeCodeExchangeRequest
from config import YOUTUBE_CLIENT_CONFIG, YOUTUBE_SCOPES
from services.youtube_service import (
    get_youtube_oauth_token,
    save_youtube_oauth_token,
    refresh_youtube_token
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/auth/youtube", tags=["YouTube OAuth"])


@router.get("/authorize")
async def youtube_authorize(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Initiate YouTube OAuth flow"""
    try:
        flow = Flow.from_client_config(
            YOUTUBE_CLIENT_CONFIG,
            scopes=YOUTUBE_SCOPES,
            redirect_uri=YOUTUBE_CLIENT_CONFIG['web']['redirect_uris'][0]
        )
        
        # Generate authorization URL with state parameter (user ID)
        authorization_url, state = flow.authorization_url(
            access_type='offline',
            include_granted_scopes='true',
            state=user['uid']  # Store user ID in state for callback
        )
        
        return {
            "authorization_url": authorization_url,
            "message": "Redirige al usuario a esta URL para autorizar"
        }
    except Exception as e:
        logger.error(f"OAuth authorization failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/callback")
async def youtube_callback(code: str, state: str):
    """Handle YouTube OAuth callback"""
    try:
        flow = Flow.from_client_config(
            YOUTUBE_CLIENT_CONFIG,
            scopes=YOUTUBE_SCOPES,
            redirect_uri=YOUTUBE_CLIENT_CONFIG['web']['redirect_uris'][0]
        )
        
        # Exchange authorization code for credentials
        flow.fetch_token(code=code)
        credentials = flow.credentials
        
        # Save tokens to Firestore (state contains user_id)
        user_id = state
        await save_youtube_oauth_token(user_id, {
            'token': credentials.token,
            'refresh_token': credentials.refresh_token,
            'token_expiry': credentials.expiry.isoformat() if credentials.expiry else None,
            'scopes': credentials.scopes
        })
        
        # Redirect to frontend success page
        return RedirectResponse(
            url=f"exp://localhost:8081?youtube_auth=success",
            status_code=302
        )
    except Exception as e:
        logger.error(f"OAuth callback failed: {e}")
        return RedirectResponse(
            url=f"exp://localhost:8081?youtube_auth=error&message={str(e)}",
            status_code=302
        )


@router.get("/status")
async def youtube_auth_status(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Check if user has valid YouTube OAuth token"""
    try:
        token_data = await get_youtube_oauth_token(user['uid'])
        if not token_data:
            return {
                "authenticated": False,
                "message": "No has autorizado el acceso a YouTube"
            }
        
        # Try to refresh/verify token
        creds = await refresh_youtube_token(user['uid'])
        if not creds:
            return {
                "authenticated": False,
                "message": "Token expirado o inválido. Autoriza de nuevo."
            }
        
        return {
            "authenticated": True,
            "message": "Autenticado con YouTube",
            "expires_at": token_data.get('token_expiry')
        }
    except Exception as e:
        logger.error(f"Failed to check YouTube auth status: {e}")
        return {
            "authenticated": False,
            "message": "Error al verificar autenticación"
        }


@router.delete("/revoke")
async def youtube_revoke(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Revoke YouTube OAuth token"""
    try:
        from services.firebase_service import db
        token_ref = db.collection('youtube_tokens').document(user['uid'])
        token_ref.delete()
        return {
            "success": True,
            "message": "Autorización de YouTube revocada exitosamente"
        }
    except Exception as e:
        logger.error(f"Failed to revoke YouTube auth: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/exchange")
async def youtube_exchange_code(
    request: YouTubeCodeExchangeRequest,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Exchange authorization code for tokens (called by mobile app after deep link)"""
    try:
        flow = Flow.from_client_config(
            YOUTUBE_CLIENT_CONFIG,
            scopes=YOUTUBE_SCOPES,
            redirect_uri=YOUTUBE_CLIENT_CONFIG['web']['redirect_uris'][0]
        )
        
        # Exchange authorization code for credentials
        flow.fetch_token(code=request.code)
        credentials = flow.credentials
        
        # Save tokens to Firestore
        await save_youtube_oauth_token(user['uid'], {
            'token': credentials.token,
            'refresh_token': credentials.refresh_token,
            'token_expiry': credentials.expiry.isoformat() if credentials.expiry else None,
            'scopes': credentials.scopes
        })
        
        return {
            "success": True,
            "message": "YouTube autorizado exitosamente"
        }
    except Exception as e:
        logger.error(f"Token exchange failed: {e}")
        raise HTTPException(status_code=500, detail=f"Error al intercambiar código: {str(e)}")
