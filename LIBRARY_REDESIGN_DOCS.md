# Library Interface Redesign - Feature Documentation

## Overview
Complete redesign of the library interface with queue-based song import and intelligent playlist linking with background synchronization.

## New Features

### 1. Queue-Based Song Import 📝

**Location:** Library → "Agregar nuevas canciones" → Tab "Cola de URLs"

**How it works:**
1. User pastes one or more YouTube URLs
2. Each URL is added to a temporary queue (displayed in the modal)
3. User can review, remove, or add more URLs
4. When ready, user clicks "Confirmar Importación"
5. All songs are imported in a single batch operation
6. AI analyzes each song for metadata and tags
7. Queue is cleared after successful import

**Benefits:**
- Import multiple songs without waiting for each to finish
- Review and edit the queue before processing
- More efficient (single API call for batch processing)
- Better UX with progress indication

### 2. Playlist Linking & Synchronization 🔗

**Location:** Library → "Agregar nuevas canciones" → Tab "Carga Masiva"

**Two Modes:**

#### Mode A: Solo Agregar Canciones
- Imports all songs from a YouTube playlist
- Does NOT create any link or automatic sync
- One-time import operation
- Use case: Quick import of a curated list

#### Mode B: Vincular Playlist
- Imports all songs from the playlist
- **Creates a permanent link** to the YouTube playlist
- Enables automatic synchronization
- Shows warning if another playlist is already linked
- Only one playlist can be linked at a time

**Overwrite Protection:**
When trying to link a new playlist while one is already linked:
```
⚠️ Warning
Ya tienes una playlist vinculada: "{Current Playlist Name}"

Si vinculas esta nueva, perderás la sincronización automática 
con la anterior. ¿Deseas continuar?

[Cancelar] [Continuar]
```

### 3. Background Synchronization 🔄

**Automatic Detection:**
- Every time the library screen is opened
- App checks the linked playlist for new songs
- Compares YouTube playlist with user's local library
- Detects any songs not yet in the library

**Sync Notification Banner:**
When new songs are detected:
```
📢 Hay 5 canciones nuevas en tu playlist vinculada
[Sincronizar Ahora]
```

**Sync Process:**
1. User clicks "Sincronizar Ahora"
2. New songs are imported automatically
3. Each gets AI analysis and metadata
4. Library is refreshed
5. Banner disappears

## Technical Implementation

### Backend Endpoints

#### POST /playlists/link
```python
Request:
{
  "playlist_url": "https://youtube.com/playlist?list=...",
  "link_playlist": true  # or false
}

Response:
{
  "success": true,
  "linked": true,
  "playlist_id": "doc_id",
  "playlist_title": "My Worship Songs",
  "message": "Playlist vinculada exitosamente"
}
```

#### GET /playlists/linked
```python
Response:
{
  "linked_playlist": {
    "id": "doc_id",
    "user_id": "user123",
    "playlist_id": "PLxxx",
    "playlist_url": "https://...",
    "playlist_title": "My Worship Songs",
    "last_synced": "2026-02-18T02:30:00Z",
    "created_at": "2026-02-15T10:00:00Z"
  }
}
# or null if no linked playlist
```

#### GET /playlists/check-sync
```python
Response:
{
  "has_updates": true,
  "new_songs": [
    {
      "id": "video_id",
      "title": "Amazing Grace",
      "url": "https://youtube.com/watch?v=..."
    }
  ],
  "count": 5
}
```

#### DELETE /playlists/unlink
```python
Response:
{
  "success": true,
  "message": "Playlist desvinculada exitosamente"
}
```

#### POST /songs/import-batch
```python
Request: ["url1", "url2", "url3", ...]

Response:
{
  "success": true,
  "imported": 8,
  "failed": 2,
  "songs": [
    {"id": "song1", "title": "Song 1", "url": "..."},
    ...
  ],
  "failures": [
    {"url": "...", "error": "Ya importada"}
  ],
  "message": "Se importaron 8 canciones exitosamente."
}
```

