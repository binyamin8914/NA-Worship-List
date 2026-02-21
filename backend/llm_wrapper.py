"""Wrapper simple para reemplazar emergentintegrations"""
import os
import httpx
import json

class UserMessage:
    def __init__(self, text):
        self.text = text

class LlmChat:
    def __init__(self, api_key, session_id=None, system_message=None):
        self.api_key = api_key
        self.system_message = system_message
        self.model_name = 'gemini-2.5-flash'  # Modelo disponible y rápido

    def with_model(self, provider, model_name):
        # Ignorar el provider y model_name, siempre usar gemini-1.5-pro-latest
        return self

    async def send_message(self, message):
        prompt = message.text
        if self.system_message:
            prompt = f"{self.system_message}\n\n{prompt}"
        
        # Usar API REST directamente (más confiable)
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model_name}:generateContent?key={self.api_key}"
        
        payload = {
            "contents": [{
                "parts": [{"text": prompt}]
            }]
        }
        
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(url, json=payload)
            response.raise_for_status()
            data = response.json()
            
            if 'candidates' in data and len(data['candidates']) > 0:
                return data['candidates'][0]['content']['parts'][0]['text']
            else:
                raise Exception(f"No response from AI: {data}")
