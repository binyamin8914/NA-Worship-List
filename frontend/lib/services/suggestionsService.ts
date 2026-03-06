/**
 * Suggestions Service - AI-powered suggestions
 */
import { httpRequest, Song } from './apiConfig';

/**
 * Get AI suggestions from user's library
 */
export async function getAISuggestions(
  data: {
    theme: string;
    block_type: string;
    existing_songs: string[];
  },
  token: string
): Promise<{ songs: Song[]; ai_message: string; source: string }> {
  return await httpRequest<{ songs: Song[]; ai_message: string; source: string }>(
    '/suggestions/ai',
    {
      method: 'POST',
      body: JSON.stringify(data),
    },
    token
  );
}

/**
 * Get AI suggestions for new songs from YouTube
 */
export async function getYouTubeAISuggestions(
  data: {
    theme: string;
    block_type: string;
    existing_titles: string[];
  },
  token: string
): Promise<{ suggestions: any[]; ai_message: string; source: string }> {
  return await httpRequest<{ suggestions: any[]; ai_message: string; source: string }>(
    '/suggestions/youtube-ai',
    {
      method: 'POST',
      body: JSON.stringify(data),
    },
    token
  );
}
