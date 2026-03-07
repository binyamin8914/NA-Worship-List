"""
Firebase and Firestore service
"""
import logging
import firebase_admin
from firebase_admin import credentials, firestore
from google.cloud.firestore_v1 import FieldFilter
from config import FIREBASE_SERVICE_ACCOUNT_PATH

logger = logging.getLogger(__name__)

# Initialize Firebase Admin (with protection against multiple initializations)
try:
    firebase_app = firebase_admin.get_app()
except ValueError:
    cred = credentials.Certificate(str(FIREBASE_SERVICE_ACCOUNT_PATH))
    firebase_app = firebase_admin.initialize_app(cred)

# Firestore client
db = firestore.client()

logger.info("✅ Firebase initialized successfully")
