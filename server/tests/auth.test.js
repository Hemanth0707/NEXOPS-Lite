const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const mongoose = require("mongoose");

const User = require("../models/User");
const { hashPassword, verifyPassword, signToken, verifyToken } = require("../utils/auth");
const { app } = require("../server");

const requestJson = (server, method, path, body, headers = {}) =>
  new Promise((resolve, reject) => {
    const { port } = server.address();
    const payload = body !== undefined ? JSON.stringify(body) : undefined;
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        path,
        method,
        headers: {
          ...(payload !== undefined
            ? {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(payload),
              }
            : {}),
          ...headers,
        },
      },
      (res) => {
        let raw = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          raw += chunk;
        });
        res.on("end", () => {
          try {
            resolve({
              status: res.statusCode,
              body: raw ? JSON.parse(raw) : null,
            });
          } catch (error) {
            reject(error);
          }
        });
      }
    );

    req.on("error", reject);
    if (payload !== undefined) {
      req.write(payload);
    }
    req.end();
  });

describe("Auth utilities", () => {
  it("hashes and verifies passwords safely", () => {
    const hash = hashPassword("StrongPass123!");
    assert.ok(hash.includes(":"));
    assert.equal(verifyPassword("StrongPass123!", hash), true);
    assert.equal(verifyPassword("WrongPass123!", hash), false);
  });

  it("signs and verifies tokens and rejects tampered tokens", () => {
    const token = signToken({
      sub: "507f1f77bcf86cd799439011",
      email: "operator@example.com",
      name: "Alex Morgan",
      role: "Operator",
    });

    const decoded = verifyToken(token);
    assert.ok(decoded);
    assert.equal(decoded.email, "operator@example.com");
    assert.equal(verifyToken(`${token}x`), null);
    assert.equal(verifyToken("not.a.token"), null);
  });
});

describe("Auth API routes", () => {
  let server;
  const originalFindOne = User.findOne;
  const originalCreate = User.create;
  const originalFindById = User.findById;

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  });

  after(async () => {
    User.findOne = originalFindOne;
    User.create = originalCreate;
    User.findById = originalFindById;
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    User.findOne = originalFindOne;
    User.create = originalCreate;
    User.findById = originalFindById;
  });

  it("POST /api/auth/register creates user and returns token without passwordHash", async () => {
    User.findOne = async () => null;
    User.create = async (payload) => ({
      _id: new mongoose.Types.ObjectId("507f1f77bcf86cd799439011"),
      name: payload.name,
      email: payload.email,
      role: payload.role,
      passwordHash: payload.passwordHash,
      createdAt: new Date("2026-12-24T00:00:00.000Z"),
    });

    const res = await requestJson(server, "POST", "/api/auth/register", {
      name: "Alex Morgan",
      email: "Alex@Example.com",
      password: "Password123!",
    });

    assert.equal(res.status, 201);
    assert.equal(typeof res.body.token, "string");
    assert.equal(res.body.user.email, "alex@example.com");
    assert.equal(res.body.user.name, "Alex Morgan");
    assert.equal(res.body.user.passwordHash, undefined);
  });

  it("POST /api/auth/register rejects duplicate email with 409", async () => {
    User.findOne = async () => ({ _id: "existing" });

    const res = await requestJson(server, "POST", "/api/auth/register", {
      name: "Alex Morgan",
      email: "alex@example.com",
      password: "Password123!",
    });

    assert.equal(res.status, 409);
  });

  it("POST /api/auth/register validates short password and invalid email", async () => {
    const badEmail = await requestJson(server, "POST", "/api/auth/register", {
      name: "Alex",
      email: "not-an-email",
      password: "Password123!",
    });
    assert.equal(badEmail.status, 400);

    const shortPw = await requestJson(server, "POST", "/api/auth/register", {
      name: "Alex",
      email: "alex@example.com",
      password: "short",
    });
    assert.equal(shortPw.status, 400);
  });

  it("POST /api/auth/login returns 200 for valid credentials and 401 for wrong password", async () => {
    const userDoc = {
      _id: new mongoose.Types.ObjectId("507f1f77bcf86cd799439011"),
      name: "Alex Morgan",
      email: "alex@example.com",
      role: "Operator",
      passwordHash: hashPassword("Password123!"),
      createdAt: new Date("2026-12-24T00:00:00.000Z"),
    };

    User.findOne = () => ({
      select: async () => userDoc,
    });

    const ok = await requestJson(server, "POST", "/api/auth/login", {
      email: "alex@example.com",
      password: "Password123!",
    });
    assert.equal(ok.status, 200);
    assert.equal(typeof ok.body.token, "string");
    assert.equal(ok.body.user.passwordHash, undefined);

    const bad = await requestJson(server, "POST", "/api/auth/login", {
      email: "alex@example.com",
      password: "WrongPassword!",
    });
    assert.equal(bad.status, 401);
  });

  it("GET /api/auth/me validates bearer token and returns user", async () => {
    const token = signToken({
      sub: "507f1f77bcf86cd799439011",
      email: "alex@example.com",
      name: "Alex Morgan",
      role: "Operator",
    });

    User.findById = async () => ({
      _id: "507f1f77bcf86cd799439011",
      name: "Alex Morgan",
      email: "alex@example.com",
      role: "Operator",
    });

    const unauth = await requestJson(server, "GET", "/api/auth/me");
    assert.equal(unauth.status, 401);

    const invalid = await requestJson(server, "GET", "/api/auth/me", undefined, {
      Authorization: `Bearer ${token}tampered`,
    });
    assert.equal(invalid.status, 401);

    const ok = await requestJson(server, "GET", "/api/auth/me", undefined, {
      Authorization: `Bearer ${token}`,
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.user.email, "alex@example.com");
  });
});
