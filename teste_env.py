import os

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

variaveis_obrigatorias = [
    "GEMINI_API_KEY",
    "SUPABASE_URL",
    "SUPABASE_KEY",
]

print("--- Verificando variáveis de ambiente ---")
todas_ok = True

for var in variaveis_obrigatorias:
    valor = os.getenv(var)
    if valor and valor.strip():
        print(f"[OK] {var}: configurada")
    else:
        print(f"[ERRO] {var}: não encontrada ou vazia")
        todas_ok = False

if todas_ok:
    print("\nSucesso! Todas as variáveis obrigatórias estão prontas.")
else:
    print("\nAtenção: Faltam variáveis no arquivo .env ou no ambiente.")