### Frontend API Client Methods

```typescript
// Import multiple songs in one batch
await apiClient.importBatch(['url1', 'url2', 'url3']);

// Link or import a playlist
await apiClient.linkPlaylist(playlistUrl, shouldLink);

// Get linked playlist info
const { linked_playlist } = await apiClient.getLinkedPlaylist();

// Check for playlist updates
const { has_updates, new_songs, count } = await apiClient.checkPlaylistSync();

// Unlink current playlist
await apiClient.unlinkPlaylist();
```

### Data Model: LinkedPlaylist

Stored in Firestore collection: `linked_playlists`

```python
{
  "id": str,                    # Document ID
  "user_id": str,               # Firebase user ID
  "playlist_id": str,           # YouTube playlist ID (PLxxx)
  "playlist_url": str,          # Full YouTube URL
  "playlist_title": str,        # Display name
  "last_synced": datetime,      # Last sync timestamp
  "created_at": datetime        # When linked
}
```

**Rules:**
- One playlist per user (enforced by query on user_id)
- Linking a new playlist updates the existing document
- Deleting unlinks but doesn't delete imported songs

## User Workflows

### Workflow 1: Import Multiple Individual Songs
1. Open Library
2. Click "Agregar nuevas canciones"
3. Switch to "Cola de URLs" tab (default)
4. Paste first YouTube URL → Click "Agregar a Cola"
5. Paste second URL → Click "Agregar a Cola"
6. Continue adding URLs...
7. Review the queue (remove any mistakes)
8. Click "Confirmar Importación"
9. Wait for batch import to complete
10. Songs appear in library with AI metadata

### Workflow 2: Link a Playlist for Auto-Sync
1. Open Library
2. Click "Agregar nuevas canciones"
3. Switch to "Carga Masiva" tab
4. Paste YouTube playlist URL
5. Select "Vincular Playlist" radio button
6. If warning appears about existing playlist:
   - Read warning message
   - Decide: Cancel or Continue
7. Click "Importar"
8. Wait for import + linking
9. Success message: "Playlist vinculada"
10. Close modal

### Workflow 3: Sync New Songs from Linked Playlist
1. Open Library (automatic sync check runs)
2. If new songs available, banner appears:
   ```
   📢 Hay 3 canciones nuevas en tu playlist vinculada
   [Sincronizar Ahora]
   ```
3. Click "Sincronizar Ahora"
4. New songs are imported automatically
5. Banner disappears
6. Library refreshes

### Workflow 4: Unlink a Playlist
1. Open Library
2. Click "Agregar nuevas canciones"
3. Switch to "Carga Masiva" tab
4. If playlist is linked, there's an "Desvincular" button
5. Click it → Confirm
6. Playlist is unlinked (songs remain in library)

## UI Components

### Main Library Screen
```
┌─────────────────────────────────────┐
│  🔍 [Search Bar]                    │
│                                     │
│  [➕ Agregar nuevas canciones]     │
│                                     │
│  📢 Hay 5 canciones nuevas...      │  ← Sync Banner (if updates)
│     [Sincronizar Ahora]             │
│                                     │
│  📱 Song 1                          │
│  📱 Song 2                          │
│  📱 Song 3                          │
│  ...                                │
└─────────────────────────────────────┘
```

### Import Modal - Tab A (Queue)
```
┌─────────────────────────────────────┐
│  [ Cola de URLs | Carga Masiva ]   │
│                                     │
│  YouTube URL:                       │
│  [________________________]         │
│  [Agregar a Cola]                   │
│                                     │
│  Cola (3):                          │
│  • youtube.com/watch?v=abc [×]      │
│  • youtube.com/watch?v=def [×]      │
│  • youtube.com/watch?v=ghi [×]      │
│                                     │
│  [Confirmar Importación (3)]        │
└─────────────────────────────────────┘
```

