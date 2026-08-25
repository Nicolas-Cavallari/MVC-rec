const pool = require('../config/db');

/**
 * Camada de acesso a dados da tabela `inscricoes`.
 */
const InscricaoModel = {
  /**
   * Verifica se um participante já está inscrito em um evento.
   * @async
   * @param {number} eventoId
   * @param {number} participanteId
   * @returns {Promise<Object|null>}
   * @throws {Error}
   */
  async buscar(eventoId, participanteId) {
    const [rows] = await pool.execute(
      `SELECT * FROM inscricoes
       WHERE evento_id = ? AND participante_id = ? LIMIT 1`,
      [eventoId, participanteId]
    );
    return rows[0] || null;
  },

  /**
   * Cria uma inscrição de um participante em um evento.
   * @async
   * @param {number} eventoId
   * @param {number} participanteId
   * @returns {Promise<number>} ID da inscrição criada.
   * @throws {Error}
   */
  async criar(eventoId, participanteId) {
    const [resultado] = await pool.execute(
      `INSERT INTO inscricoes (evento_id, participante_id, status)
       VALUES (?, ?, 'confirmada')
       ON DUPLICATE KEY UPDATE status = 'confirmada'`,
      [eventoId, participanteId]
    );
    return resultado.insertId;
  },

  /**
   * Cancela a inscrição de um participante em um evento.
   * @async
   * @param {number} eventoId
   * @param {number} participanteId
   * @returns {Promise<boolean>}
   * @throws {Error}
   */
  async cancelar(eventoId, participanteId) {
    const [resultado] = await pool.execute(
      `UPDATE inscricoes SET status = 'cancelada'
       WHERE evento_id = ? AND participante_id = ?`,
      [eventoId, participanteId]
    );
    return resultado.affectedRows > 0;
  },

  /**
   * Lista as inscrições ativas de um participante, com dados do evento.
   * @async
   * @param {number} participanteId
   * @returns {Promise<Array<Object>>}
   * @throws {Error}
   */
  async listarPorParticipante(participanteId) {
    const [rows] = await pool.execute(
      `SELECT i.*, e.titulo, e.data_inicio, e.local_evento, e.status AS status_evento
       FROM inscricoes i
       JOIN eventos e ON e.id = i.evento_id
       WHERE i.participante_id = ? AND i.status <> 'cancelada'
       ORDER BY e.data_inicio ASC`,
      [participanteId]
    );
    return rows;
  },

  /**
   * Lista os participantes inscritos em um evento (visão do organizador).
   * @async
   * @param {number} eventoId
   * @returns {Promise<Array<Object>>}
   * @throws {Error}
   */
  async listarPorEvento(eventoId) {
    const [rows] = await pool.execute(
      `SELECT i.*, u.nome, u.email
       FROM inscricoes i
       JOIN usuarios u ON u.id = i.participante_id
       WHERE i.evento_id = ? AND i.status <> 'cancelada'
       ORDER BY i.inscrito_em ASC`,
      [eventoId]
    );
    return rows;
  }
};

module.exports = InscricaoModel;
