import jwt from 'jsonwebtoken';
import { COOKIE_NAME } from '../controllers/authController.js';

// Reads the JWT from the httpOnly cookie and puts the user id on req.userId.
export default function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return res.status(401).json({ message: 'Please log in' });
  try {
    req.userId = jwt.verify(token, process.env.JWT_SECRET).sub;
    next();
  } catch {
    res.status(401).json({ message: 'Your session has expired, please log in again' });
  }
}
