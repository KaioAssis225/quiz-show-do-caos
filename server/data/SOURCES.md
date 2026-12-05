# Fontes de Dados e Bases de Perguntas de Trivia (SOURCES.md)

Este documento cataloga as bases de dados e APIs públicas mapeadas e baixadas pelo agente de pesquisa (**Scout**) para alimentar o jogo de trivia multiplayer em Português (PT-BR).

Todos os dados brutos e amostras estruturadas foram salvos no diretório [`server/data/raw_sources/`](file:///c:/Users/koian/OneDrive/Desktop/VIckKaio/server/data/raw_sources/).

---

## 1. Fontes em Português (PT-BR)

### 1.1. Show do Milhão (felipecsl)
- **Repositório**: [felipecsl/show-do-milhao](https://github.com/felipecsl/show-do-milhao)
- **Licença**: MIT
- **Idioma**: Português (PT-BR)
- **Total de Perguntas**: 300 perguntas (100 Fáceis, 100 Médias, 100 Difíceis).
- **Conteúdo**: Perguntas clássicas de conhecimentos gerais do programa Show do Milhão (cultura geral, história do Brasil, geografia, biologia, artes, entretenimento).
- **Arquivos baixados**:
  - `server/data/raw_sources/felipecsl_show_do_milhao_raw.txt`: Arquivo original formatado com seções `### Fácil`, `### Médio`, `### Difícil` e `### Answers`.
  - `server/data/raw_sources/felipecsl_show_do_milhao_parsed.json`: Versão estruturada em JSON contendo `question`, `options` (4 alternativas), `difficulty` (`facil`, `medio`, `dificil`), `answerIndex` (0 a 3) e `answer` (texto da resposta correta).

### 1.2. Show do Milhão (LzGuimaraes)
- **Repositório**: [LzGuimaraes/Show-do-Milhao](https://github.com/LzGuimaraes/Show-do-Milhao)
- **Licença**: Open Source (Sem licença restritiva declarada / projeto público)
- **Idioma**: Português (PT-BR)
- **Total de Perguntas**: 49 perguntas estruturadas em JSON com 4 níveis de dificuldade.
- **Conteúdo**: Conhecimentos gerais do Brasil e mundo.
- **Arquivo baixado**:
  - `server/data/raw_sources/lzguimaraes_show_do_milhao.json`

### 1.3. Jogo do Milhão Sibugator (AndressAndrade - UFBA)
- **Repositório**: [AndressAndrade/ufba-java-jogodomilhaosibugator](https://github.com/AndressAndrade/ufba-java-jogodomilhaosibugator)
- **Licença**: Acadêmica / Open Source (UFBA POO)
- **Idioma**: Português (PT-BR)
- **Total de Perguntas**: 110 perguntas.
- **Conteúdo**: Cultura pop, filmes, séries, jogos, conhecimentos gerais.
- **Formato**: CSV (`Nivel`, `Pergunta`, `Resposta1`, `Resposta2`, `Resposta3`, `Resposta4`, `RespostaCerta`, `Valor`, `Numeracao`).
- **Arquivo baixado**:
  - `server/data/raw_sources/andress_show_do_milhao.csv`

---

## 2. APIs Públicas Globais de Trivia

### 2.1. Open Trivia Database (OpenTDB)
- **Website / Endpoint**: `https://opentdb.com/api.php`
- **Licença**: Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)
- **Idioma principal**: Inglês (EN) (pode ser traduzido via rotinas de ingestão)
- **Total de Perguntas no banco**: Mais de 4.000 perguntas categorizadas por tema (Ciências, História, Geografia, Esportes, Filmes, Música, etc.) e dificuldade (easy, medium, hard).
- **Amostra baixada**:
  - `server/data/raw_sources/opentdb_sample_50.json` (50 perguntas completas com categoria, dificuldade, pergunta, `correct_answer` e `incorrect_answers`).

### 2.2. The Trivia API
- **Website / Endpoint**: `https://the-trivia-api.com/v2/questions`
- **Licença**: Gratuita para uso educacional e open source
- **Idioma principal**: Inglês (EN)
- **Total de Perguntas no banco**: Mais de 10.000 perguntas com tags detalhadas e categorias.
- **Amostra baixada**:
  - `server/data/raw_sources/the_trivia_api_sample_50.json` (50 perguntas completas com tags, categorias e alternativas).

---

## 3. Resumo dos Arquivos em `server/data/raw_sources/`

| Arquivo | Formato | Quantidade | Idioma | Fonte Principal |
| :--- | :---: | :---: | :---: | :--- |
| `felipecsl_show_do_milhao_parsed.json` | JSON | 300 | PT-BR | GitHub `felipecsl/show-do-milhao` |
| `felipecsl_show_do_milhao_raw.txt` | TXT | 300 | PT-BR | GitHub `felipecsl/show-do-milhao` |
| `lzguimaraes_show_do_milhao.json` | JSON | 49 | PT-BR | GitHub `LzGuimaraes/Show-do-Milhao` |
| `andress_show_do_milhao.csv` | CSV | 110 | PT-BR | GitHub `AndressAndrade/ufba-java-jogodomilhaosibugator` |
| `opentdb_sample_50.json` | JSON | 50 | EN | Open Trivia DB API |
| `the_trivia_api_sample_50.json` | JSON | 50 | EN | The Trivia API |

**Total de perguntas PT-BR prontas para uso/mapeamento**: 459 perguntas catalogadas.
