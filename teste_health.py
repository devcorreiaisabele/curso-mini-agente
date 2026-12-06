import sys
import json
import time
import urllib.request
import urllib.error

# Troque pela URL da API no Render quando for testar online.
# Para testar local, use: http://127.0.0.1:8000
BASE_URL = "http://127.0.0.1:8000"

# Você também pode passar a URL pelo terminal:
# python teste_health.py https://sua-api.onrender.com
if len(sys.argv) > 1:
    BASE_URL = sys.argv[1].rstrip("/")

URL = f"{BASE_URL}/health"
# No Render (plano grátis) o servidor pode demorar para "acordar", por isso o timeout é grande
TIMEOUT = 60


def main():
    print(f"Testando GET {URL} ...")
    inicio = time.time()

    try:
        req = urllib.request.Request(URL, method="GET")
        with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
            status = resp.status
            corpo = resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as e:
        print(f"[FALHOU] O servidor respondeu com erro HTTP {e.code}")
        sys.exit(1)
    except urllib.error.URLError as e:
        print(f"[FALHOU] Não consegui conectar ao servidor: {e.reason}")
        sys.exit(1)
    except Exception as e:
        print(f"[FALHOU] Erro inesperado: {e}")
        sys.exit(1)

    tempo = time.time() - inicio
    print(f"Status: {status}")
    print(f"Tempo de resposta: {tempo:.2f}s")

    # Tenta mostrar o JSON formatado; se não for JSON, mostra o texto puro
    try:
        print("Resposta:", json.dumps(json.loads(corpo), indent=2, ensure_ascii=False))
    except ValueError:
        print("Resposta:", corpo)

    if status == 200:
        print("[OK] Servidor online e respondendo!")
    else:
        print(f"[FALHOU] Status inesperado: {status}")
        sys.exit(1)


if __name__ == "__main__":
    main()