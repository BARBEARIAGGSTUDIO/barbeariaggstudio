import jwt from 'jsonwebtoken';

export function autenticarToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ erro: 'Token de autenticação não informado.' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = payload;
    return next();
  } catch {
    return res.status(401).json({ erro: 'Token inválido ou expirado.' });
  }
}

export function exigirRole(rolePermitida) {
  return (req, res, next) => {
    if (!req.usuario || req.usuario.role !== rolePermitida) {
      return res.status(403).json({ erro: 'Acesso negado para este perfil.' });
    }
    return next();
  };
}