const crypto = require('crypto');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

// Адреса, которые нельзя занять под короткий код (они нужны самому сайту)
const RESERVED = ['api', 'admin', 'login', 'links', 'link', 'form', 'css', 'js'];

function generateCode(length = 6) {
  let out = '';
  for (let i = 0; i < length; i++) out += ALPHABET[crypto.randomInt(ALPHABET.length)];
  return out;
}

module.exports = { generateCode, RESERVED };
