import pg from 'pg'; // importa o driver oficial do PostgreSQL para Node.js
// (por isso o package.json precisa ter "type": "module").
import dotenv from 'dotenv'; //import dotenv from 'dotenv'
//importa a biblioteca que lê o arquivo .env e carrega as variáveis para dentro de process.env

dotenv.config(); //Executa o carregamento do .env antes de criar a conexão, garantindo que DB_HOST, DB_PASSWORD, DB_NAME, etc. já existam na memória

const { Pool } = pg; // Extrai a classe Pool de dentro de pg.
//  Um pool mantém um conjunto de conexões reutilizáveis com o PostgreSQL (em vez de abrir e fechar conexão a cada requisição).

export const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

/* 
export const pool = new Pool({ ... }); : cria e exporta a instância de conexão para ser usada em rotas e controllers.

host: endereço do servidor PostgreSQL (ex.: localhost).

port: converte DB_PORT para número com Number(...); se não vier definida, usa 5432 (porta padrão do Postgres).

user: usuário do banco (ex.: postgres).

password: senha do banco vinda do .env (nunca hardcoded no código).

database: nome do banco (barbearia_gg).
*/