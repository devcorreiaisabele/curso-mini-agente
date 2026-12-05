# Nutri+ · Agente de IA com RAG

A **Nutri** é a assistente virtual do app Nutri+. Ela responde sobre:

- **Receitas** cadastradas no app (banco Supabase), incluindo filtro por alergia e restrição alimentar.
- **Funcionamento do app** (login, cadastro, botão "Comi esta receita", gasto energético, lembretes, dashboard, painel do nutricionista), a partir do FAQ em PDF.

Perguntas fora desse escopo são recusadas com educação.

## Como funciona

```
faq_projeto.pdf ──► 01_gerar_banco_vetorial.py ──► banco_vetorial_faq (ChromaDB)
                                                         │
Supabase (tabela "receita") ───────┐                     │
                                   ▼                     ▼
                         04_agente_nutri.py  (Gemini + 4 ferramentas)
                                   │
                                   ▼
                      api.py (FastAPI, POST /chat)
```

| Arquivo | Função |
|---|---|
| `01_gerar_banco_vetorial.py` | Lê o PDF, divide em chunks (450 caracteres, overlap de 80) e salva no ChromaDB (`faq_colecao`, distância cosseno). Faz um teste de busca semântica no final. |
| `04_agente_nutri.py` | Agente Nutri: prompt do sistema (`SYSTEM`), regras de escopo, alergia e saúde, e as ferramentas `buscar_receitas`, `listar_receitas`, `receitas_sem` (Supabase) e `consultar_manual_app` (RAG no FAQ). Também roda como chat no terminal. |
| `api.py` | API FastAPI que expõe o agente em `POST /chat`, com uma conversa por `session_id`. |
| `faq_projeto.pdf` | Base de conhecimento sobre o funcionamento do app. |
| `.env.example` | Modelo das variáveis de ambiente. |

## Pré-requisitos

- Python 3.10 ou superior
- Chave da API do Gemini
- Projeto Supabase com a tabela `receita` (colunas: `titulo`, `ingredientes`, `modo_preparo`, `calorias`, `proteinas`, `carbos`, `gorduras`, `tempo_preparo_minutos`, `tags`, `observacoes_nutri`)

## Instalação

```bash
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

pip install -r requirements.txt
```

Copie o modelo de variáveis e preencha com as suas chaves:

```bash
# Windows:
copy .env.example .env
# Linux/macOS:
cp .env.example .env
```

| Variável | Descrição |
|---|---|
| `GEMINI_API_KEY` | Chave da API do Google Gemini |
| `SUPABASE_URL` | URL do projeto Supabase |
| `SUPABASE_KEY` | Chave do Supabase |
| `GEMINI_CHAT_MODEL` | Opcional. Padrão: `gemini-flash-lite-latest` |

## Uso

**1. Gerar o banco vetorial do FAQ** (rode de novo sempre que trocar o PDF; se o PDF novo for menor, apague antes a pasta `banco_vetorial_faq`):

```bash
python 01_gerar_banco_vetorial.py
```

**2. Conversar com a Nutri no terminal:**

```bash
python 04_agente_nutri.py
```

**3. Subir a API:**

```bash
uvicorn api:app --reload
```

Exemplo de chamada:

```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"mensagem": "O que faz o botão Comi esta receita?"}'
```

A resposta traz `session_id`, `resposta` e `erro`. Envie o mesmo `session_id` nas próximas mensagens para manter o contexto. Outros endpoints: `GET /health` e `DELETE /chat/{session_id}`.

## Exemplos de perguntas

- **FAQ (RAG):** "O que faz o botão Comi esta receita?", "Como o app calcula meu gasto energético?"
- **Receitas (Supabase):** "Tem alguma receita com frango?", "Tenho alergia a camarão, que receitas posso fazer?"
- **Fora do escopo:** "Qual a capital da França?" (recusa educada)

## Segurança

- O arquivo `.env` contém chaves secretas e **não deve ser versionado**. Use apenas o `.env.example` no repositório.
- A agente não dá diagnóstico nem prescreve dietas, e sempre avisa para conferir o rótulo e falar com o nutricionista em casos de alergia.
