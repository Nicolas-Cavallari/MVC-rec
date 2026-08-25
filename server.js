require('dotenv').config();
const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const methodOverride = require('method-override');
const flash = require('connect-flash');
const path = require('path');

const authRoutes = require('./routes/authRoutes');
const eventoRoutes = require('./routes/eventoRoutes');
const { injetarUsuarioNasViews } = require('./middlewares/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// --- View engine ---
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// --- Middlewares essenciais ---
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(methodOverride('_method')); // permite PUT/DELETE via formulários HTML
app.use(express.static(path.join(__dirname, 'public')));

// --- Sessão via cookie httpOnly (autenticação da Aplicação 1 - MVC) ---
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'segredo_de_desenvolvimento',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true, // impede acesso ao cookie via JavaScript no browser
      secure: process.env.NODE_ENV === 'production', // exige HTTPS em produção
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 4 // 4 horas
    }
  })
);

app.use(flash());

// Disponibiliza mensagens flash e usuário logado em todas as views
app.use((req, res, next) => {
  res.locals.mensagensErro = req.flash('erro');
  res.locals.mensagensSucesso = req.flash('sucesso');
  next();
});
app.use(injetarUsuarioNasViews);

// --- Rotas ---
app.get('/', (req, res) => res.redirect('/eventos'));
app.use('/auth', authRoutes);
app.use('/eventos', eventoRoutes);

// --- 404 ---
app.use((req, res) => {
  res.status(404).render('erro', {
    titulo: 'Página não encontrada',
    codigo: 404,
    mensagem: 'A página que você procura não existe ou foi removida.'
  });
});

// --- Middleware global de tratamento de erros ---
// Garante que stack traces nunca vazem para o usuário em produção.
app.use((err, req, res, next) => {
  console.error('Erro não tratado:', err.stack || err.message);
  const mensagem =
    process.env.NODE_ENV === 'production'
      ? 'Ocorreu um erro interno. Tente novamente mais tarde.'
      : err.message;
  res.status(500).render('erro', { titulo: 'Erro interno', codigo: 500, mensagem });
});

app.listen(PORT, () => {
  console.log(`✅ EventHub rodando na porta ${PORT} (${process.env.NODE_ENV || 'development'})`);
});
