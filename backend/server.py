"""
FastAPI Server - NA Worship List Backend
Main orchestrator that wires all routes and services
"""
from fastapi import FastAPI, APIRouter
from fastapi.responses import JSONResponse
from starlette.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os
import logging
from pathlib import Path

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Import route modules
from routes import (
    auth_routes,
    songs_routes,
    playlists_routes,
    setlists_routes,
    youtube_routes,
    suggestions_routes
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create FastAPI application
app = FastAPI(
    title="NA Worship List API",
    description="Backend API for worship song management and setlist planning",
    version="2.0.0"
)

# Create API router with /api prefix
api_router = APIRouter(prefix="/api")

# Register all route modules
api_router.include_router(auth_routes.router)
api_router.include_router(songs_routes.router)
api_router.include_router(playlists_routes.router)
api_router.include_router(setlists_routes.router)
api_router.include_router(youtube_routes.router)
api_router.include_router(suggestions_routes.router)

# Include API router in main app
app.include_router(api_router)

# Configure CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],  # Configure appropriately for production
    allow_methods=["*"],
    allow_headers=["*"],
)

# Health check endpoint
@app.get("/")
async def health_check():
    """Health check endpoint"""
    return JSONResponse({
        "status": "healthy",
        "service": "NA Worship List API",
        "version": "2.0.0"
    })

# Startup event
@app.on_event("startup")
async def startup():
    logger.info("🚀 NA Worship List API starting up...")
    logger.info("✅ All routes registered successfully")

# Shutdown event
@app.on_event("shutdown")
async def shutdown():
    logger.info("👋 Shutting down NA Worship List API...")

# Server entry point
if __name__ == "__main__":
    import uvicorn
    
    port = int(os.getenv('PORT', 8000))
    host = os.getenv('HOST', '0.0.0.0')
    
    logger.info(f"🎯 Starting server on {host}:{port}")
    
    uvicorn.run(
        app,
        host=host,
        port=port,
        log_level="info"
    )
