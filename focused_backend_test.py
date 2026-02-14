#!/usr/bin/env python3
"""
Focused Backend API Tests - Testing what we can without full authentication
"""

import requests
import json
import logging
import os
from datetime import datetime
import subprocess

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

BASE_URL = "https://worship-architect.preview.emergentagent.com/api"

class FocusedBackendTester:
    def __init__(self):
        self.results = {}
    
    def log_test(self, test_name, success, details=""):
        status = "✅ PASS" if success else "❌ FAIL"
        logger.info(f"{status}: {test_name}")
        if details:
            logger.info(f"   Details: {details}")
        self.results[test_name] = success
        return success
    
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
    
    def test_auth_required_endpoints(self):
        """Test that protected endpoints properly require authentication"""
        protected_endpoints = [
            ("/songs", "GET"),
            ("/songs/import", "POST"),
            ("/songs/search", "POST")
        ]
        
        all_protected = True
        for endpoint, method in protected_endpoints:
            try:
                if method == "GET":
                    response = requests.get(f"{BASE_URL}{endpoint}", timeout=30)
                elif method == "POST":
                    response = requests.post(f"{BASE_URL}{endpoint}", json={}, timeout=30)
                
                # Should return 401 or 403
                if response.status_code in [401, 403]:
                    logger.info(f"✅ {endpoint} properly protected (returns {response.status_code})")
                else:
                    logger.info(f"❌ {endpoint} not properly protected (returns {response.status_code})")
                    all_protected = False
                    
            except Exception as e:
                logger.info(f"❌ {endpoint} test failed: {e}")
                all_protected = False
        
        return self.log_test("Authentication Protection", all_protected, 
                           "All protected endpoints require authentication")
    
    def test_backend_service_health(self):
        """Check if backend service is running and responding"""
        try:
            # Test multiple requests to ensure consistency
            responses = []
            for i in range(3):
                response = requests.get(f"{BASE_URL}/", timeout=10)
                responses.append(response.status_code)
            
            all_ok = all(status == 200 for status in responses)
            return self.log_test("Backend Service Health", all_ok, 
                               f"3 consecutive requests: {responses}")
        except Exception as e:
            return self.log_test("Backend Service Health", False, f"Error: {str(e)}")
    
    def check_firebase_admin_sdk(self):
        """Check Firebase Admin SDK initialization"""
        try:
            import sys
            sys.path.append('/app/backend')
            
            import firebase_admin
            from firebase_admin import credentials, firestore
            
            # Check if already initialized
            if firebase_admin._apps:
                app = firebase_admin._apps['[DEFAULT]']
                db = firestore.client()
                return self.log_test("Firebase Admin SDK", True, "Initialized and Firestore accessible")
            else:
                # Try to initialize
                service_account_path = '/app/backend/firebase-service-account.json'
                cred = credentials.Certificate(service_account_path)
                app = firebase_admin.initialize_app(cred)
                db = firestore.client()
                return self.log_test("Firebase Admin SDK", True, "Successfully initialized")
                
        except Exception as e:
            return self.log_test("Firebase Admin SDK", False, f"Error: {str(e)}")
    
    def check_ai_dependencies(self):
        """Check AI and external service dependencies"""
        results = {}
        
        # Check environment variables
        os.chdir('/app/backend')
        
        # Load environment variables
        from dotenv import load_dotenv
        load_dotenv('.env')
        
        emergent_key = os.getenv('EMERGENT_LLM_KEY')
        if emergent_key:
            results['emergent_api_key'] = self.log_test("Emergent LLM API Key", True, f"Key present: {emergent_key[:10]}...")
        else:
            results['emergent_api_key'] = self.log_test("Emergent LLM API Key", False, "Key not found in environment")
        
        # Check AI library
        try:
            from emergentintegrations.llm.chat import LlmChat
            results['llm_library'] = self.log_test("LLM Library Import", True, "emergentintegrations.llm.chat imported")
        except Exception as e:
            results['llm_library'] = self.log_test("LLM Library Import", False, f"Import error: {e}")
        
        # Check YouTube dependencies
        try:
            import yt_dlp
            from youtube_transcript_api import YouTubeTranscriptApi
            results['youtube_deps'] = self.log_test("YouTube Dependencies", True, "yt-dlp and transcript API available")
        except Exception as e:
            results['youtube_deps'] = self.log_test("YouTube Dependencies", False, f"Import error: {e}")
        
        return results
    
    def check_supervisor_status(self):
        """Check supervisor service status"""
        try:
            result = subprocess.run(['sudo', 'supervisorctl', 'status'], 
                                  capture_output=True, text=True, timeout=10)
            
            if result.returncode == 0:
                output = result.stdout
                lines = output.strip().split('\n')
                
                backend_running = any('backend' in line and 'RUNNING' in line for line in lines)
                
                return self.log_test("Supervisor Backend Status", backend_running, 
                                   f"Backend service: {'RUNNING' if backend_running else 'NOT RUNNING'}")
            else:
                return self.log_test("Supervisor Backend Status", False, f"Supervisor error: {result.stderr}")
                
        except Exception as e:
            return self.log_test("Supervisor Backend Status", False, f"Error: {str(e)}")
    
    def test_response_format(self):
        """Test API response format consistency"""
        try:
            response = requests.get(f"{BASE_URL}/", timeout=30)
            
            if response.status_code == 200:
                # Check if response is valid JSON
                data = response.json()
                
                # Check content type
                content_type = response.headers.get('content-type', '')
                is_json = 'application/json' in content_type
                
                # Check basic structure
                has_message = 'message' in data
                has_version = 'version' in data
                
                all_good = is_json and has_message and has_version
                
                return self.log_test("API Response Format", all_good, 
                                   f"JSON: {is_json}, Message: {has_message}, Version: {has_version}")
            else:
                return self.log_test("API Response Format", False, f"Non-200 status: {response.status_code}")
                
        except Exception as e:
            return self.log_test("API Response Format", False, f"Error: {str(e)}")
    
    def run_focused_tests(self):
        """Run focused tests on what we can verify"""
        logger.info("🚀 Starting Focused Backend API Tests")
        logger.info("=" * 70)
        
        # Core API tests
        self.test_root_endpoint()
        self.test_auth_required_endpoints()
        self.test_backend_service_health()
        self.test_response_format()
        
        # Infrastructure tests
        self.check_firebase_admin_sdk()
        self.check_ai_dependencies()
        self.check_supervisor_status()
        
        # Summary
        logger.info("=" * 70)
        logger.info("🏁 FOCUSED TEST SUMMARY:")
        logger.info("=" * 70)
        
        passed = sum(1 for result in self.results.values() if result)
        total = len(self.results)
        
        # Categorize results
        core_tests = ['Root Endpoint', 'Authentication Protection', 'Backend Service Health', 'API Response Format']
        infra_tests = ['Firebase Admin SDK', 'Emergent LLM API Key', 'LLM Library Import', 'YouTube Dependencies', 'Supervisor Backend Status']
        
        logger.info("\n📁 Core API Tests:")
        for test in core_tests:
            if test in self.results:
                status = "✅ PASS" if self.results[test] else "❌ FAIL"
                logger.info(f"   {status}: {test}")
        
        logger.info("\n📁 Infrastructure Tests:")
        for test in infra_tests:
            if test in self.results:
                status = "✅ PASS" if self.results[test] else "❌ FAIL"
                logger.info(f"   {status}: {test}")
        
        logger.info("=" * 70)
        logger.info(f"📊 OVERALL RESULTS: {passed}/{total} tests passed ({passed/total*100:.1f}%)")
        
        # Critical issues identification
        critical_failures = []
        if not self.results.get('Root Endpoint'):
            critical_failures.append("Root endpoint not responding")
        if not self.results.get('Backend Service Health'):
            critical_failures.append("Backend service health issues")
        if not self.results.get('Firebase Admin SDK'):
            critical_failures.append("Firebase integration problems")
        if not self.results.get('Emergent LLM API Key'):
            critical_failures.append("AI integration not configured")
        
        if critical_failures:
            logger.info("\n⚠️  CRITICAL ISSUES:")
            for issue in critical_failures:
                logger.info(f"   • {issue}")
        else:
            logger.info("\n✅ No critical infrastructure issues detected")
        
        return self.results

def main():
    tester = FocusedBackendTester()
    return tester.run_focused_tests()

if __name__ == "__main__":
    results = main()