const express = require('express');
const router = express.Router();
const EventoController = require('../controllers/EventoController');
const InscricaoController = require('../controllers/InscricaoController');
const { exigirAutenticacao, exigirOrganizador } = require('../middlewares/auth');

// --- Rotas públicas ---
router.get('/', EventoController.listar);

// --- Painel do organizador (precisam vir antes de "/:id") ---
router.get('/painel', exigirAutenticacao, exigirOrganizador, EventoController.painel);
router.get('/novo', exigirAutenticacao, exigirOrganizador, EventoController.telaCriar);
router.post('/', exigirAutenticacao, exigirOrganizador, EventoController.criar);

// --- Minhas inscrições (participante) ---
router.get('/minhas-inscricoes', exigirAutenticacao, InscricaoController.minhasInscricoes);

// --- Detalhes / edição / remoção de um evento específico ---
router.get('/:id/editar', exigirAutenticacao, exigirOrganizador, EventoController.telaEditar);
router.put('/:id', exigirAutenticacao, exigirOrganizador, EventoController.atualizar);
router.delete('/:id', exigirAutenticacao, exigirOrganizador, EventoController.remover);
router.get('/:id/inscritos', exigirAutenticacao, exigirOrganizador, EventoController.inscritos);

router.get('/:id', EventoController.detalhes);

// --- Inscrições do participante ---
router.post('/:id/inscrever', exigirAutenticacao, InscricaoController.inscrever);
router.post('/:id/cancelar', exigirAutenticacao, InscricaoController.cancelar);

module.exports = router;