### Import Modal - Tab B (Playlist)
```
┌─────────────────────────────────────┐
│  [ Cola de URLs | Carga Masiva ]   │
│                                     │
│  Playlist URL:                      │
│  [________________________]         │
│                                     │
│  ⚪ Solo agregar canciones          │
│  ⚪ Vincular Playlist               │
│                                     │
│  [Importar]                         │
│                                     │
│  ℹ️ Si vinculas, se sincronizará   │
│     automáticamente.                │
└─────────────────────────────────────┘
```

## Error Handling

### Common Errors and Messages

| Error | User Message | Action |
|-------|--------------|--------|
| Invalid YouTube URL | "URL de YouTube inválida" | Show alert, stay on modal |
| URL already imported | Skipped with "Ya importada" | Continue with others |
| YouTube video unavailable | "Video no disponible" | Add to failures list |
| AI analysis fails | Song imported with default metadata | Success but with warning |
| Network error | "Error de conexión" | Show alert, retry option |
| No playlist linked for sync | Banner doesn't show | Normal behavior |

### Validation Rules

**YouTube URL formats accepted:**
- `https://www.youtube.com/watch?v=VIDEO_ID`
- `https://youtu.be/VIDEO_ID`
- `youtube.com/watch?v=VIDEO_ID`

**Playlist URL formats:**
- `https://www.youtube.com/playlist?list=PLAYLIST_ID`
- `youtube.com/playlist?list=PLAYLIST_ID`

## Performance Considerations

### Batch Import Optimization
- Pre-fetches existing URLs to avoid duplicate checks
- Single database query instead of N queries
- Continues on individual failures
- Returns detailed results (successes + failures)

### Playlist Sync Optimization
- Sync check runs only on screen mount (not continuous)
- Uses efficient set comparison (O(n) complexity)
- Fetches only metadata from YouTube (extract_flat: true)
- Doesn't re-import existing songs

### Firebase Queries
- Indexed on `user_id` for fast lookups
- Limit(1) on linked playlist queries
- Batch operations where possible

## Future Enhancements

Potential improvements for future versions:

1. **Multiple Playlists:**
   - Allow linking multiple playlists
   - Priority system for conflicts
   - Separate sync controls per playlist

2. **Scheduled Sync:**
   - Automatic daily sync at specified time
   - Background worker for sync operations
   - Push notifications for new songs

3. **Smart Sync:**
   - Only import songs matching certain criteria (tags, artist)
   - Exclude certain channels or types
   - Custom filters per linked playlist

4. **Sync History:**
   - Log of all sync operations
   - Ability to undo a sync
   - Statistics (songs added per month, etc.)

5. **Collaborative Playlists:**
   - Share linked playlists with team members
   - Everyone gets auto-sync
   - Permission controls

## Migration Notes

**For existing users:**
- No data migration required
- Existing songs remain unchanged
- New features are additive
- Old import methods still work

**For new deployments:**
- Create `linked_playlists` collection in Firestore
- No special indexes required initially
- Consider adding index on `user_id` for performance

## Testing Checklist

- [ ] Import single song via queue
- [ ] Import multiple songs via queue (3+)
- [ ] Remove song from queue before import
- [ ] Import with some duplicates (should skip)
- [ ] Link playlist (first time)
- [ ] Link playlist when one already linked (warning flow)
- [ ] Import playlist without linking
- [ ] Sync new songs from linked playlist
- [ ] Check sync when no updates available
- [ ] Unlink playlist
- [ ] Test with invalid YouTube URLs
- [ ] Test with unavailable videos
- [ ] Test with private playlists
- [ ] Test error recovery and retry

## Support Information

For issues or questions:
1. Check error messages in the app
2. Verify YouTube URL format
3. Ensure videos are public
4. Check network connection
5. Try relinking playlist if sync fails
