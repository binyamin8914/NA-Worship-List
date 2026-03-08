import { Song } from '../../lib/api';

export interface SetlistSong extends Song {
  customKey?: string | null; // Override key for this song in setlist
  individualReason?: string | null; // Individual reason/motivo for this song (used in "Otros" block)
}

export interface SetlistBlock {
  type: 'rapidas' | 'ofrenda' | 'lentas' | 'final' | 'postPreaching' | 'others';
  title: string;
  color: string;
  songs: SetlistSong[];
  maxSongs: number;
  blockKey?: string | null; // Block-level key
  useIndividualReasons?: boolean; // If true, each song has its own reason (for "others" block)
}

export interface YouTubeVideo {
  id: string;
  title: string;
  channel: string;
  url: string;
}

export interface SpotifyTrack {
  id: string;
  name: string;
  artists: { name: string }[];
  album: { name: string; images: { url: string }[] };
  preview_url: string | null;
  external_urls: { spotify: string };
  duration_ms?: number;
}

export type SuggestionTab = 'biblioteca' | 'spotify' | 'ytmusic' | 'ia' | 'themeSearch';

export const MUSICAL_KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const KEY_DISPLAY = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

export const getDisplayKey = (key: string): string => {
  const index = MUSICAL_KEYS.indexOf(key);
  if (index !== -1) {
    return `${KEY_DISPLAY[index]}/${key}`;
  }
  return key;
};
