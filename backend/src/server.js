// Importa o Express para criar o servidor HTTP e definir rotas da API
import express from 'express';// Importa o CORS para liberar requisições apenas dos domínios/portas permitidos
import cors from 'cors';// Importa o dotenv para carregar variáveis de ambiente do arquivo .env
import dotenv from 'dotenv';// Importa o pool de conexões configurado para o PostgreSQL (barbearia_gg)
import { pool } from './config/db.js';// Importa o roteador de autenticação (POST /register e POST /login)
import authRoutes from './routes/auth.routes.js';
import agendamentosRoutes from './routes/agendamentos.routes.js';



// Carrega as variáveis do .env para dentro de process.env
dotenv.config();

// Cria a instância principal da aplicação Express (precisa vir antes de app.use / app.get)
const app = express();

// Configura quais origens de front-end podem chamar este back-end via navegador
app.use(
  cors({
    origin: [
      'http://127.0.0.1:5500', // Live Server local (IP)
      'http://localhost:5500', // Live Server local (hostname)
      'https://gaabrielarthur.github.io', // Portfólio / front-end publicado no GitHub Pages
    ],
  })
);

// Faz o Express interpretar o corpo (body) das requisições em formato JSON (req.body)
app.use(express.json());

// Encaminha qualquer rota que comece com /api/auth para auth.routes.js
app.use('/api/auth', authRoutes);
// Encaminha qualquer rota que comece com /api/agendamentos para agendamentos.routes.js 
app.use('/api/agendamentos', agendamentosRoutes);

// Rota pública para listar os serviços ativos cadastrados no banco
app.get('/api/servicos', async (req, res) => {
  try {
    // Executa a consulta SQL buscando apenas serviços ativos, ordenados por id
    const result = await pool.query(
      `SELECT id, nome, preco_dinheiro, acrescimo_pix, acrescimo_cartao, duracao_minutos, imagem
       FROM servicos
       WHERE ativo = TRUE
       ORDER BY id`
    );
    // Retorna o array de serviços em JSON (status HTTP 200 por padrão)
    res.json(result.rows);
  } catch (err) {
    // Registra o erro detalhado no console do servidor para depuração
    console.error('Erro ao buscar serviços:', err);
    // Retorna mensagem genérica com status 500 para não expor detalhes internos
    res.status(500).json({ erro: 'Erro ao buscar serviços no banco' });
  }
});

// Define a porta da API (usa PORT do .env ou 3000 como padrão)
const PORT = process.env.PORT || 3000;

// Sobe o servidor HTTP e aguarda requisições
app.listen(PORT, () => {
  console.log(`API rodando em http://localhost:${PORT}`);
});