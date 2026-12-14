const express = require('express');
const router = express.Router();
const db = require('../config/db');

router.post('/login', (req, res) => {
  const { email, password, role } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  db.get(
    'SELECT id, full_name, email, role, is_premium, ai_tokens_remaining, wallet_cashback FROM users WHERE email = ? AND password_hash = ?',
    [email.trim().toLowerCase(), password],
    (err, user) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!user) return res.status(401).json({ error: 'Invalid email or password.' });
      if (role && user.role !== role) {
        return res.status(403).json({ error: `Account is registered under "${user.role}", not "${role}".` });
      }
      res.json({ user });
    }
  );
});

router.post('/register', (req, res) => {
  const { full_name, email, password, role = 'user' } = req.body;
  if (!full_name || !email || !password) {
    return res.status(400).json({ error: 'Full name, email, and password are required.' });
  }

  const allowedRole = ['user', 'constructor', 'admin'].includes(role) ? role : 'user';
  const initialTokens = allowedRole === 'user' ? 5 : 999;
  const isPremium = allowedRole === 'user' ? 0 : 1;

  db.run(
    'INSERT INTO users (full_name, email, password_hash, role, is_premium, ai_tokens_remaining) VALUES (?, ?, ?, ?, ?, ?)',
    [full_name.trim(), email.trim().toLowerCase(), password, allowedRole, isPremium, initialTokens],
    function (err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(409).json({ error: 'An account with this email already exists.' });
        }
        return res.status(500).json({ error: err.message });
      }
      db.get(
        'SELECT id, full_name, email, role, is_premium, ai_tokens_remaining, wallet_cashback FROM users WHERE id = ?',
        [this.lastID],
        (getErr, user) => {
          if (getErr) return res.status(500).json({ error: getErr.message });
          res.status(201).json({ user });
        }
      );
    }
  );
});

router.post('/upgrade-premium', (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'User email is required.' });

  db.run(
    'UPDATE users SET is_premium = 1, ai_tokens_remaining = 999 WHERE email = ?',
    [email.trim().toLowerCase()],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      db.get(
        'SELECT id, full_name, email, role, is_premium, ai_tokens_remaining, wallet_cashback FROM users WHERE email = ?',
        [email.trim().toLowerCase()],
        (getErr, user) => {
          if (getErr) return res.status(500).json({ error: getErr.message });
          res.json({
            message: 'Monthly Premium unlocked: ₹0 platform fee, unlimited AI Advisor, and AI House Design Predictor enabled.',
            user
          });
        }
      );
    }
  );
});

module.exports = router;
