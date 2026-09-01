const InscricaoModel = require('../models/InscricaoModel');
const EventoModel = require('../models/EventoModel');

const InscricaoController = {
  /**
   * Inscreve o participante logado em um evento, respeitando a
   * capacidade máxima quando configurada (> 0).
   * @async
   * @param {import('express').Request} req - Requisição HTTP; usa req.params.id e req.session.usuario.
   * @param {import('express').Response} res - Resposta HTTP; redireciona conforme o resultado.
   * @returns {Promise<void>} Não retorna valor; encerra a requisição com um redirecionamento.
   * @throws {Error} Repassado ao catch interno; não propaga para o middleware global.
   */
  async inscrever(req, res) {
    try {
      const evento = await EventoModel.buscarPorId(req.params.id);
      if (!evento || evento.status !== 'publicado') {
        req.flash('erro', 'Este evento não está disponível para inscrições.');
        return res.redirect('/eventos');
      }

      if (evento.capacidade_maxima > 0 && evento.total_inscritos >= evento.capacidade_maxima) {
        req.flash('erro', 'Este evento atingiu a capacidade máxima de inscritos.');
        return res.redirect(`/eventos/${evento.id}`);
      }

      await InscricaoModel.criar(evento.id, req.session.usuario.id);
      req.flash('sucesso', 'Inscrição confirmada com sucesso!');
      res.redirect(`/eventos/${evento.id}`);
    } catch (erro) {
      console.error('Erro ao inscrever participante:', erro.message);
      req.flash('erro', 'Não foi possível concluir sua inscrição.');
      res.redirect(`/eventos/${req.params.id}`);
    }
  },

  /**
   * Cancela a inscrição do participante logado em um evento.
   * @async
   * @param {import('express').Request} req - Requisição HTTP; usa req.params.id e req.session.usuario.
   * @param {import('express').Response} res - Resposta HTTP; redireciona conforme o resultado.
   * @returns {Promise<void>} Não retorna valor; encerra a requisição com um redirecionamento.
   * @throws {Error} Repassado ao catch interno; não propaga para o middleware global.
   */
  async cancelar(req, res) {
    try {
      await InscricaoModel.cancelar(req.params.id, req.session.usuario.id);
      req.flash('sucesso', 'Inscrição cancelada.');
      res.redirect(`/eventos/${req.params.id}`);
    } catch (erro) {
      console.error('Erro ao cancelar inscrição:', erro.message);
      req.flash('erro', 'Não foi possível cancelar sua inscrição.');
      res.redirect(`/eventos/${req.params.id}`);
    }
  },

  /**
   * Lista as inscrições do participante logado ("Minhas inscrições").
   * @async
   * @param {import('express').Request} req - Requisição HTTP; usa req.session.usuario.
   * @param {import('express').Response} res - Resposta HTTP; renderiza a view de inscrições.
   * @returns {Promise<void>} Não retorna valor; encerra a requisição renderizando uma view.
   * @throws {Error} Repassado ao catch interno; não propaga para o middleware global.
   */
  async minhasInscricoes(req, res) {
    try {
      const inscricoes = await InscricaoModel.listarPorParticipante(req.session.usuario.id);
      res.render('eventos/minhas-inscricoes', { titulo: 'Minhas inscrições', inscricoes });
    } catch (erro) {
      console.error('Erro ao listar inscrições:', erro.message);
      req.flash('erro', 'Não foi possível carregar suas inscrições.');
      res.render('eventos/minhas-inscricoes', { titulo: 'Minhas inscrições', inscricoes: [] });
    }
  }
};

module.exports = InscricaoController;
