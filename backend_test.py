#!/usr/bin/env python3
"""
Backend API Tests for Worship Setlist Architect using Firebase Admin SDK for auth
"""

import requests
import json
import logging
from datetime import datetime
import sys
import os

# Add backend directory to path for importing Firebase admin
sys.path.append('/app/backend')

import firebase_admin
from firebase_admin import credentials, auth as firebase_auth
from pathlib import Path

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Configuration
BASE_URL = "https://worship-architect.preview.emergentagent.com/api"
TEST_USER_ID = "test-user-123"
TEST_YOUTUBE_URL = "https://www.youtube.com/watch?v=KpJJ6hcGUcg"  # "How Great Is Our God" by Chris Tomlin

class BackendAPITester:
    def __init__(self):
        self.auth_token = None
        self.firebase_app = None
        self.test_song_id = None
        self.init_firebase()
        
    def init_firebase(self):
        """Initialize Firebase Admin SDK"""
        try:
            # Check if Firebase is already initialized
            if not firebase_admin._apps:
                service_account_path = Path('/app/backend/firebase-service-account.json')
                cred = credentials.Certificate(str(service_account_path))
                self.firebase_app = firebase_admin.initialize_app(cred)
            else:
                self.firebase_app = firebase_admin._apps['[DEFAULT]']
            logger.info("✅ Firebase Admin SDK initialized successfully")
            return True
        except Exception as e:
            logger.error(f"❌ Firebase Admin SDK initialization failed: {e}")
            return False
    
    def log_test(self, test_name, success, details=""):
        status = "✅ PASS" if success else "❌ FAIL"
        logger.info(f"{status}: {test_name}")
        if details:
            logger.info(f"   Details: {details}")
        return success
    
    def create_custom_token(self):
        """Create a custom Firebase token for testing"""
        try:
            custom_token = firebase_auth.create_custom_token(TEST_USER_ID)
            # Exchange custom token for ID token using Firebase REST API
            return self.exchange_custom_token_for_id_token(custom_token.decode())
        except Exception as e:
            return self.log_test("Custom Token Creation", False, f"Error: {str(e)}")
    
    def exchange_custom_token_for_id_token(self, custom_token):
        """Exchange custom token for ID token using Firebase REST API"""
        try:
            url = f"https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=AIzaSyDKT5EhTLmn3xEo8jzQGz3JYTBSf3nS-9Y"
            payload = {
                "token": custom_token,
                "returnSecureToken": True
            }
            
            response = requests.post(url, json=payload)
            
            if response.status_code == 200:
                data = response.json()
                self.auth_token = data['idToken']
                return self.log_test("Firebase Authentication", True, f"ID Token obtained successfully")
            else:
                return self.log_test("Firebase Authentication", False, f"Status: {response.status_code}, Response: {response.text}")
                
        except Exception as e:
            return self.log_test("Firebase Authentication", False, f"Error: {str(e)}")
    
    def test_root_endpoint(self):
        """Test GET /api/ endpoint"""
        try:
            response = requests.get(f"{BASE_URL}/", timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                expected_keys = ["message", "version"]
                has_keys = all(key in data for key in expected_keys)
                return self.log_test("Root Endpoint", has_keys, f"Response: {data}")
            else:
                return self.log_test("Root Endpoint", False, f"Status: {response.status_code}, Response: {response.text}")
                
        except Exception as e:
            return self.log_test("Root Endpoint", False, f"Error: {str(e)}")
    
    def test_auth_protection(self):
        """Test that protected endpoints require authentication"""
        try:
            # Test without auth header
            response = requests.get(f"{BASE_URL}/songs", timeout=30)
            
            if response.status_code in [401, 403]:  # Both are acceptable for unauthorized
                return self.log_test("Auth Protection", True, f"Protected endpoint correctly returns {response.status_code} without token")
            else:
                return self.log_test("Auth Protection", False, f"Expected 401/403, got {response.status_code}")
                
        except Exception as e:
            return self.log_test("Auth Protection", False, f"Error: {str(e)}")
    
    def test_firebase_connectivity(self):
        """Test Firebase Admin SDK connectivity"""
        try:
            # Try to create a custom token to verify Firebase connection
            test_token = firebase_auth.create_custom_token("test-connectivity")
            if test_token:
                return self.log_test("Firebase Connectivity", True, "Firebase Admin SDK can create tokens")
            else:
                return self.log_test("Firebase Connectivity", False, "Could not create test token")
        except Exception as e:
            return self.log_test("Firebase Connectivity", False, f"Error: {str(e)}")
    
    def test_youtube_import(self):
        """Test POST /api/songs/import endpoint"""
        if not self.auth_token:
            return self.log_test("YouTube Import", False, "No auth token available")
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            payload = {"youtube_url": TEST_YOUTUBE_URL}
            
            logger.info(f"Testing YouTube import with URL: {TEST_YOUTUBE_URL}")
            response = requests.post(f"{BASE_URL}/songs/import", json=payload, headers=headers, timeout=120)
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success') and 'song' in data:
                    self.test_song_id = data['song'].get('id')
                    song_metadata = data['song'].get('metadata', {})
                    
                    # Validate AI analysis results
                    analysis_fields = ['bpm', 'key', 'mood', 'theme']
                    analysis_complete = all(song_metadata.get(field) for field in analysis_fields)
                    
                    details = f"Song ID: {self.test_song_id}, Title: {song_metadata.get('title')}, BPM: {song_metadata.get('bpm')}, Key: {song_metadata.get('key')}, Mood: {song_metadata.get('mood')}, Theme: {song_metadata.get('theme')}"
                    
                    return self.log_test("YouTube Import", analysis_complete, details)
                else:
                    return self.log_test("YouTube Import", False, f"Invalid response structure: {data}")
            else:
                return self.log_test("YouTube Import", False, f"Status: {response.status_code}, Response: {response.text}")
                
        except Exception as e:
            return self.log_test("YouTube Import", False, f"Error: {str(e)}")
    
    def test_get_all_songs(self):
        """Test GET /api/songs endpoint"""
        if not self.auth_token:
            return self.log_test("Get All Songs", False, "No auth token available")
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            response = requests.get(f"{BASE_URL}/songs", headers=headers, timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                if 'songs' in data and isinstance(data['songs'], list):
                    song_count = len(data['songs'])
                    return self.log_test("Get All Songs", True, f"Retrieved {song_count} songs")
                else:
                    return self.log_test("Get All Songs", False, f"Invalid response structure: {data}")
            else:
                return self.log_test("Get All Songs", False, f"Status: {response.status_code}, Response: {response.text}")
                
        except Exception as e:
            return self.log_test("Get All Songs", False, f"Error: {str(e)}")
    
    def test_get_specific_song(self):
        """Test GET /api/songs/{id} endpoint"""
        if not self.auth_token or not self.test_song_id:
            return self.log_test("Get Specific Song", False, "No auth token or song ID available")
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            response = requests.get(f"{BASE_URL}/songs/{self.test_song_id}", headers=headers, timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                if 'id' in data and data['id'] == self.test_song_id:
                    return self.log_test("Get Specific Song", True, f"Retrieved song: {data.get('metadata', {}).get('title', 'Unknown')}")
                else:
                    return self.log_test("Get Specific Song", False, f"Song ID mismatch: {data}")
            else:
                return self.log_test("Get Specific Song", False, f"Status: {response.status_code}, Response: {response.text}")
                
        except Exception as e:
            return self.log_test("Get Specific Song", False, f"Error: {str(e)}")
    
    def test_update_song(self):
        """Test PUT /api/songs/{id} endpoint"""
        if not self.auth_token or not self.test_song_id:
            return self.log_test("Update Song", False, "No auth token or song ID available")
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            payload = {
                "bpm": 140,
                "key": "D major",
                "mood": "Fast/High-Energy",
                "theme": "Praise and Worship"
            }
            
            response = requests.put(f"{BASE_URL}/songs/{self.test_song_id}", json=payload, headers=headers, timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success'):
                    return self.log_test("Update Song", True, "Song metadata updated successfully")
                else:
                    return self.log_test("Update Song", False, f"Update failed: {data}")
            else:
                return self.log_test("Update Song", False, f"Status: {response.status_code}, Response: {response.text}")
                
        except Exception as e:
            return self.log_test("Update Song", False, f"Error: {str(e)}")
    
    def test_semantic_search(self):
        """Test POST /api/songs/search endpoint"""
        if not self.auth_token:
            return self.log_test("Semantic Search", False, "No auth token available")
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            payload = {
                "theme": "worship and adoration of God",
                "limit": 5
            }
            
            response = requests.post(f"{BASE_URL}/songs/search", json=payload, headers=headers, timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                if 'songs' in data and isinstance(data['songs'], list):
                    result_count = len(data['songs'])
                    return self.log_test("Semantic Search", True, f"Found {result_count} matching songs")
                else:
                    return self.log_test("Semantic Search", False, f"Invalid response structure: {data}")
            else:
                return self.log_test("Semantic Search", False, f"Status: {response.status_code}, Response: {response.text}")
                
        except Exception as e:
            return self.log_test("Semantic Search", False, f"Error: {str(e)}")
    
    def test_delete_song(self):
        """Test DELETE /api/songs/{id} endpoint"""
        if not self.auth_token or not self.test_song_id:
            return self.log_test("Delete Song", False, "No auth token or song ID available")
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            response = requests.delete(f"{BASE_URL}/songs/{self.test_song_id}", headers=headers, timeout=30)
            
            if response.status_code == 200:
                data = response.json()
                if data.get('success'):
                    return self.log_test("Delete Song", True, "Song deleted successfully")
                else:
                    return self.log_test("Delete Song", False, f"Delete failed: {data}")
            else:
                return self.log_test("Delete Song", False, f"Status: {response.status_code}, Response: {response.text}")
                
        except Exception as e:
            return self.log_test("Delete Song", False, f"Error: {str(e)}")
    
    def run_all_tests(self):
        """Run all backend API tests in sequence"""
        logger.info("🚀 Starting Worship Setlist Architect Backend API Tests")
        logger.info("=" * 70)
        
        results = {}
        
        # Test 1: Root endpoint
        results['root'] = self.test_root_endpoint()
        
        # Test 2: Auth protection
        results['auth_protection'] = self.test_auth_protection()
        
        # Test 3: Firebase connectivity
        results['firebase_connectivity'] = self.test_firebase_connectivity()
        
        # Test 4: Firebase authentication
        results['firebase_auth'] = self.create_custom_token()
        
        # Test 5: YouTube import (with AI analysis)
        if results['firebase_auth']:
            results['youtube_import'] = self.test_youtube_import()
        else:
            results['youtube_import'] = False
            logger.error("❌ Skipping YouTube import test - no auth token")
        
        # Test 6: Get all songs
        if results['firebase_auth']:
            results['get_songs'] = self.test_get_all_songs()
        else:
            results['get_songs'] = False
            logger.error("❌ Skipping get songs test - no auth token")
        
        # Test 7: Get specific song
        if results['firebase_auth'] and self.test_song_id:
            results['get_specific_song'] = self.test_get_specific_song()
        else:
            results['get_specific_song'] = False
            logger.error("❌ Skipping get specific song test - no song ID")
        
        # Test 8: Update song
        if results['firebase_auth'] and self.test_song_id:
            results['update_song'] = self.test_update_song()
        else:
            results['update_song'] = False
            logger.error("❌ Skipping update song test - no song ID")
        
        # Test 9: Semantic search
        if results['firebase_auth']:
            results['semantic_search'] = self.test_semantic_search()
        else:
            results['semantic_search'] = False
            logger.error("❌ Skipping semantic search test - no auth token")
        
        # Test 10: Delete song
        if results['firebase_auth'] and self.test_song_id:
            results['delete_song'] = self.test_delete_song()
        else:
            results['delete_song'] = False
            logger.error("❌ Skipping delete song test - no song ID")
        
        # Print summary
        logger.info("=" * 70)
        logger.info("🏁 TEST SUMMARY:")
        logger.info("=" * 70)
        
        passed = sum(1 for result in results.values() if result)
        total = len(results)
        
        for test_name, result in results.items():
            status = "✅ PASS" if result else "❌ FAIL"
            logger.info(f"{status}: {test_name.replace('_', ' ').title()}")
        
        logger.info("=" * 70)
        logger.info(f"📊 RESULTS: {passed}/{total} tests passed ({passed/total*100:.1f}%)")
        
        return results

def main():
    tester = BackendAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    results = main()