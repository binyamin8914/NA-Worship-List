from celery import shared_task
from .ai_utils import enriquecer_cancion_con_ia

@shared_task
def tarea_enriquecer_cancion(cancion_id):
    try:
        enriquecer_cancion_con_ia(cancion_id)
    except Exception as e:
        # log o manejo de errores
        print("Error tarea IA:", e)