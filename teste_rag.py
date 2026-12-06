import importlib.util
import os
import chromadb

# Garante variáveis mínimas para o 04_agente_nutri.py importar sem erro em ambiente de teste
os.environ.setdefault("GEMINI_API_KEY", "chave-teste-local")
os.environ.setdefault("SUPABASE_URL", "https://exemplo-teste.supabase.co")
os.environ.setdefault("SUPABASE_KEY", "chave-supabase-teste")


def _carregar_agente_nutri():
    caminho_arquivo = os.path.join(os.path.dirname(os.path.abspath(__file__)), "04_agente_nutri.py")
    spec = importlib.util.spec_from_file_location("agente_nutri", caminho_arquivo)
    modulo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(modulo)
    return modulo


agente = _carregar_agente_nutri()


def test_banco_vetorial_existe_e_tem_documentos():
    assert os.path.isdir(agente.CAMINHO_BANCO), (
        f"Pasta do banco vetorial não encontrada: {agente.CAMINHO_BANCO}"
    )

    cliente_chroma = chromadb.PersistentClient(path=agente.CAMINHO_BANCO)
    colecao = cliente_chroma.get_collection(agente.NOME_COLECAO)

    total = colecao.count()
    assert total > 0, "A coleção do FAQ está vazia."


def test_consultar_manual_app_retorna_trechos_relevantes():
    pergunta = "Como funciona o cadastro e login no app Nutri?"
    resultado = agente.consultar_manual_app(pergunta)

    assert isinstance(resultado, dict)
    assert "erro" not in resultado, f"Erro inesperado: {resultado.get('erro')}"
    assert "trechos" in resultado
    assert isinstance(resultado["trechos"], list)
    assert len(resultado["trechos"]) > 0

    texto_unido = " ".join(str(t) for t in resultado["trechos"]).strip()
    assert len(texto_unido) > 0


def test_consultar_manual_app_varias_duvidas_do_app():
    perguntas = [
        "Como registrar peso ou acompanhar metas?",
        "Como funciona o vínculo com nutricionista?",
        "Como ativar lembretes de refeições?",
    ]

    for pergunta in perguntas:
        resultado = agente.consultar_manual_app(pergunta)
        assert "erro" not in resultado, f"Falha na pergunta '{pergunta}': {resultado.get('erro')}"
        assert resultado.get("trechos") and len(resultado["trechos"]) > 0


if __name__ == "__main__":
    test_banco_vetorial_existe_e_tem_documentos()
    test_consultar_manual_app_retorna_trechos_relevantes()
    test_consultar_manual_app_varias_duvidas_do_app()
    print("Todos os testes de RAG passaram com sucesso!")