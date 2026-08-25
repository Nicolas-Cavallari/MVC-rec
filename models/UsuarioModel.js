const pool = require('../config/db');

/**
 * Camada de acesso a dados da tabela `usuarios`.
 * Todas as queries usam prepared statements (pool.execute) para
 * prevenir SQL Injection.
 */
const UsuarioModel = {
  /**
   * Busca um usuário pelo e-mail.
   * @async
   * @param {string} email - E-mail do usuário.
   * @returns {Promise<Object|null>} Usuário encontrado ou null.
   * @throws {Error} Caso ocorra falha na consulta ao banco.
   */
  async buscarPorEmail(email) {
    const [rows] = await pool.execute(
      'SELECT * FROM usuarios WHERE email = ? LIMIT 1',
      [email]
    );
    return rows[0] || null;
  },

  /**
   * Busca um usuário pelo ID.
   * @async
   * @param {number} id - Identificador do usuário.
   * @returns {Promise<Object|null>} Usuário encontrado ou null.
   * @throws {Error} Caso ocorra falha na consulta ao banco.
   */
  async buscarPorId(id) {
    const [rows] = await pool.execute(
      'SELECT id, nome, email, papel, criado_em FROM usuarios WHERE id = ? LIMIT 1',
      [id]
    );
    return rows[0] || null;
  },

  /**
   * Cria um novo usuário.
   * @async
   * @param {{nome:string, email:string, senhaHash:string, papel:string}} dados
   * @returns {Promise<number>} ID do usuário criado.
   * @throws {Error} Caso o e-mail já exista ou haja falha no banco.
   */
  async criar({ nome, email, senhaHash, papel }) {
    const [resultado] = await pool.execute(
      'INSERT INTO usuarios (nome, email, senha_hash, papel) VALUES (?, ?, ?, ?)',
      [nome, email, senhaHash, papel]
    );
    return resultado.insertId;
  }
};

module.exports = UsuarioModel;
