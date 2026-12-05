"""Teste comparativo VoxCPM2 (demo pública no Hugging Face) vs Gemini TTS.
Gera as mesmas falas do apresentador e do chefão usando Voice Design (sem clonar ninguém).
Uso: python identidade-auditiva-projeto/testar-voxcpm.py
"""
import os
import shutil
from gradio_client import Client

OUT = os.path.join(os.path.dirname(__file__), "vozes-teste-voxcpm")
os.makedirs(OUT, exist_ok=True)

TESTES = [
    {
        "id": "voxcpm-apresentador",
        "control": "Brazilian Portuguese male TV variety show host, explosive energy, loud, joyful, smiling, fast rhythm, exaggerated emphasis, teasing the audience",
        "text": "Ô loco, galera! Atenção no estúdio! Quem sabe faz ao vivo! Valendo pontos na tela: qual país tem mais fusos horários no mundo? Vaaalendo!",
    },
    {
        "id": "voxcpm-chefao",
        "control": "Extremely deep, raspy, theatrical cartoon villain voice, wrestling announcer style, slow and menacing, comedic",
        "text": "Atenção, mortais do auditório! O chão treme! A Coruja Roxa invadiu o palco... e ninguém vai escapar da lição de hoje! Muahahaha!",
    },
    {
        "id": "voxcpm-coruja",
        "control": "Sweet cute young female voice, but passive-aggressive and quietly threatening, like a psychotic app mascot",
        "text": "Oi, sumido! Vi que você pulou sua lição de hoje... que triste, né? Agora responde em outro idioma... ou sua ofensiva já era!",
    },
]

client = Client("openbmb/VoxCPM-Demo")
for t in TESTES:
    try:
        path = client.predict(
            text_input=t["text"],
            control_instruction=t["control"],
            reference_wav_path_input=None,
            use_prompt_text=False,
            prompt_text_input="",
            cfg_value_input=2.0,
            do_normalize=False,
            denoise=False,
            api_name="/generate",
        )
        ext = os.path.splitext(path)[1] or ".wav"
        dest = os.path.join(OUT, t["id"] + ext)
        shutil.copy(path, dest)
        print("OK", dest)
    except Exception as e:
        print("ERRO", t["id"], e)
