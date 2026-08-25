const mysql = require('mysql2/promise');
const fs = require('fs');
require('dotenv').config();

/**
 * Pool de conexões MySQL.
 * Usa SSL quando um certificado CA é informado (necessário para a Aiven).
 * Todas as queries da aplicação usam Prepared Statements (pool.execute),
 * nunca concatenação de strings, prevenindo SQL Injection.
 */
let sslConfig = undefined;

if (process.env.DB_SSL_CA_PATH && fs.existsSync(process.env.DB_SSL_CA_PATH)) {
  sslConfig = {
    ca: fs.readFileSync(process.env.DB_SSL_CA_PATH),
    rejectUnauthorized: true
  };
} else if (process.env.NODE_ENV === 'production') {
  // Em produção, se não houver arquivo de CA, ainda assim exige TLS
  sslConfig = { rejectUnauthorized: true };
}

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  ssl: sslConfig
});

module.exports = pool;
