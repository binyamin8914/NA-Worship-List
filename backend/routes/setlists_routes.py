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
from google.cloud.firestore_v1 import FieldFilter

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
        logger.info(f"Saving setlist for user {user['uid']}: {setlist_data.name}")
        
        setlist_dict = setlist_data.model_dump()
        setlist_dict['user_id'] = user['uid']
        
        # Validate blocks structure
        if not setlist_dict.get('blocks'):
            raise HTTPException(status_code=400, detail="El setlist debe tener al menos un bloque")
        
        # Ensure all required fields are present
        for block in setlist_dict['blocks']:
            if 'type' not in block:
                raise HTTPException(status_code=400, detail="Cada bloque debe tener un tipo")
            if 'songs' not in block:
                block['songs'] = []
        
        if setlist_data.id:
            # UPDATE existing setlist
            doc_ref = db.collection('setlists').document(setlist_data.id)
            doc = doc_ref.get()
            
            if doc.exists:
                existing_data = doc.to_dict()
                if existing_data.get('user_id') != user['uid']:
                    raise HTTPException(status_code=403, detail="No tienes permiso para editar este setlist")
                
                setlist_dict['updated_at'] = datetime.now()
                doc_ref.update(setlist_dict)
                
                logger.info(f"Setlist updated: {setlist_data.id}")
                return {
                    "success": True,
                    "id": setlist_data.id,
                    "message": "Setlist actualizado exitosamente"
                }
            else:
                raise HTTPException(status_code=404, detail="Setlist no encontrado")
        else:
            # CREATE new setlist
            setlist_dict['created_at'] = datetime.now()
            setlist_dict['updated_at'] = datetime.now()
            
            new_doc_ref = db.collection('setlists').document()
            setlist_dict['id'] = new_doc_ref.id
            new_doc_ref.set(setlist_dict)
            
            logger.info(f"Setlist created: {new_doc_ref.id}")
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
        logger.info(f"Fetching setlists for user {user['uid']}")
        
        setlists_ref = db.collection('setlists').where(filter=FieldFilter('user_id', '==', user['uid'])).stream()
        
        setlists = []
        for doc in setlists_ref:
            setlist_data = doc.to_dict()
            setlist_data = serialize_timestamp(setlist_data)
            
            # Normalize blocks format for list view
            # Frontend lista espera blocks con songs como array de IDs
            normalized_blocks = []
            for block in setlist_data.get('blocks', []):
                normalized_block = {
                    'type': block.get('type'),
                    'title': block.get('title'),
                    'color': block.get('color'),
                    'songs': []
                }
                
                # Extract song IDs (handle both old and new formats)
                for song in block.get('songs', []):
                    if isinstance(song, dict):
                        # New format: {"id": "xxx", "customKey": null}
                        normalized_block['songs'].append(song.get('id'))
                    else:
                        # Old format: "xxx" (direct ID)
                        normalized_block['songs'].append(song)
                
                normalized_blocks.append(normalized_block)
            
            setlist_data['blocks'] = normalized_blocks
            setlists.append(setlist_data)
        
        logger.info(f"Retrieved {len(setlists)} setlists")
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
        logger.info(f"Fetching setlist detail: {setlist_id} for user {user['uid']}")
        
        doc_ref = db.collection('setlists').document(setlist_id)
        doc = doc_ref.get()
        
        if not doc.exists:
            raise HTTPException(status_code=404, detail="Setlist no encontrado")
        
        setlist_data = doc.to_dict()
        
        if setlist_data.get('user_id') != user['uid']:
            raise HTTPException(status_code=403, detail="No tienes permiso para ver este setlist")
        
        setlist_data = serialize_timestamp(setlist_data)
        
        # Build blocks_with_songs from blocks
        blocks_with_songs = []
        for block in setlist_data.get('blocks', []):
            block_with_songs = {
                'type': block.get('type'),
                'title': block.get('title'),  # Incluir título personalizado
                'color': block.get('color'),  # Incluir color asignado
                'blockKey': block.get('blockKey'),
                'useIndividualReasons': block.get('useIndividualReasons', False),  # Incluir modo de motivos individuales
                'songs': []
            }
            
            # Fetch full song data for each song ID in the block
            for song_ref in block.get('songs', []):
                # Handle both formats: {"id": "xxx", "customKey": null} or "xxx"
                song_id = song_ref.get('id') if isinstance(song_ref, dict) else song_ref
                custom_key = song_ref.get('customKey') if isinstance(song_ref, dict) else None
                individual_reason = song_ref.get('individualReason') if isinstance(song_ref, dict) else None
                
                logger.info(f"Fetching song: {song_id}")
                
                if song_id:
                    song_doc = db.collection('songs').document(song_id).get()
                    if song_doc.exists:
                        song_data = song_doc.to_dict()
                        # Songs have metadata nested, not at root level
                        metadata = song_data.get('metadata', {})
                        
                        logger.info(f"Song found: {metadata.get('title', 'NO_TITLE')}")
                        
                        block_with_songs['songs'].append({
                            'id': song_id,
                            'metadata': {
                                'title': metadata.get('title', 'Sin título'),
                                'artist': metadata.get('artist', 'Artista desconocido'),
                                'youtube_url': metadata.get('youtube_url', ''),
                                'bpm': metadata.get('bpm'),
                                'key': metadata.get('key'),
                                'mood': metadata.get('mood'),
                                'theme': metadata.get('theme'),
                            },
                            'customKey': custom_key,
                            'individualReason': individual_reason  # Incluir motivo individual
                        })
                    else:
                        # Song was deleted, log warning but don't fail
                        logger.warning(f"Song {song_id} not found in setlist {setlist_id}")
                else:
                    logger.warning(f"Empty song_id in block {block.get('type')}")
            
            blocks_with_songs.append(block_with_songs)
        
        # Replace blocks with blocks_with_songs
        setlist_data['blocks_with_songs'] = blocks_with_songs
        
        logger.info(f"Setlist detail fetched successfully: {setlist_id}")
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
        logger.info(f"Deleting setlist: {setlist_id} for user {user['uid']}")
        
        doc_ref = db.collection('setlists').document(setlist_id)
        doc = doc_ref.get()
        
        if not doc.exists:
            raise HTTPException(status_code=404, detail="Setlist no encontrado")
        
        setlist_data = doc.to_dict()
        if setlist_data.get('user_id') != user['uid']:
            raise HTTPException(status_code=403, detail="No tienes permiso para eliminar este setlist")
        
        doc_ref.delete()
        
        logger.info(f"Setlist deleted successfully: {setlist_id}")
        return {"success": True, "message": "Setlist eliminado exitosamente"}
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Delete setlist failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

        raise HTTPException(status_code=500, detail=str(e))


@router.get("/templates")
async def get_templates(user: Dict[str, Any] = Depends(verify_firebase_token)):
    """Get all setlist templates for the user"""
    try:
        templates_ref = db.collection('setlist_templates').where(filter=FieldFilter('user_id', '==', user['uid'])).stream()
        
        templates = []
        for doc in templates_ref:
            template_data = doc.to_dict()
            template_data = serialize_timestamp(template_data)
            templates.append(template_data)
        
        return {"templates": templates}
    
    except Exception as e:
        logger.error(f"Get templates failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
