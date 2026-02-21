/**
 * Utility functions for the Worship List app
 */

import { Song } from './api';

/**
 * Get tags from a song, preferring user-defined tags over AI-suggested tags
 * @param song The song object containing metadata
 * @returns Array of tag strings
 */
export function getSongTags(song: Song): string[] {
  return song.metadata?.tags || song.metadata?.suggested_tags || [];
}

/**
 * Parse a comma-separated string of tags into an array
 * @param tagsString Comma-separated tags
 * @returns Array of trimmed tag strings
 */
export function parseTagsString(tagsString: string): string[] {
  return tagsString
    .split(',')
    .map(tag => tag.trim())
    .filter(tag => tag.length > 0);
}

/**
 * Filter songs by search query (name, artist, or tags)
 * If query is a single word, match exact tag; otherwise search all fields
 * @param songs Array of songs to filter
 * @param query Search query string
 * @returns Filtered array of songs
 */
export function filterSongsByQuery(songs: Song[], query: string): Song[] {
  if (!query.trim()) {
    return songs;
  }

  const queryLower = query.toLowerCase().trim();
  
  return songs.filter(song => {
    const title = song.metadata?.title?.toLowerCase() || '';
    const artist = song.metadata?.artist?.toLowerCase() || '';
    const tags = getSongTags(song).map(t => t.toLowerCase());
    
    // If searching for a single word/tag, check for exact tag match first
    if (!queryLower.includes(' ')) {
      const hasExactTag = tags.some(tag => tag === queryLower);
      if (hasExactTag) {
        return true;
      }
    }
    
    // Otherwise, search in all fields
    const tagsStr = tags.join(' ');
    return title.includes(queryLower) || 
           artist.includes(queryLower) || 
           tagsStr.includes(queryLower);
  });
}
