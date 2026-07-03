const crypto = require('crypto');
const jwt = require('jsonwebtoken');

/**
 * Hash a password with SHA-256.
 * Produces the same hex digest as Python's hashlib.sha256(password.encode()).hexdigest().
 */
function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

/**
 * Generate a random 6-digit PIN string (100000–999998).
 */
function generatePin() {
  return String(crypto.randomInt(100000, 999999));
}

/**
 * Sign a JWT payload with the application secret. Expires in 24 hours.
 */
function generateToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '24h' });
}

/**
 * Verify and decode a JWT. Throws on invalid/expired tokens.
 */
function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

module.exports = { hashPassword, generatePin, generateToken, verifyToken };
