
# Clínica Veterinária

![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-000000?logo=flask&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)
![Testes](https://img.shields.io/badge/Testes-187%20aprovados-brightgreen)
![Build](https://img.shields.io/badge/Build-aprovado-brightgreen)
![Lint](https://img.shields.io/badge/Lint-sem%20erros-brightgreen)

## Sobre o projeto

Sistema web de gerenciamento de clínicas veterinárias, desenvolvido como projeto acadêmico do curso de Sistemas para Internet do UNIESP.

O sistema tem como objetivo centralizar e automatizar o gerenciamento de usuários, animais, profissionais veterinários, disponibilidades e consultas, proporcionando maior organização, segurança e eficiência nos processos de atendimento.

A aplicação utiliza uma arquitetura com frontend e backend independentes, integrados por meio de uma API REST, com autenticação JWT, persistência de dados e documentação interativa da API.

## Sumário

- [Funcionalidades](#funcionalidades)
- [Tecnologias utilizadas](#tecnologias-utilizadas)
- [Arquitetura](#arquitetura)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Instalação e execução](#instalação-e-execução)
- [Migrações do banco de dados](#migrações-do-banco-de-dados)
- [Documentação da API](#documentação-da-api)
- [Segurança](#segurança)
- [Testes automatizados](#testes-automatizados)
- [Garantia da qualidade](#garantia-da-qualidade)
- [Melhorias futuras](#melhorias-futuras)
- [Equipe](#equipe)

## Funcionalidades

### Gerenciamento de usuários

- Cadastro de usuários.
- Autenticação por e-mail e senha.
- Consulta de usuários cadastrados.
- Atualização de informações pessoais.
- Exclusão de conta.
- Gerenciamento de sessão.
- Proteção de rotas autenticadas.

### Gerenciamento de pets

- Cadastro de animais.
- Vinculação do animal ao tutor.
- Listagem de pets cadastrados.
- Atualização de informações.
- Exclusão de registros.

### Gerenciamento de veterinários

- Cadastro de profissionais.
- Registro de especialidades.
- Listagem de veterinários.
- Visualização de detalhes.
- Atualização e exclusão de registros.

### Gerenciamento de disponibilidades

- Cadastro de horários de atendimento.
- Configuração de múltiplos períodos no mesmo dia.
- Atualização e exclusão de disponibilidades.
- Validação de sobreposição de horários.
- Verificação de disponibilidade para consultas.

### Gerenciamento de consultas

- Agendamento de consultas veterinárias.
- Vinculação entre pet e veterinário.
- Configuração da duração do atendimento.
- Verificação de disponibilidade.
- Prevenção de conflitos de horários.
- Visualização de detalhes.
- Remarcação de consultas.
- Cancelamento de consultas.
- Gerenciamento do status dos atendimentos.

### Dashboard

- Quantidade real de usuários cadastrados.
- Quantidade real de pets cadastrados.
- Quantidade real de veterinários.
- Quantidade de consultas ativas.
- Exibição das cinco próximas consultas.
- Ordenação cronológica dos atendimentos.
- Integração com os dados reais da API.
- Tratamento de carregamento, erros e ausência de registros.

## Tecnologias utilizadas

### Backend

| Tecnologia | Finalidade |
|---|---|
| Python | Linguagem de programação |
| Flask | Framework web e API REST |
| Flask-SQLAlchemy | Integração com o banco de dados |
| SQLAlchemy | Mapeamento objeto-relacional |
| SQLite | Banco de dados |
| Flask-JWT-Extended | Autenticação e autorização |
| Flask-CORS | Comunicação entre frontend e backend |
| Werkzeug | Utilitários e segurança de senhas |
| PyYAML | Processamento da documentação OpenAPI |
| Swagger UI | Documentação interativa da API |

### Frontend

| Tecnologia | Finalidade |
|---|---|
| React | Desenvolvimento da interface |
| TypeScript | Tipagem estática |
| Material UI | Componentes visuais |
| Axios | Comunicação HTTP com a API |
| React Router | Gerenciamento de rotas |
| Vite | Ambiente de desenvolvimento e build |
| Oxlint | Análise estática do código |

### Testes e versionamento

| Ferramenta | Finalidade |
|---|---|
| Pytest | Testes automatizados |
| Flask Test Client | Testes dos endpoints |
| Swagger UI | Exploração e validação da API |
| Git | Controle de versão |
| GitHub | Colaboração e integração de código |
| Visual Studio Code | Ambiente de desenvolvimento |

## Arquitetura

O sistema utiliza uma arquitetura cliente-servidor, separando a interface gráfica, a lógica da aplicação e a persistência dos dados.

```mermaid
flowchart TD
    A[Usuário] --> B[Frontend - React e TypeScript]
    B -->|HTTP / JSON / JWT| C[API REST - Flask]
    C --> D[Rotas e validações]
    D --> E[Models - SQLAlchemy]
    E --> F[(Banco de dados SQLite)]
    G[Swagger UI] --> C
    H[Pytest] --> C
```

### Backend

O backend é responsável pelo processamento das requisições, autenticação, validação das regras de negócio, gerenciamento dos registros e comunicação com o banco de dados.

As funcionalidades são organizadas em módulos e rotas registradas por meio de Blueprints do Flask.

### Frontend

O frontend é responsável pela interação com os usuários, apresentação dos dados, formulários, navegação, gerenciamento de sessão e consumo dos endpoints da API.

A aplicação utiliza componentes reutilizáveis, serviços HTTP, hooks, contextos e rotas protegidas.

## Estrutura do projeto

Principais arquivos e diretórios:

```text
clinica-veterinaria/
│
├── app.py
├── extensions.py
├── swagger_config.py
├── requirements.txt
├── README.md
│
├── models/
│   ├── __init__.py
│   ├── usuario.py
│   ├── pet.py
│   ├── veterinario.py
│   ├── disponibilidade.py
│   └── consulta.py
│
├── routes/
│   ├── usuarios.py
│   ├── consultas.py
│   └── routes/
│       ├── __init__.py
│       ├── consultas.py
│       ├── disponibilidade.py
│       ├── pets.py
│       └── veterinarios.py
│
├── docs/
│   ├── openapi.yaml
│   ├── usuarios.yaml
│   ├── pets.yaml
│   ├── veterinarios.yaml
│   ├── disponibilidade.yaml
│   └── consultas.yaml
│
├── migrations/
│   ├── 002_remover_crmv_veterinarios.py
│   ├── 003_adicionar_duracao_consultas.py
│   └── 004_permitir_multiplos_periodos.py
│
├── tests/
│   ├── conftest.py
│   ├── test_usuarios.py
│   ├── test_pets.py
│   ├── test_veterinarios.py
│   ├── test_veterinarios_validacoes.py
│   ├── test_disponibilidade.py
│   ├── test_consultas.py
│   ├── test_consultas_duracao.py
│   ├── test_integracao.py
│   └── test_migracao_duracao.py
│
└── frontend/
    ├── public/
    ├── src/
    │   ├── assets/
    │   ├── components/
    │   ├── contexts/
    │   ├── hooks/
    │   ├── layouts/
    │   ├── pages/
    │   ├── routes/
    │   ├── services/
    │   ├── theme/
    │   ├── types/
    │   ├── utils/
    │   ├── App.tsx
    │   └── main.tsx
    ├── .env.example
    ├── package.json
    ├── package-lock.json
    └── vite.config.ts
```

## Instalação e execução

### Pré-requisitos

- Git.
- Python.
- Node.js e npm.
- Terminal ou Visual Studio Code.

Utilize uma versão do Node.js compatível com o Vite 8.

O backend foi validado em ambiente Python 3.13.

### 1. Clonar o repositório

```bash
git clone https://github.com/Eugenia-Guedes/clinica-veterinaria.git
cd clinica-veterinaria
```

### 2. Criar o ambiente virtual

```bash
python -m venv venv
```

Ativação no Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Ativação no Linux ou macOS:

```bash
source venv/bin/activate
```

### 3. Instalar as dependências do backend

```bash
python -m pip install -r requirements.txt
```

### 4. Configurar a autenticação

O backend permite configurar a chave JWT por meio da variável de ambiente `JWT_SECRET_KEY`.

Exemplo no PowerShell:

```powershell
$env:JWT_SECRET_KEY = "substitua-por-uma-chave-secreta-segura"
```

Em ambientes de produção, utilize uma chave forte e exclusiva. Nunca publique chaves reais ou credenciais no repositório.

### 5. Executar o backend

```bash
python app.py
```

O servidor estará disponível, por padrão, em:

http://127.0.0.1:5000

### 6. Instalar as dependências do frontend

Abra outro terminal na raiz do projeto:

```bash
cd frontend
npm ci
```

### 7. Configurar o frontend

Consulte o arquivo `frontend/.env.example` para configurar o endereço da API, caso seja necessário utilizar um endereço diferente do padrão.

### 8. Executar o frontend

```bash
npm run dev
```

A interface estará disponível, por padrão, em:

http://localhost:5173

Mantenha o backend e o frontend em execução simultaneamente.

## Migrações do banco de dados

O projeto utiliza SQLite como banco de dados padrão.

Em uma instalação nova, as tabelas são criadas pelo SQLAlchemy durante a inicialização da aplicação.

Para bancos de dados existentes, foram desenvolvidos scripts de migração responsáveis pela atualização da estrutura das tabelas.

| Migração | Finalidade |
|---|---|
| 002 | Remover o campo CRMV da estrutura de veterinários |
| 003 | Adicionar a duração das consultas |
| 004 | Permitir múltiplos períodos de disponibilidade no mesmo dia |

### Executar migrações

Para bancos antigos que necessitem dessas atualizações, interrompa o backend e execute, na raiz do projeto:

```bash
python migrations/002_remover_crmv_veterinarios.py --banco instance/clinica.db
```

```bash
python migrations/003_adicionar_duracao_consultas.py --banco instance/clinica.db
```

```bash
python migrations/004_permitir_multiplos_periodos.py --banco instance/clinica.db
```

Execute somente as migrações aplicáveis à estrutura do banco existente.

Os scripts incluem mecanismos de backup e verificações de integridade.

**Importante:** a criação automática das tabelas pelo SQLAlchemy não atualiza automaticamente a estrutura de tabelas existentes. Realize um backup antes de qualquer migração.

## Documentação da API

A API REST possui documentação interativa desenvolvida com OpenAPI e Swagger UI.

Com o backend em execução, acesse:

### Swagger UI

http://127.0.0.1:5000/docs/

### Especificação OpenAPI

http://127.0.0.1:5000/docs/openapi.json

### Principais endpoints

| Endpoint | Finalidade |
|---|---|
| `/usuarios` | Gerenciamento de usuários |
| `/login` | Autenticação |
| `/pets` | Gerenciamento de animais |
| `/veterinarios` | Gerenciamento de profissionais |
| `/disponibilidade` | Gerenciamento de horários |
| `/disponibilidade/verificar` | Verificação de disponibilidade |
| `/consultas` | Gerenciamento de consultas |
| `/consultas/{id}/remarcar` | Remarcação de consulta |
| `/consultas/{id}/cancelar` | Cancelamento de consulta |

Consulte o Swagger para verificar os métodos HTTP, parâmetros, formatos de requisição e respostas de cada endpoint.

## Segurança

O sistema implementa mecanismos de segurança e controle de acesso, incluindo:

- Autenticação baseada em JSON Web Token (JWT).
- Armazenamento de senhas utilizando hash.
- Validação dos dados recebidos.
- Proteção de endpoints autenticados.
- Controle de permissões em operações de usuários.
- Proteção de rotas no frontend.
- Gerenciamento de sessão.
- Tratamento de tokens inválidos ou expirados.

As requisições autenticadas utilizam o cabeçalho:

```http
Authorization: Bearer <token>
```

Esses mecanismos não substituem uma auditoria completa de segurança.

## Testes automatizados

Os testes automatizados foram desenvolvidos utilizando Pytest e Flask Test Client.

A suíte contempla cenários positivos e negativos, validações de regras de negócio, autenticação, integração entre módulos e integridade dos dados.

### Executar todos os testes

Na raiz do projeto, com o ambiente virtual ativado:

```bash
python -m pytest -q
```

### Executar testes detalhados

```bash
python -m pytest -v
```

### Executar testes por módulo

```bash
python -m pytest tests/test_usuarios.py -v
```

```bash
python -m pytest tests/test_pets.py -v
```

```bash
python -m pytest tests/test_veterinarios.py -v
```

```bash
python -m pytest tests/test_disponibilidade.py -v
```

```bash
python -m pytest tests/test_consultas.py -v
```

### Módulos contemplados

- Cadastro e autenticação de usuários.
- Permissões de acesso.
- Gerenciamento de pets.
- Gerenciamento de veterinários.
- Validação de disponibilidades.
- Agendamento e duração de consultas.
- Conflitos de horários.
- Remarcação e cancelamento.
- Integração entre módulos.
- Migração da duração das consultas.

## Garantia da qualidade

O projeto passou por um ciclo de testes automatizados, testes funcionais manuais, análise estática, compilação, identificação de defeitos, correções e testes de regressão.

### Estratégias de teste

- Testes funcionais.
- Testes automatizados de API.
- Testes de integração.
- Testes de regressão.
- Testes de caixa-preta.
- Cenários positivos e negativos.
- Particionamento de equivalência.
- Análise de valores-limite.
- Validação de regras de negócio.
- Verificação de autenticação e permissões.
- Verificação da integridade dos dados.

### Resultados finais

Resultados registrados no ciclo de validação de dezembro de 2026:

| Indicador | Resultado |
|---|---:|
| Testes automatizados aprovados | 187/187 |
| Testes funcionais manuais aprovados | 30/30 |
| Total de casos aprovados | 217 |
| Taxa de aprovação após retestes | 100% |
| Defeitos identificados | 3 |
| Defeitos corrigidos e retestados | 3 |
| Arquivos analisados pelo Oxlint | 48 |
| Regras de análise estática | 116 |
| Erros de lint | 0 |
| Avisos de lint | 0 |
| Build do frontend | Aprovado |

A taxa de aprovação representa os casos executados após as correções e não corresponde ao percentual de cobertura de código.

### Registro de defeitos

| ID | Defeito | Correção | Status |
|---|---|---|---|
| BUG-001 | Erro na exclusão de pets | Atualização do banco pela migração 003 | Resolvido |
| BUG-002 | Erro no cadastro de veterinários | Atualização do banco pela migração 002 | Resolvido |
| BUG-003 | Dashboard apresentando dados fictícios | Integração com os endpoints da API | Resolvido |

Os três defeitos foram submetidos a retestes funcionais após suas respectivas correções.

A correção do dashboard foi desenvolvida em uma branch específica, revisada, validada e integrada à branch principal por meio de Pull Request.

### Análise estática do frontend

```bash
cd frontend
npm run lint
```

Resultado registrado:

```text
Found 0 warnings and 0 errors.
```

### Build de produção

```bash
cd frontend
npm run build
```

A compilação com TypeScript e Vite foi concluída com sucesso.

Permanece um aviso relacionado ao tamanho do bundle JavaScript, registrado como oportunidade de otimização futura.

### Fluxo de garantia da qualidade

```mermaid
flowchart TD
    A[Planejamento dos testes] --> B[Execução dos testes]
    B --> C{Defeito identificado?}
    C -->|Sim| D[Registro e análise do defeito]
    D --> E[Correção]
    E --> F[Reteste e regressão]
    F --> C
    C -->|Não| G[Validação dos resultados]
    G --> H[Integração e documentação]
```

## Versionamento e colaboração

O desenvolvimento foi realizado utilizando Git e GitHub, permitindo a organização das funcionalidades, colaboração entre os integrantes e integração das alterações.

O fluxo de trabalho contempla:

- Criação de branches por funcionalidade.
- Commits para registro das alterações.
- Branches específicas para correções.
- Pull Requests.
- Resolução de conflitos.
- Integração à branch principal.
- Testes de regressão após alterações.

## Melhorias futuras

- Implementação de testes automatizados de interface.
- Implementação de testes end-to-end.
- Medição de cobertura de código.
- Testes de carga, desempenho e estresse.
- Testes específicos de segurança.
- Avaliação de acessibilidade e usabilidade.
- Otimização do bundle JavaScript com code splitting.
- Aprimoramento das mensagens de erro.
- Validação específica dos estados de falha da API.
- Automatização das migrações do banco de dados.
- Implementação de pipelines de integração contínua (CI/CD).

## Equipe

Projeto acadêmico desenvolvido pelos estudantes do curso de Sistemas para Internet do UNIESP.

**Instituição:** UNIESP

**Curso:** Sistemas para Internet

**Ano:** 2026

**Integrantes:**

Eugenia Guedes
Pedro Abner
Gabriel Costa
Luanny Feliciano
Lucas Rocha

**Disciplina:**

Qualidade de Software

**Professor(a):**

Ravel Vasconcelos
---

Projeto desenvolvido para fins acadêmicos, aplicando conhecimentos de desenvolvimento web, arquitetura de software, banco de dados, segurança, testes e garantia da qualidade.
