from django import forms
from .models import Cancion, Tema, Ambiente

class FormularioCrearCancion(forms.ModelForm):
    class Meta:
        model = Cancion
        fields = ['titulo', 'artista', 'descripcion', 'ritmo', 'tono', 'temas', 'ambiente', 'lyrics', 'tags', 'youtube_url']
        widgets = {
            'temas': forms.CheckboxSelectMultiple,
            'ambiente': forms.CheckboxSelectMultiple,
            'descripcion': forms.Textarea(attrs={'rows':3}),
            'lyrics': forms.Textarea(attrs={'rows':8}),
        }