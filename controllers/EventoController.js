const EventoModel = require('../models/EventoModel');
const InscricaoModel = require('../models/InscricaoModel');

const EventoController = {
  /**
   * Lista os eventos publicados, com filtros opcionais por categoria/busca.
   * @async
   * @param {import('express').Request} req
   * @param {import('express').Response} res
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async listar(req, res) {
    try {
      const { categoria, busca } = req.query;
      const [eventos, categorias] = await Promise.all([
        EventoModel.listarPublicados({ categoria, busca }),
        EventoModel.listarCategorias()
      ]);

      res.render('eventos/listar', {
        titulo: 'Eventos disponíveis',
        eventos,
        categorias,
        filtroCategoria: categoria || '',
        filtroBusca: busca || ''
      });
    } catch (erro) {
      console.error('Erro ao listar eventos:', erro.message);
      req.flash('erro', 'Não foi possível carregar os eventos.');
      res.render('eventos/listar', {
        titulo: 'Eventos disponíveis',
        eventos: [],
        categorias: [],
        filtroCategoria: '',
        filtroBusca: ''
      });
    }
  },

  /**
   * Exibe os detalhes de um evento e verifica se o usuário logado
   * já está inscrito.
   * @async
   * @param {import('express').Request} req
   * @param {import('express').Response} res
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async detalhes(req, res) {
    try {
      const evento = await EventoModel.buscarPorId(req.params.id);
      if (!evento) {
        req.flash('erro', 'Evento não encontrado.');
        return res.redirect('/eventos');
      }

      let jaInscrito = false;
      if (req.session.usuario) {
        const inscricao = await InscricaoModel.buscar(evento.id, req.session.usuario.id);
        jaInscrito = !!inscricao;
      }

      res.render('eventos/detalhes', { titulo: evento.titulo, evento, jaInscrito });
    } catch (erro) {
      console.error('Erro ao exibir evento:', erro.message);
      req.flash('erro', 'Não foi possível carregar este evento.');
      res.redirect('/eventos');
    }
  },

  /**
   * Painel do organizador: lista os eventos criados por ele.
   * @async
   * @param {import('express').Request} req
   * @param {import('express').Response} res
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async painel(req, res) {
    try {
      const eventos = await EventoModel.listarPorOrganizador(req.session.usuario.id);
      res.render('eventos/painel', { titulo: 'Meu painel', eventos });
    } catch (erro) {
      console.error('Erro ao carregar painel:', erro.message);
      req.flash('erro', 'Não foi possível carregar seu painel.');
      res.render('eventos/painel', { titulo: 'Meu painel', eventos: [] });
    }
  },

  /**
   * Renderiza o formulário de criação de evento.
   * @param {import('express').Request} req - Requisição HTTP.
   * @param {import('express').Response} res - Resposta HTTP; renderiza o formulário vazio.
   * @returns {void} Não retorna valor; encerra a requisição renderizando uma view.
   */
  telaCriar(req, res) {
    res.render('eventos/form', { titulo: 'Novo evento', evento: null });
  },

  /**
   * Renderiza o formulário de edição, garantindo que o evento pertença
   * ao organizador logado.
   * @async
   * @param {import('express').Request} req - Requisição HTTP; usa req.params.id e req.session.usuario.
   * @param {import('express').Response} res - Resposta HTTP; renderiza o formulário preenchido.
   * @returns {Promise<void>} Não retorna valor; encerra a requisição renderizando uma view ou redirecionando.
   * @throws {Error} Repassado ao catch interno; não propaga para o middleware global.
   */
  async telaEditar(req, res) {
    try {
      const evento = await EventoModel.buscarPorId(req.params.id);
      if (!evento || evento.organizador_id !== req.session.usuario.id) {
        req.flash('erro', 'Evento não encontrado ou sem permissão.');
        return res.redirect('/eventos/painel');
      }
      res.render('eventos/form', { titulo: 'Editar evento', evento });
    } catch (erro) {
      console.error('Erro ao carregar edição:', erro.message);
      req.flash('erro', 'Não foi possível carregar o evento para edição.');
      res.redirect('/eventos/painel');
    }
  },

  /**
   * Cria um novo evento vinculado ao organizador logado.
   * @async
   * @param {import('express').Request} req - Requisição HTTP; usa req.body e req.session.usuario.
   * @param {import('express').Response} res - Resposta HTTP; redireciona para o evento criado.
   * @returns {Promise<void>} Não retorna valor; encerra a requisição com um redirecionamento.
   * @throws {Error} Repassado ao catch interno; não propaga para o middleware global.
   */
  async criar(req, res) {
    try {
      const dados = { ...req.body, organizador_id: req.session.usuario.id };
      const id = await EventoModel.criar(dados);
      req.flash('sucesso', 'Evento criado com sucesso!');
      res.redirect(`/eventos/${id}`);
    } catch (erro) {
      console.error('Erro ao criar evento:', erro.message);
      req.flash('erro', 'Não foi possível criar o evento. Verifique os dados informados.');
      res.redirect('/eventos/novo');
    }
  },

  /**
   * Atualiza um evento existente do organizador logado.
   * @async
   * @param {import('express').Request} req - Requisição HTTP; usa req.params.id, req.body e req.session.usuario.
   * @param {import('express').Response} res - Resposta HTTP; redireciona conforme o resultado.
   * @returns {Promise<void>} Não retorna valor; encerra a requisição com um redirecionamento.
   * @throws {Error} Repassado ao catch interno; não propaga para o middleware global.
   */
  async atualizar(req, res) {
    try {
      const alterado = await EventoModel.atualizar(
        req.params.id,
        req.session.usuario.id,
        req.body
      );
      if (!alterado) {
        req.flash('erro', 'Evento não encontrado ou sem permissão para editar.');
        return res.redirect('/eventos/painel');
      }
      req.flash('sucesso', 'Evento atualizado com sucesso!');
      res.redirect(`/eventos/${req.params.id}`);
    } catch (erro) {
      console.error('Erro ao atualizar evento:', erro.message);
      req.flash('erro', 'Não foi possível atualizar o evento.');
      res.redirect(`/eventos/${req.params.id}/editar`);
    }
  },

  /**
   * Remove um evento do organizador logado.
   * @async
   * @param {import('express').Request} req - Requisição HTTP; usa req.params.id e req.session.usuario.
   * @param {import('express').Response} res - Resposta HTTP; redireciona para o painel.
   * @returns {Promise<void>} Não retorna valor; encerra a requisição com um redirecionamento.
   * @throws {Error} Repassado ao catch interno; não propaga para o middleware global.
   */
  async remover(req, res) {
    try {
      await EventoModel.remover(req.params.id, req.session.usuario.id);
      req.flash('sucesso', 'Evento removido.');
      res.redirect('/eventos/painel');
    } catch (erro) {
      console.error('Erro ao remover evento:', erro.message);
      req.flash('erro', 'Não foi possível remover o evento.');
      res.redirect('/eventos/painel');
    }
  },

  /**
   * Lista os participantes inscritos em um evento do organizador logado.
   * @async
   * @param {import('express').Request} req - Requisição HTTP; usa req.params.id e req.session.usuario.
   * @param {import('express').Response} res - Resposta HTTP; renderiza a lista de inscritos.
   * @returns {Promise<void>} Não retorna valor; encerra a requisição renderizando uma view ou redirecionando.
   * @throws {Error} Repassado ao catch interno; não propaga para o middleware global.
   */
  async inscritos(req, res) {
    try {
      const evento = await EventoModel.buscarPorId(req.params.id);
      if (!evento || evento.organizador_id !== req.session.usuario.id) {
        req.flash('erro', 'Evento não encontrado ou sem permissão.');
        return res.redirect('/eventos/painel');
      }
      const participantes = await InscricaoModel.listarPorEvento(evento.id);
      res.render('eventos/inscritos', { titulo: `Inscritos - ${evento.titulo}`, evento, participantes });
    } catch (erro) {
      console.error('Erro ao listar inscritos:', erro.message);
      req.flash('erro', 'Não foi possível carregar a lista de inscritos.');
      res.redirect('/eventos/painel');
    }
  }
};

module.exports = EventoController;
