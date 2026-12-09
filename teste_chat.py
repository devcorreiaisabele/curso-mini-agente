print("INICIANDO TESTE DO NUTRI+")
import requests
import json

url = "http://localhost:8000/chat"

dados = {
    "message": "O que faz o botão Comi esta receita?"
}

resposta = requests.post(url, json=dados)

if resposta.status_code == 200:
    resultado = resposta.json()

    print("Resposta da IA:")
    print(resultado.get("response"))

    print("\nSession ID:")
    print(resultado.get("session_id"))
else:
    print("Erro:", resposta.status_code)
    print(resposta.text)