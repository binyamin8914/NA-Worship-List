"""
Setlist routes: CRUD operations for setlists and templates
"""
import logging
from typing import Dict, Any, List
from datetime import datetime
from fastapi import APIRouter, HTTPException, Depends

from dependencies import verify_firebase_token
from models import SaveSetlistRequest
from services.firebase_service import db

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/setlists", tags=["Setlists"])


def serialize_timestamp(data):
    """Convert Firestore timestamps to ISO strings"""
    if isinstance(data, dict):
        return {k: serialize_timestamp(v) for k, v in data.items()}
    elif isinstance(data, list):
        return [serialize_timestamp(item) for item in data]
    elif hasattr(data, 'isoformat'):
        return data.isoformat()
    else:
        return data


@router.post("")
async def save_setlist(
    setlist_data: SaveSetlistRequest,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Create or update a setlist"""
    try:
        setlist_dict = setlist_data.model_dump()
        setlist_dict['user_id'] = user['uid']
        
        if setlist_data.id:
            doc_ref = db.collection('setlists').document(setlist_data.id)
            doc = doc_ref.get()
            
            if doc.exists:
                existing_data = doc.to_dict()
                if existing_data.get('user_id') != user['uid']:
                    raise HTTPException(status_code=403, detail="No tienes permiso para editar este setlist")
                
                setlist_dict['updated_at'] = datetime.now()
                doc_ref.update(setlist_dict)
                
                return {
                    "success": True,
                    "id": setlist_data.id,
                    "message": "Setlist actualizado exitosamente"
                }
            else:
                raise HTTPException(status_code=404, detail="Setlist no encontrado")
        else:
            setlist_dict['created_at'] = datetime.now()
            setlist_dict['updated_at'] = datetime.now()
            
            new_doc_ref = db.collection('setlists').document()
            setlist_dict['id'] = new_doc_ref.id
            new_doc_ref.set(setlist_dict)
            
            return {
                "success": True,
                "id": new_doc_ref.id,
                "message": "Setlist guardado exitosamente"
            }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Save setlist failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("")
async def get_setlists(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Get all setlists for the user"""
    try:
        setlists_ref = db.collection('setlists').where('user_id', '==', user['uid']).stream()
        
        setlists = []
        for doc in setlists_ref:
            setlist_data = doc.to_dict()
            setlist_data = serialize_timestamp(setlist_data)
            setlists.append(setlist_data)
        
        return {"setlists": setlists}
    
    except Exception as e:
        logger.error(f"Get setlists failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{setlist_id}")
async def get_setlist_detail(
    setlist_id: str,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Get detailed information for a specific setlist"""
    try:
        doc_ref = db.collection('setlists').document(setlist_id)
        doc = doc_ref.get()
        
        if not doc.exists:
            raise HTTPException(status_code=404, detail="Setlist no encontrado")
        
        setlist_data = doc.to_dict()
        
        if setlist_data.get('user_id') != user['uid']:
            raise HTTPException(status_code=403, detail="No tienes permiso para ver este setlist")
        
        setlist_data = serialize_timestamp(setlist_data)
        
        # Fetch song details for each block
        for block in setlist_data.get('blocks', []):
            song_id = block.get('songId')
            if song_id:
                song_doc = db.collection('songs').document(song_id).get()
                if song_doc.exists:
                    song_data = song_doc.to_dict()
                    block['song'] = {
                        'id': song_id,
                        'title': song_data.get('title'),
                        'artist': song_data.get('artist'),
                        'youtube_url': song_data.get('youtube_url'),
                        'bpm': song_data.get('bpm'),
                        'key': song_data.get('key'),
                        'mood': song_data.get('mood'),
                        'tags': song_data.get('tags', [])
                    }
        
        return {"setlist": setlist_data}
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get setlist detail failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{setlist_id}")
async def delete_setlist(
    setlist_id: str,
    user: Dict[str, Any] = Depends(verify_firebase_token)
):
    """Delete a setlist"""
    try:
        doc_ref = db.collection('setlists').document(setlist_id)
        doc = doc_ref.get()
        
        if not doc.exists:
            raise HTTPException(status_code=404, detail="Setlist no encontrado")
        
        setlist_data = doc.to_dict()
        if setlist_data.get('user_id') != user['uid']:
            raise HTTPException(status_code=403, detail="No tienes permiso para eliminar este setlist")
        
        doc_ref.delete()
        
        return {"success": True, "message": "Setlist eliminado exitosamente"}
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Delete setlist failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/templates")
async def get_templates(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Get all setlist templates for the user"""
    try:
        templates_ref = db.collection('setlist_templates').where('user_id', '==', user['uid']).stream()
        
        templates = []
        for doc in templates_ref:
            template_data = doc.to_dict()
            template_data = serialize_timestamp(template_data)
            templates.append(template_data)
        
        return {"templates": templates}
    
    except Exception as e:
        logger.error(f"Get templates failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
