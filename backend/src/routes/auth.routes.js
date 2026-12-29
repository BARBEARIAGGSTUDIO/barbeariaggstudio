import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';

const router = Router();

function gerarToken(usuario) {
  return jwt.sign(
    { id: usuario.id, role: usuario.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

router.post('/register', async (req, res) => {
  try {
    const { nome, email, telefone, cpf, data_nascimento, senha } = req.body;

    if (!nome || !email || !senha) {
      return res.status(400).json({ erro: 'Nome, e-mail e senha são obrigatórios.' });
    }

    if (String(senha).length < 6) {
      return res.status(400).json({ erro: 'A senha deve ter no mínimo 6 caracteres.' });
    }

    const emailNormalizado = String(email).trim().toLowerCase();

    const existente = await pool.query(
      'SELECT id FROM usuarios WHERE email = $1',
      [emailNormalizado]
    );
    if (existente.rowCount > 0) {
      return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' });
    }

    const senhaHash = await bcrypt.hash(String(senha), 10);

    const insert = await pool.query(
      `INSERT INTO usuarios (nome, email, telefone, cpf, data_nascimento, senha_hash, role)
       VALUES ($1, $2, $3, $4, $5, $6, 'cliente')
       RETURNING id, nome, email, telefone, role, criado_em`,
      [
        String(nome).trim(),
        emailNormalizado,
        telefone ? String(telefone).trim() : null,
        cpf ? String(cpf).trim() : null,
        data_nascimento || null,
        senhaHash,
      ]
    );

    const usuario = insert.rows[0];
    const token = gerarToken(usuario);

    return res.status(201).json({ token, usuario });
  } catch (err) {
    console.error('Erro no cadastro:', err);
    return res.status(500).json({ erro: 'Erro interno ao cadastrar usuário.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, senha } = req.body;

    if (!email || !senha) {
      return res.status(400).json({ erro: 'Informe e-mail e senha.' });
    }

    const emailNormalizado = String(email).trim().toLowerCase();

    const result = await pool.query(
      `SELECT id, nome, email, telefone, senha_hash, role
       FROM usuarios
       WHERE email = $1`,
      [emailNormalizado]
    );

    if (result.rowCount === 0) {
      return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
    }

    const usuarioDb = result.rows[0];
    const senhaValida = await bcrypt.compare(String(senha), usuarioDb.senha_hash);

    if (!senhaValida) {
      return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
    }

    const usuario = {
      id: usuarioDb.id,
      nome: usuarioDb.nome,
      email: usuarioDb.email,
      telefone: usuarioDb.telefone,
      role: usuarioDb.role,
    };
    const token = gerarToken(usuario);

    return res.json({ token, usuario });
  } catch (err) {
    console.error('Erro no login:', err);
    return res.status(500).json({ erro: 'Erro interno ao realizar login.' });
  }
});

export default router;