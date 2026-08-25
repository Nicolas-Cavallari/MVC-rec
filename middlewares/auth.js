/**
 * Middleware que exige usuário autenticado (sessão via cookie httpOnly).
 * Redireciona para o login caso não haja sessão ativa.
 */
function exigirAutenticacao(req, res, next) {
  if (!req.session || !req.session.usuario) {
    req.flash('erro', 'Você precisa entrar na sua conta para continuar.');
    return res.redirect('/auth/login');
  }
  next();
}

/**
 * Middleware que exige que o usuário autenticado tenha o papel
 * "organizador". Deve ser usado após exigirAutenticacao.
 */
function exigirOrganizador(req, res, next) {
  if (!req.session.usuario || req.session.usuario.papel !== 'organizador') {
    req.flash('erro', 'Apenas organizadores podem acessar esta área.');
    return res.redirect('/eventos');
  }
  next();
}

/**
 * Disponibiliza o usuário logado (ou null) em todas as views,
 * evitando repetição em cada controller.
 */
function injetarUsuarioNasViews(req, res, next) {
  res.locals.usuarioLogado = req.session.usuario || null;
  next();
}

module.exports = { exigirAutenticacao, exigirOrganizador, injetarUsuarioNasViews };
