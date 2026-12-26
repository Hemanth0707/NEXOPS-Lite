const crypto = require("crypto");

const SCRYPT_KEY_LENGTH = 64;
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const getSigningSecret = () => {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.trim().length >= 16) {
    return process.env.AUTH_SECRET.trim();
  }
  const fallbackSeed = process.env.MONGODB_URI || "nexops-lite-local-dev";
  return crypto
    .createHash("sha256")
    .update(`nexops-auth-v1:${fallbackSeed}`)
    .digest("hex");
};

const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEY_LENGTH).toString("hex");
  return `${salt}:${derived}`;
};

const verifyPassword = (password, storedHash) => {
  if (typeof password !== "string" || typeof storedHash !== "string") {
    return false;
  }
  const parts = storedHash.split(":");
  if (parts.length !== 2) {
    return false;
  }
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) {
    return false;
  }
  const storedKey = Buffer.from(keyHex, "hex");
  const derivedKey = crypto.scryptSync(password, salt, storedKey.length);
  if (storedKey.length !== derivedKey.length) {
    return false;
  }
  return crypto.timingSafeEqual(storedKey, derivedKey);
};

const toBase64Url = (input) =>
  Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

const fromBase64Url = (input) => {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padding = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + "=".repeat(padding), "base64").toString("utf8");
};

const signToken = (payload) => {
  const now = Math.floor(Date.now() / 1000);
  const header = toBase64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = toBase64Url(
    JSON.stringify({
      sub: String(payload.sub),
      email: payload.email,
      name: payload.name,
      role: payload.role,
      iat: now,
      exp: now + TOKEN_TTL_SECONDS,
    })
  );
  const data = `${header}.${body}`;
  const signature = toBase64Url(
    crypto.createHmac("sha256", getSigningSecret()).update(data).digest()
  );
  return `${data}.${signature}`;
};

const verifyToken = (token) => {
  if (typeof token !== "string") {
    return null;
  }
  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }
  const [header, body, sig] = parts;
  const data = `${header}.${body}`;
  const expectedSig = toBase64Url(
    crypto.createHmac("sha256", getSigningSecret()).update(data).digest()
  );
  const actualBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (actualBuf.length !== expectedBuf.length) {
    return null;
  }
  if (!crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(fromBase64Url(body));
    const now = Math.floor(Date.now() / 1000);
    if (!decoded.sub || typeof decoded.exp !== "number" || decoded.exp <= now) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
};

module.exports = {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
};
