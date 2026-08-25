const bcrypt = require('bcryptjs');
const UsuarioModel = require('../models/UsuarioModel');

const AuthController = {
  /**
   * Renderiza a tela de login.
   * @param {import('express').Request} req
   * @param {import('express').Response} res
   */
  telaLogin(req, res) {
    res.render('auth/login', { titulo: 'Entrar' });
  },

  /**
   * Renderiza a tela de cadastro.
   * @param {import('express').Request} req
   * @param {import('express').Response} res
   */
  telaCadastro(req, res) {
    res.render('auth/cadastro', { titulo: 'Criar conta' });
  },

  /**
   * Processa o cadastro de um novo usuário, com senha protegida por hash.
   * @async
   * @param {import('express').Request} req
   * @param {import('express').Response} res
   * @returns {Promise<void>}
   * @throws {Error} Propaga erro inesperado ao middleware global.
   */
  async cadastrar(req, res) {
    try {
      const { nome, email, senha, papel } = req.body;

      if (!nome || !email || !senha) {
        req.flash('erro', 'Preencha todos os campos obrigatórios.');
        return res.redirect('/auth/cadastro');
      }

      const existente = await UsuarioModel.buscarPorEmail(email.trim().toLowerCase());
      if (existente) {
        req.flash('erro', 'Este e-mail já está cadastrado.');
        return res.redirect('/auth/cadastro');
      }

      const senhaHash = await bcrypt.hash(senha, 10);
      const papelValido = papel === 'organizador' ? 'organizador' : 'participante';

      const id = await UsuarioModel.criar({
        nome: nome.trim(),
        email: email.trim().toLowerCase(),
        senhaHash,
        papel: papelValido
      });

      req.session.usuario = { id, nome, email, papel: papelValido };
      req.flash('sucesso', 'Conta criada com sucesso! Bem-vindo(a).');
      res.redirect('/eventos');
    } catch (erro) {
      console.error('Erro ao cadastrar usuário:', erro.message);
      req.flash('erro', 'Não foi possível concluir o cadastro. Tente novamente.');
      res.redirect('/auth/cadastro');
    }
  },

  /**
   * Processa o login, validando e-mail e senha (hash bcrypt).
   * @async
   * @param {import('express').Request} req
   * @param {import('express').Response} res
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async login(req, res) {
    try {
      const { email, senha } = req.body;
      const usuario = await UsuarioModel.buscarPorEmail((email || '').trim().toLowerCase());

      if (!usuario) {
        req.flash('erro', 'E-mail ou senha inválidos.');
        return res.redirect('/auth/login');
      }

      const senhaConfere = await bcrypt.compare(senha || '', usuario.senha_hash);
      if (!senhaConfere) {
        req.flash('erro', 'E-mail ou senha inválidos.');
        return res.redirect('/auth/login');
      }

      req.session.usuario = {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        papel: usuario.papel
      };

      req.flash('sucesso', `Bem-vindo(a) de volta, ${usuario.nome}!`);
      res.redirect('/eventos');
    } catch (erro) {
      console.error('Erro ao efetuar login:', erro.message);
      req.flash('erro', 'Não foi possível entrar. Tente novamente.');
      res.redirect('/auth/login');
    }
  },

  /**
   * Encerra a sessão do usuário (logout).
   * @param {import('express').Request} req
   * @param {import('express').Response} res
   */
  logout(req, res) {
    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      res.redirect('/auth/login');
    });
  }
};

module.exports = AuthController;
