const pool = require('../config/db');

/**
 * Camada de acesso a dados da tabela `eventos`.
 */
const EventoModel = {
  /**
   * Lista eventos publicados, com contagem de inscritos.
   * Suporta filtro opcional por categoria e busca textual.
   * @async
   * @param {{categoria?: string, busca?: string}} [filtros]
   * @returns {Promise<Array<Object>>} Lista de eventos.
   * @throws {Error} Caso ocorra falha na consulta ao banco.
   */
  async listarPublicados(filtros = {}) {
    let sql = `
      SELECT e.*, u.nome AS organizador_nome,
             COUNT(i.id) AS total_inscritos
      FROM eventos e
      JOIN usuarios u ON u.id = e.organizador_id
      LEFT JOIN inscricoes i
        ON i.evento_id = e.id AND i.status <> 'cancelada'
      WHERE e.status = 'publicado'
    `;
    const params = [];

    if (filtros.categoria) {
      sql += ' AND e.categoria = ?';
      params.push(filtros.categoria);
    }
    if (filtros.busca) {
      sql += ' AND (e.titulo LIKE ? OR e.descricao LIKE ?)';
      params.push(`%${filtros.busca}%`, `%${filtros.busca}%`);
    }

    sql += ' GROUP BY e.id ORDER BY e.data_inicio ASC';

    const [rows] = await pool.execute(sql, params);
    return rows;
  },

  /**
   * Lista todos os eventos criados por um organizador específico.
   * @async
   * @param {number} organizadorId
   * @returns {Promise<Array<Object>>}
   * @throws {Error}
   */
  async listarPorOrganizador(organizadorId) {
    const [rows] = await pool.execute(
      `SELECT e.*, COUNT(i.id) AS total_inscritos
       FROM eventos e
       LEFT JOIN inscricoes i ON i.evento_id = e.id AND i.status <> 'cancelada'
       WHERE e.organizador_id = ?
       GROUP BY e.id
       ORDER BY e.data_inicio DESC`,
      [organizadorId]
    );
    return rows;
  },

  /**
   * Busca um evento pelo ID, incluindo dados do organizador.
   * @async
   * @param {number} id
   * @returns {Promise<Object|null>}
   * @throws {Error}
   */
  async buscarPorId(id) {
    const [rows] = await pool.execute(
      `SELECT e.*, u.nome AS organizador_nome, u.email AS organizador_email,
              COUNT(i.id) AS total_inscritos
       FROM eventos e
       JOIN usuarios u ON u.id = e.organizador_id
       LEFT JOIN inscricoes i ON i.evento_id = e.id AND i.status <> 'cancelada'
       WHERE e.id = ?
       GROUP BY e.id
       LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  /**
   * Cria um novo evento.
   * @async
   * @param {Object} dados
   * @returns {Promise<number>} ID do evento criado.
   * @throws {Error}
   */
  async criar(dados) {
    const [resultado] = await pool.execute(
      `INSERT INTO eventos
        (titulo, descricao, local_evento, data_inicio, data_fim,
         capacidade_maxima, categoria, imagem_url, status, organizador_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        dados.titulo,
        dados.descricao || null,
        dados.local_evento || null,
        dados.data_inicio,
        dados.data_fim || null,
        dados.capacidade_maxima || 0,
        dados.categoria || null,
        dados.imagem_url || null,
        dados.status || 'publicado',
        dados.organizador_id
      ]
    );
    return resultado.insertId;
  },

  /**
   * Atualiza um evento existente pertencente a um organizador.
   * @async
   * @param {number} id
   * @param {number} organizadorId
   * @param {Object} dados
   * @returns {Promise<boolean>} true se alguma linha foi alterada.
   * @throws {Error}
   */
  async atualizar(id, organizadorId, dados) {
    const [resultado] = await pool.execute(
      `UPDATE eventos SET
        titulo = ?, descricao = ?, local_evento = ?, data_inicio = ?,
        data_fim = ?, capacidade_maxima = ?, categoria = ?,
        imagem_url = ?, status = ?
       WHERE id = ? AND organizador_id = ?`,
      [
        dados.titulo,
        dados.descricao || null,
        dados.local_evento || null,
        dados.data_inicio,
        dados.data_fim || null,
        dados.capacidade_maxima || 0,
        dados.categoria || null,
        dados.imagem_url || null,
        dados.status || 'publicado',
        id,
        organizadorId
      ]
    );
    return resultado.affectedRows > 0;
  },

  /**
   * Remove um evento pertencente a um organizador.
   * @async
   * @param {number} id
   * @param {number} organizadorId
   * @returns {Promise<boolean>}
   * @throws {Error}
   */
  async remover(id, organizadorId) {
    const [resultado] = await pool.execute(
      'DELETE FROM eventos WHERE id = ? AND organizador_id = ?',
      [id, organizadorId]
    );
    return resultado.affectedRows > 0;
  },

  /**
   * Retorna as categorias distintas de eventos publicados (para filtros).
   * @async
   * @returns {Promise<Array<string>>}
   * @throws {Error}
   */
  async listarCategorias() {
    const [rows] = await pool.execute(
      `SELECT DISTINCT categoria FROM eventos
       WHERE status = 'publicado' AND categoria IS NOT NULL
       ORDER BY categoria ASC`
    );
    return rows.map((r) => r.categoria);
  }
};

module.exports = EventoModel;
