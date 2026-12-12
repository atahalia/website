/**
 * Koneksi ke SDMS via REST API
 * Base URL: https://sdms.smkn1kras.sch.id/api/v1/master
 */

const https = require('https');
const http  = require('http');

const SDMS_BASE = process.env.SDMS_BASE_URL || 'https://sdms.smkn1kras.sch.id';

// Cache token in-memory
let _token = null;
let _tokenExpiry = 0;

async function fetchJSON(url, options = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const lib = parsed.protocol === 'https:' ? https : http;
    const reqOptions = {
      hostname: parsed.hostname,
      port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
      path: parsed.pathname + parsed.search,
      method: options.method || 'GET',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    };
    const req = lib.request(reqOptions, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    req.on('error', reject);
    req.setTimeout(15000, () => { req.destroy(); reject(new Error('SDMS request timeout')); });
    if (options.body) req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
    req.end();
  });
}

async function login() {
  const username = process.env.SDMS_USERNAME;
  const password = process.env.SDMS_PASSWORD;
  if (!username || !password) throw new Error('SDMS_USERNAME / SDMS_PASSWORD belum diset di .env');

  const loginPaths = ['/api/v1/auth/login', '/api/auth/login', '/auth/login'];
  for (const path of loginPaths) {
    try {
      const res = await fetchJSON(`${SDMS_BASE}${path}`, {
        method: 'POST',
        body: { username, password },
      });
      if (res.status === 200 || res.status === 201) {
        const token = res.body?.data?.access_token || res.body?.access_token || res.body?.token;
        if (token) {
          _token = token;
          _tokenExpiry = Date.now() + 7 * 3600 * 1000; // 7 jam
          return token;
        }
      }
    } catch { /* coba path berikutnya */ }
  }
  throw new Error('Gagal login ke SDMS — semua endpoint login gagal');
}

async function getToken() {
  if (_token && Date.now() < _tokenExpiry - 300000) return _token;
  return login();
}

async function sdmsGet(path, params = {}) {
  const token = await getToken();
  const qs = new URLSearchParams(params).toString();
  const url = `${SDMS_BASE}/api/v1/master${path}${qs ? '?' + qs : ''}`;
  const res = await fetchJSON(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) {
    // Token expired — login ulang sekali
    _token = null;
    const newToken = await login();
    const res2 = await fetchJSON(url, {
      headers: { Authorization: `Bearer ${newToken}` },
    });
    return res2.body;
  }
  return res.body;
}

module.exports = { sdmsGet, getToken, login };
