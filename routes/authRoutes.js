const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/AuthController');

router.get('/login', AuthController.telaLogin);
router.post('/login', AuthController.login);
router.get('/cadastro', AuthController.telaCadastro);
router.post('/cadastro', AuthController.cadastrar);
router.post('/logout', AuthController.logout);

module.exports = router;
