import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const COOKIE_NAME = 'token';
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
export const MIN_PASSWORD_LENGTH = 8;

const cookieOptions = () => ({
  httpOnly: true, // not readable from JavaScript, so XSS can't steal it
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: WEEK_MS,
});

function sendSession(res, user, status = 200) {
  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie(COOKIE_NAME, token, cookieOptions()).status(status).json({ user });
}

function readCredentials(body = {}) {
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  return { email, password };
}

export const register = async (req, res) => {
  const { email, password } = readCredentials(req.body);
  if (password.length < MIN_PASSWORD_LENGTH || password.length > 72) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: { password: `Password must be ${MIN_PASSWORD_LENGTH}–72 characters` },
    });
  }
  const user = await User.create({ email, passwordHash: await User.hashPassword(password) });
  sendSession(res, user, 201);
};

export const login = async (req, res) => {
  const { email, password } = readCredentials(req.body);
  const user = email && (await User.findOne({ email: email.toLowerCase() }));
  // Same message for unknown email and wrong password, so emails can't be probed.
  if (!user || !(await user.checkPassword(password))) {
    return res.status(401).json({ message: 'Incorrect email or password' });
  }
  sendSession(res, user);
};

export const logout = (req, res) => {
  const { maxAge, ...options } = cookieOptions();
  res.clearCookie(COOKIE_NAME, options).status(204).end();
};

export const me = async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ message: 'Please log in' });
  res.json({ user });
};
