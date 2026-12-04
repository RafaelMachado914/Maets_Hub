const mysql = require("mysql2/promise");

const databaseName = process.env.DB_NAME || "maets_hub";

// Evita nomes inválidos no identificador do banco configurado no .env.
if (!/^[a-zA-Z0-9_]+$/.test(databaseName)) {
  throw new Error("DB_NAME inválido. Use apenas letras, números e underline.");
}

const connectionConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || ""
};

let pool;
let initialization;

async function initializeDatabase() {
  if (!initialization) {
    initialization = (async () => {
      // Primeiro conecta ao servidor MySQL sem selecionar um banco específico.
      const connection = await mysql.createConnection(connectionConfig);
      try {
        await connection.query(
          `CREATE DATABASE IF NOT EXISTS ${mysql.escapeId(databaseName)} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
        );
      } finally {
        await connection.end();
      }

      pool = mysql.createPool({
        ...connectionConfig,
        database: databaseName,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0
      });

      await pool.query(`
        CREATE TABLE IF NOT EXISTS games (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(150) NOT NULL,
          genre VARCHAR(60) NOT NULL,
          platform ENUM('PlayStation', 'Xbox', 'Nintendo', 'PC') NOT NULL,
          rating TINYINT NOT NULL,
          cover_path VARCHAR(255) NULL,
          game_file_path VARCHAR(255) NULL,
          game_file_name VARCHAR(255) NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          CONSTRAINT chk_rating CHECK (rating BETWEEN 1 AND 5)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      console.log(`Banco "${databaseName}" e tabela "games" prontos.`);
    })().catch((error) => {
      initialization = null;
      throw error;
    });
  }

  return initialization;
}

async function query(...args) {
  await initializeDatabase();
  return pool.query(...args);
}

module.exports = { query, initializeDatabase };
