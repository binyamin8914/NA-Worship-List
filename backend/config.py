"""
Configuration and constants for the application
"""
import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# ============================================================================
# BATCH PROCESSING CONFIGURATION
# ============================================================================

# Parallel processing settings (optimized for Gemini Free tier: 15 RPM)
BATCH_SIZE = 3  # Process 3 songs simultaneously per batch
DELAY_BETWEEN_BATCHES = 8  # 8 seconds between batches (~13 RPM = 87% of limit, safer margin)
MAX_PLAYLIST_SONGS = 200  # Maximum songs to import from a playlist

# ============================================================================
# YOUTUBE OAUTH CONFIGURATION
# ============================================================================

YOUTUBE_SCOPES = ['https://www.googleapis.com/auth/youtube.readonly']
YOUTUBE_CLIENT_CONFIG = {
    "web": {
        "client_id": os.getenv('YOUTUBE_CLIENT_ID'),
        "client_secret": os.getenv('YOUTUBE_CLIENT_SECRET'),
        "redirect_uris": [os.getenv('YOUTUBE_REDIRECT_URI')],
        "auth_uri": "https://accounts.google.com/o/oauth2/auth",
        "token_uri": "https://oauth2.googleapis.com/token"
    }
}

# ============================================================================
# AI CONFIGURATION
# ============================================================================

EMERGENT_LLM_KEY = os.getenv('EMERGENT_LLM_KEY')
YOUTUBE_API_KEY = os.getenv('YOUTUBE_API_KEY')

# Extended tags for song categorization
BASE_TAGS = [
    "Adoración", "Alabanza", "Espíritu Santo", "Santidad", "Fidelidad",
    "Cena del Señor", "Gratitud", "Fortaleza", "Arrepentimiento",
    "Salvación", "Gracia", "Amor de Dios", "Fe", "Esperanza",
    "Restauración", "Misericordia", "Gloria", "Poder de Dios",
    "Intimidad con Dios", "Guerra Espiritual", "Avivamiento",
    "Consagración", "Rendición", "Testimonio", "Pascua"
]

# ============================================================================
# FIREBASE CONFIGURATION
# ============================================================================

FIREBASE_SERVICE_ACCOUNT_PATH = ROOT_DIR / os.getenv('FIREBASE_SERVICE_ACCOUNT_PATH', 'firebase-service-account.json')
