/**
 * API Configuration and Base HTTP Client
 */
import Constants from 'expo-constants';

// API Base URL from environment or fallback
export const API_BASE_URL = 
  process.env.EXPO_PUBLIC_API_URL || 
  Constants.expoConfig?.extra?.apiUrl || 
  'https://worshiplist.onrender.com/api';

// Debug: Log API URL
console.log('🌐 API Base URL:', API_BASE_URL);

if (!API_BASE_URL || API_BASE_URL === 'undefined') {
  console.error('❌ EXPO_PUBLIC_API_URL is not defined! Using fallback.');
}

/**
 * Base HTTP request function with authentication and logging
 */
export async function httpRequest<T = any>(
  endpoint: string,
  options: RequestInit = {},
  token: string | null = null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const fullUrl = `${API_BASE_URL}${endpoint}`;
  const timestamp = new Date().toISOString();
  
  console.log(`\n🚀 [${timestamp}] REQUEST START ============================`);
  console.log(`📡 ${options.method || 'GET'} ${fullUrl}`);
  console.log(`🔑 Token present: ${token ? 'YES' : 'NO'}`);
  
  if (options.body) {
    console.log(`📝 Body:`, options.body);
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1200000); // 20 min timeout for large playlist imports
    
    const response = await fetch(fullUrl, {
      ...options,
      headers,
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    
    console.log(`✅ Response received: ${response.status} ${response.statusText}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Request failed: ${response.status}`, errorText);
      
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      
      try {
        const errorData = JSON.parse(errorText);
        errorMessage = errorData.detail || errorData.message || errorMessage;
      } catch (e) {
        if (errorText) errorMessage = errorText;
      }
      
      throw new Error(errorMessage);
    }

    const data = await response.json();
    console.log(`📦 Response data:`, JSON.stringify(data).substring(0, 200));
    console.log(`============================== REQUEST END\n`);
    
    return data as T;
    
  } catch (error: any) {
    console.error(`❌ REQUEST FAILED ==============================`);
    console.error(`URL: ${fullUrl}`);
    console.error(`Error:`, error.message);
    console.error(`============================== REQUEST END\n`);
    throw error;
  }
}

/**
 * Song interface
 */
export interface Song {
  id: string;
  user_id: string;
  metadata: {
    title: string;
    artist?: string;
    youtube_url: string;
    bpm?: number;
    key?: string;
    mood?: string;
    theme?: string;
    lyrics?: string;
    description?: string;
    tags?: string[];
    suggested_tags?: string[];
  };
  created_at: string;
  updated_at: string;
}
