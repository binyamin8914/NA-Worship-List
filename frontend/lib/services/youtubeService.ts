/**
 * YouTube Service - OAuth and search functionality
 */
import { httpRequest } from './apiConfig';

/**
 * Get YouTube OAuth authorization URL
 */
export async function getYouTubeAuthUrl(token: string): Promise<{ auth_url: string }> {
  return await httpRequest<{ auth_url: string }>('/authorize', {
    method: 'GET',
  }, token);
}

/**
 * Exchange YouTube OAuth code for tokens
 */
export async function exchangeYouTubeCode(code: string, token: string): Promise<{
  success: boolean;
  message: string;
}> {
  return await httpRequest('/exchange', {
    method: 'POST',
    body: JSON.stringify({ code }),
  }, token);
}

/**
 * Get YouTube OAuth status
 */
export async function getYouTubeAuthStatus(token: string): Promise<{
  authenticated: boolean;
  email?: string;
}> {
  return await httpRequest('/status', {
    method: 'GET',
  }, token);
}

/**
 * Revoke YouTube OAuth access
 */
export async function revokeYouTubeAuth(token: string): Promise<{
  success: boolean;
  message: string;
}> {
  return await httpRequest('/revoke', {
    method: 'DELETE',
  }, token);
}

/**
 * Search YouTube for videos
 */
export async function searchYouTube(
  query: string,
  maxResults: number = 20,
  token: string
): Promise<{ results: any[] }> {
  return await httpRequest<{ results: any[] }>(
    `/youtube/search?query=${encodeURIComponent(query)}&max_results=${maxResults}`,
    { method: 'GET' },
    token
  );
}
