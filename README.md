# 🎟️ EventHub — Sistema de Gestão de Eventos e Inscrições

Aplicação web **monolítica**, construída em arquitetura **MVC** com Node.js, Express e EJS, para cadastro de eventos acadêmicos/corporativos e controle de inscrições. Organizadores criam e gerenciam eventos; participantes navegam, visualizam detalhes e se inscrevem.

> Projeto desenvolvido como atividade de recuperação trimestral, com foco em boas práticas de arquitetura, segurança e deploy em produção.

---

## 🧱 Arquitetura

Aplicação **server-side rendering**: o Express processa as requisições, consulta o banco MySQL e renderiza as telas com o motor de templates **EJS** — não há API JSON nesta aplicação (esse é o papel do projeto irmão, [HelpDesk API](#)).

```
eventhub-mvc/
├── config/
│   └── db.js              # Pool de conexão MySQL (SSL, Aiven-ready)
├── controllers/
│   ├── AuthController.js
│   ├── EventoController.js
│   └── InscricaoController.js
├── models/
│   ├── UsuarioModel.js
│   ├── EventoModel.js
│   └── InscricaoModel.js
├── routes/
│   ├── authRoutes.js
│   └── eventoRoutes.js
├── middlewares/
│   └── auth.js             # Sessão, papéis (organizador/participante)
├── views/
│   ├── partials/           # header/footer reutilizáveis
│   ├── auth/                # login, cadastro
│   └── eventos/             # listagem, detalhes, formulário, painel...
├── public/css/style.css     # Design system da aplicação
├── server.js                # Bootstrap do Express
└── .env.example
```

---

## ✨ Funcionalidades

- Cadastro e login de usuários com dois papéis: **organizador** e **participante**
- Organizador: criar, editar, remover e listar eventos; ver lista de inscritos
- Participante: buscar/filtrar eventos por categoria e texto, ver detalhes, inscrever-se e cancelar inscrição
- Controle de capacidade máxima de vagas por evento
- Mensagens de feedback (flash messages) para toda ação do usuário
- Interface responsiva, com estados vazios e badges de status

---

## 🔐 Segurança implementada

| Mecanismo | Onde |
|---|---|
| Senhas com hash `bcryptjs` (nunca texto puro) | `AuthController.js` |
| Sessão via cookie `httpOnly: true` | `server.js` (express-session) |
| Prepared Statements em 100% das queries | Todos os `models/*.js` |
| Variáveis sensíveis fora do código (`dotenv`) | `.env` / `config/db.js` |
| Try/catch em todas as rotas assíncronas + handler global de erros | `controllers/*`, `server.js` |
| Conexão MySQL via SSL/TLS (Aiven) | `config/db.js` |

---

## 🚀 Como rodar localmente

### Pré-requisitos
- Node.js 18+
- Uma instância MySQL (local, ou já em nuvem na Aiven)

### Passo a passo

```bash
# 1. Clone o repositório
git clone https://github.com/usuario/eventhub-mvc.git
cd eventhub-mvc

# 2. Instale as dependências
npm install

# 3. Configure as variáveis de ambiente
cp .env.example .env
# edite o .env com os dados do seu banco MySQL

# 4. Rode o schema SQL (schema.sql, na raiz do projeto de recuperação)
#    no MySQL Workbench ou via linha de comando, apontando para o seu servidor

# 5. Inicie a aplicação
npm start
# ou, em desenvolvimento com reload automático:
npm run dev
```

A aplicação sobe em `http://localhost:3000` por padrão.

---

## ⚙️ Variáveis de ambiente

| Variável | Descrição |
|---|---|
| `PORT` | Porta do servidor Express (padrão `3000`) |
| `NODE_ENV` | `development` ou `production` |
| `DB_HOST` | Host do MySQL (ex: `xxxx.aivencloud.com`) |
| `DB_PORT` | Porta do MySQL na Aiven |
| `DB_USER` | Usuário do banco |
| `DB_PASSWORD` | Senha do banco |
| `DB_NAME` | `eventhub_db` |
| `DB_SSL_CA_PATH` | Caminho local do certificado CA baixado da Aiven |
| `SESSION_SECRET` | String aleatória usada para assinar o cookie de sessão |
| `APP_URL` | URL pública da aplicação (informativo) |

Veja o arquivo [`.env.example`](./.env.example) completo.

---

## ☁️ Deploy em produção

| Camada | Serviço | Observação |
|---|---|---|
| Banco de dados | **Aiven (MySQL)** | Baixe o certificado `ca.pem` no painel do serviço e aponte `DB_SSL_CA_PATH` |
| Aplicação (Web Service) | **Render** | Build command: `npm install` · Start command: `npm start` |

**Passos no Render:**
1. Crie um novo *Web Service* apontando para este repositório.
2. Configure as variáveis de ambiente da tabela acima em *Environment*.
3. Faça upload do certificado `ca.pem` da Aiven como *Secret File* e ajuste `DB_SSL_CA_PATH` para o caminho gerado pelo Render.
4. Defina `NODE_ENV=production`.
5. Deploy. Teste a URL pública em uma aba anônima antes da entrega.

---

## 🗄️ Modelo de dados

Tabelas principais (ver `schema.sql` completo na raiz da entrega):

- **usuarios** — organizadores e participantes (`papel` diferencia o tipo)
- **eventos** — eventos criados por organizadores, com data, local, capacidade e status
- **inscricoes** — vínculo N:N entre participantes e eventos (com restrição de unicidade)

---

## 📄 Licença

Projeto acadêmico, desenvolvido para fins de avaliação individual.
