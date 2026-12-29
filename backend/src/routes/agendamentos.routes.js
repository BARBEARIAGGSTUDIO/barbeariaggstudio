import { Router } from 'express';
import { pool } from '../config/db.js';
import { autenticarToken } from '../middlewares/auth.js';

const router = Router();

// Horários de funcionamento (pode ajustar conforme o GG Studio)
const HORARIOS_PADRAO = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
  '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00'
];

// 1) Rota pública: lista horários livres de uma data específica
router.get('/disponiveis', async (req, res) => {
  try {
    const { data } = req.query; // formato esperado: YYYY-MM-DD

    if (!data) {
      return res.status(400).json({ erro: 'Informe a data no formato YYYY-MM-DD.' });
    }

    // Verifica se a data é feriado
    const feriado = await pool.query(
      'SELECT id, descricao FROM feriados WHERE data = $1',
      [data]
    );

    if (feriado.rowCount > 0) {
      return res.json({
        data,
        fechado: true,
        motivo: feriado.rows[0].descricao || 'Feriado',
        horarios: [],
      });
    }

    // Busca horários já ocupados nessa data
    const ocupadosResult = await pool.query(
      `SELECT TO_CHAR(hora, 'HH24:MI') AS hora
       FROM agendamentos
       WHERE data = $1
         AND status NOT IN ('cancelado', 'expirado')`,
      [data]
    );

    const ocupados = new Set(ocupadosResult.rows.map((r) => r.hora));
    const livres = HORARIOS_PADRAO.filter((h) => !ocupados.has(h));

    return res.json({
      data,
      fechado: false,
      horarios: livres,
    });
  } catch (err) {
    console.error('Erro ao buscar horários disponíveis:', err);
    return res.status(500).json({ erro: 'Erro ao consultar horários disponíveis.' });
  }
});

// 2) Rota protegida: cria um agendamento para o cliente logado
router.post('/', autenticarToken, async (req, res) => {
  try {
    const { servico_id, data, hora, forma_pagamento } = req.body;
    const usuario_id = req.usuario.id;

    if (!servico_id || !data || !hora) {
      return res.status(400).json({ erro: 'Serviço, data e horário são obrigatórios.' });
    }

    // Verifica se o horário já está ocupado
    const conflito = await pool.query(
      `SELECT id FROM agendamentos
       WHERE data = $1
         AND hora = $2
         AND status NOT IN ('cancelado', 'expirado')`,
      [data, hora]
    );

    if (conflito.rowCount > 0) {
      return res.status(409).json({ erro: 'Este horário já está reservado. Escolha outro.' });
    }

    const insert = await pool.query(
      `INSERT INTO agendamentos (usuario_id, servico_id, data, hora, forma_pagamento, status)
       VALUES ($1, $2, $3, $4, $5, 'pendente')
       RETURNING id, usuario_id, servico_id, data, TO_CHAR(hora, 'HH24:MI') AS hora, forma_pagamento, status`,
      [usuario_id, servico_id, data, hora, forma_pagamento || 'dinheiro']
    );

    return res.status(201).json(insert.rows[0]);
  } catch (err) {
    console.error('Erro ao criar agendamento:', err);
    return res.status(500).json({ erro: 'Erro interno ao criar agendamento.' });
  }
});

export default router;