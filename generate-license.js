/**
 * Pime 高级版激活码生成器（作者自用）
 * 
 * 用法：
 *   node generate-license.js
 * 
 * 说明：
 *   - 激活码格式：PIME1-XXXXXXXXXXXX（12位随机 A-Z0-9）
 *   - 校验位算法与 app.js 中 isValidLicenseCode() 一致
 *   - 此脚本只由作者保管，不随客户端发布
 */

const crypto = require('crypto');

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BODY_LEN = 12;

function weightedSum(body) {
  let sum = 0;
  for (let i = 0; i < body.length; i += 1) {
    sum += body.charCodeAt(i) * (i + 1);
  }
  return sum;
}

function makeCode() {
  let body = '';
  const bytes = crypto.randomBytes(BODY_LEN);
  for (let i = 0; i < BODY_LEN; i += 1) {
    body += CHARS[bytes[i] % CHARS.length];
  }

  if (weightedSum(body) % 7 !== 0) {
    let fixed = false;
    for (let pos = 0; pos < BODY_LEN && !fixed; pos += 1) {
      for (const ch of CHARS) {
        const candidate = body.slice(0, pos) + ch + body.slice(pos + 1);
        if (weightedSum(candidate) % 7 === 0) {
          body = candidate;
          fixed = true;
          break;
        }
      }
    }
  }

  return 'PIME1-' + body;
}

const count = Math.max(1, parseInt(process.argv[2] || '1', 10));
const codes = [];
for (let i = 0; i < count; i += 1) {
  codes.push(makeCode());
}
console.log(codes.join('\n'));
