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
        
        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(url, json=payload)
                response.raise_for_status()
                data = response.json()
                
                if 'candidates' in data and len(data['candidates']) > 0:
                    return data['candidates'][0]['content']['parts'][0]['text']
                else:
                    raise Exception(f"No response from AI: {data}")
        except httpx.HTTPStatusError as e:
            # Detectar errores de cuota/rate limit
            if e.response.status_code == 429:
                raise Exception("QUOTA_EXCEEDED: Has alcanzado el límite de solicitudes de IA por hoy. Intenta de nuevo mañana.")
            elif e.response.status_code == 403:
                error_data = e.response.json() if e.response.text else {}
                error_msg = str(error_data)
                if 'RESOURCE_EXHAUSTED' in error_msg or 'quota' in error_msg.lower():
                    raise Exception("QUOTA_EXCEEDED: Has alcanzado el límite de solicitudes de IA por hoy. Intenta de nuevo mañana.")
                raise Exception(f"Error de permisos en API de IA: {error_msg}")
            else:
                raise Exception(f"Error en API de IA (código {e.response.status_code}): {e.response.text}")
