const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const mongoose = require("mongoose");

const Incident = require("../models/Incident");
const { signToken } = require("../utils/auth");
const { app } = require("../server");

const TEST_TOKEN = signToken({
  sub: "507f1f77bcf86cd799439011",
  email: "operator@example.com",
  name: "Test Operator",
  role: "Operator",
});

const AUTH_HEADER = { Authorization: `Bearer ${TEST_TOKEN}` };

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

describe("Incident model validation", () => {
  it("trims required fields and applies default severity and status", async () => {
    const doc = new Incident({
      title: "  Database connection spike  ",
      service: "  Auth Service  ",
    });

    await doc.validate();
    assert.equal(doc.title, "Database connection spike");
    assert.equal(doc.service, "Auth Service");
    assert.equal(doc.severity, "Medium");
    assert.equal(doc.status, "Open");
    assert.equal(Incident.schema.options.timestamps, true);
  });

  it("rejects missing required title and service", async () => {
    const doc = new Incident({});
    await assert.rejects(
      () => doc.validate(),
      (err) => {
        assert.equal(err.name, "ValidationError");
        assert.ok(err.errors.title);
        assert.ok(err.errors.service);
        return true;
      }
    );
  });

  it("rejects invalid severity and status enums", async () => {
    const doc = new Incident({
      title: "Cache miss spike",
      service: "Redis Cluster",
      severity: "Urgent",
      status: "Pending",
    });
    await assert.rejects(
      () => doc.validate(),
      (err) => {
        assert.equal(err.name, "ValidationError");
        assert.ok(err.errors.severity);
        assert.ok(err.errors.status);
        return true;
      }
    );
  });

  it("rejects titles longer than 120 characters", async () => {
    const doc = new Incident({
      title: "x".repeat(121),
      service: "API Gateway",
    });
    await assert.rejects(
      () => doc.validate(),
      (err) => {
        assert.equal(err.name, "ValidationError");
        assert.ok(err.errors.title);
        return true;
      }
    );
  });
});

describe("Incidents API routes", () => {
  let server;
  const originalFind = Incident.find;
  const originalCreate = Incident.create;
  const originalFindByIdAndUpdate = Incident.findByIdAndUpdate;

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  });

  after(async () => {
    Incident.find = originalFind;
    Incident.create = originalCreate;
    Incident.findByIdAndUpdate = originalFindByIdAndUpdate;
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    Incident.find = originalFind;
    Incident.create = originalCreate;
    Incident.findByIdAndUpdate = originalFindByIdAndUpdate;
  });

  it("GET / returns health check JSON without auth", async () => {
    const res = await requestJson(server, "GET", "/");
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });

  it("rejects missing, non-Bearer, and invalid tokens with 401 on all incident routes", async () => {
    const validId = new mongoose.Types.ObjectId().toString();
    let dbCalled = false;

    Incident.find = () => {
      dbCalled = true;
      return { sort: async () => [] };
    };
    Incident.create = async () => {
      dbCalled = true;
      return {};
    };
    Incident.findByIdAndUpdate = async () => {
      dbCalled = true;
      return {};
    };

    const invalidHeaders = [
      {},
      { Authorization: "Basic abc123" },
      { Authorization: "Bearer not-a-valid-token" },
      { Authorization: `Bearer ${TEST_TOKEN}tampered` },
    ];

    for (const headers of invalidHeaders) {
      const getRes = await requestJson(server, "GET", "/api/incidents", undefined, headers);
      assert.equal(getRes.status, 401);
      assert.equal(typeof getRes.body.error, "string");

      const postRes = await requestJson(
        server,
        "POST",
        "/api/incidents",
        { title: "Blocked", service: "API Gateway" },
        headers
      );
      assert.equal(postRes.status, 401);
      assert.equal(typeof postRes.body.error, "string");

      const patchRes = await requestJson(
        server,
        "PATCH",
        `/api/incidents/${validId}`,
        { status: "Resolved" },
        headers
      );
      assert.equal(patchRes.status, 401);
      assert.equal(typeof patchRes.body.error, "string");
    }

    assert.equal(dbCalled, false);
  });

  it("GET /api/incidents returns array sorted newest first", async () => {
    let sortArg;
    const mockIncidents = [
      {
        _id: "2",
        title: "Newer incident",
        service: "API Gateway",
        severity: "High",
        status: "Open",
      },
      {
        _id: "1",
        title: "Older incident",
        service: "Auth Service",
        severity: "Low",
        status: "Resolved",
      },
    ];

    Incident.find = () => ({
      sort: async (arg) => {
        sortArg = arg;
        return mockIncidents;
      },
    });

    const res = await requestJson(server, "GET", "/api/incidents", undefined, AUTH_HEADER);
    assert.equal(res.status, 200);
    assert.deepEqual(sortArg, { createdAt: -1 });
    assert.ok(Array.isArray(res.body));
    assert.deepEqual(res.body, mockIncidents);
  });

  it("GET /api/incidents returns 500 on unexpected error", async () => {
    const originalError = console.error;
    console.error = () => {};
    try {
      Incident.find = () => ({
        sort: async () => {
          throw new Error("DB down");
        },
      });

      const res = await requestJson(server, "GET", "/api/incidents", undefined, AUTH_HEADER);
      assert.equal(res.status, 500);
      assert.equal(res.body.error, "Could not load incidents");
    } finally {
      console.error = originalError;
    }
  });

  it("POST /api/incidents returns 201 and forwards title, service, severity, and status", async () => {
    let receivedPayload;
    Incident.create = async (payload) => {
      receivedPayload = payload;
      const doc = new Incident(payload);
      await doc.validate();
      return {
        _id: "abc123",
        title: doc.title,
        service: doc.service,
        severity: doc.severity,
        status: doc.status,
      };
    };

    const res = await requestJson(
      server,
      "POST",
      "/api/incidents",
      {
        title: "  Checkout timeout  ",
        service: "  Payment Service ",
        severity: "Critical",
        status: "Investigating",
      },
      AUTH_HEADER
    );

    assert.equal(res.status, 201);
    assert.deepEqual(receivedPayload, {
      title: "  Checkout timeout  ",
      service: "  Payment Service ",
      severity: "Critical",
      status: "Investigating",
    });
    assert.equal(res.body.title, "Checkout timeout");
    assert.equal(res.body.service, "Payment Service");
    assert.equal(res.body.severity, "Critical");
    assert.equal(res.body.status, "Investigating");
  });

  it("POST /api/incidents applies defaults when severity and status are omitted", async () => {
    Incident.create = async (payload) => {
      const doc = new Incident(payload);
      await doc.validate();
      return {
        _id: "def456",
        title: doc.title,
        service: doc.service,
        severity: doc.severity,
        status: doc.status,
      };
    };

    const res = await requestJson(
      server,
      "POST",
      "/api/incidents",
      {
        title: "Queue lag",
        service: "Worker Service",
      },
      AUTH_HEADER
    );

    assert.equal(res.status, 201);
    assert.equal(res.body.severity, "Medium");
    assert.equal(res.body.status, "Open");
  });

  it("POST /api/incidents returns 400 when required fields are missing", async () => {
    Incident.create = async (payload) => {
      const doc = new Incident(payload);
      await doc.validate();
      return doc;
    };

    const res = await requestJson(
      server,
      "POST",
      "/api/incidents",
      {
        severity: "High",
      },
      AUTH_HEADER
    );

    assert.equal(res.status, 400);
    assert.equal(typeof res.body.error, "string");
    assert.ok(res.body.error.includes("title"));
    assert.ok(res.body.error.includes("service"));
  });

  it("POST /api/incidents returns 400 on invalid severity enum", async () => {
    Incident.create = async (payload) => {
      const doc = new Incident(payload);
      await doc.validate();
      return doc;
    };

    const res = await requestJson(
      server,
      "POST",
      "/api/incidents",
      {
        title: "Bad severity test",
        service: "API Gateway",
        severity: "Extreme",
      },
      AUTH_HEADER
    );

    assert.equal(res.status, 400);
    assert.equal(typeof res.body.error, "string");
  });

  it("POST /api/incidents returns 400 on CastError", async () => {
    Incident.create = async () => {
      throw new mongoose.Error.CastError("String", { bad: true }, "title");
    };

    const res = await requestJson(
      server,
      "POST",
      "/api/incidents",
      {
        title: { bad: true },
        service: "API Gateway",
      },
      AUTH_HEADER
    );

    assert.equal(res.status, 400);
    assert.equal(typeof res.body.error, "string");
  });

  it("POST /api/incidents returns 500 on unexpected error", async () => {
    const originalError = console.error;
    console.error = () => {};
    try {
      Incident.create = async () => {
        throw new Error("Unexpected failure");
      };

      const res = await requestJson(
        server,
        "POST",
        "/api/incidents",
        {
          title: "Server error test",
          service: "API Gateway",
        },
        AUTH_HEADER
      );

      assert.equal(res.status, 500);
      assert.equal(res.body.error, "Could not save incident");
    } finally {
      console.error = originalError;
    }
  });

  it("PATCH /api/incidents/:id updates status to Investigating or Resolved", async () => {
    const validId = new mongoose.Types.ObjectId().toString();
    const calls = [];

    Incident.findByIdAndUpdate = async (id, update, options) => {
      calls.push({ id, update, options });
      return {
        _id: id,
        title: "Gateway latency",
        service: "API Gateway",
        severity: "High",
        status: update.status,
      };
    };

    const res1 = await requestJson(
      server,
      "PATCH",
      `/api/incidents/${validId}`,
      {
        status: "Investigating",
      },
      AUTH_HEADER
    );
    assert.equal(res1.status, 200);
    assert.equal(res1.body._id, validId);
    assert.equal(res1.body.status, "Investigating");

    const res2 = await requestJson(
      server,
      "PATCH",
      `/api/incidents/${validId}`,
      {
        status: "Resolved",
      },
      AUTH_HEADER
    );
    assert.equal(res2.status, 200);
    assert.equal(res2.body.status, "Resolved");

    assert.equal(calls.length, 2);
    assert.deepEqual(calls[0].options, { returnDocument: "after", runValidators: true });
    assert.deepEqual(calls[1].update, { status: "Resolved" });
  });

  it("PATCH /api/incidents/:id returns 400 for invalid ObjectId", async () => {
    let called = false;
    Incident.findByIdAndUpdate = async () => {
      called = true;
      return null;
    };

    const res = await requestJson(
      server,
      "PATCH",
      "/api/incidents/not-a-valid-id",
      {
        status: "Resolved",
      },
      AUTH_HEADER
    );

    assert.equal(res.status, 400);
    assert.equal(res.body.error, "Invalid incident ID");
    assert.equal(called, false);
  });

  it("PATCH /api/incidents/:id returns 400 for invalid, missing, or non-string status", async () => {
    const validId = new mongoose.Types.ObjectId().toString();
    let called = false;
    Incident.findByIdAndUpdate = async () => {
      called = true;
      return null;
    };

    for (const payload of [{ status: "Closed" }, {}, { status: 123 }]) {
      const res = await requestJson(
        server,
        "PATCH",
        `/api/incidents/${validId}`,
        payload,
        AUTH_HEADER
      );
      assert.equal(res.status, 400);
      assert.ok(res.body.error.includes("Status must be one of:"));
    }

    assert.equal(called, false);
  });

  it("PATCH /api/incidents/:id returns 404 when incident does not exist", async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    Incident.findByIdAndUpdate = async () => null;

    const res = await requestJson(
      server,
      "PATCH",
      `/api/incidents/${missingId}`,
      {
        status: "Resolved",
      },
      AUTH_HEADER
    );

    assert.equal(res.status, 404);
    assert.equal(res.body.error, "Incident not found");
  });

  it("PATCH /api/incidents/:id returns 500 on unexpected error", async () => {
    const validId = new mongoose.Types.ObjectId().toString();
    const originalError = console.error;
    console.error = () => {};
    try {
      Incident.findByIdAndUpdate = async () => {
        throw new Error("DB write failed");
      };

      const res = await requestJson(
        server,
        "PATCH",
        `/api/incidents/${validId}`,
        {
          status: "Investigating",
        },
        AUTH_HEADER
      );

      assert.equal(res.status, 500);
      assert.equal(res.body.error, "Could not update incident status");
    } finally {
      console.error = originalError;
    }
  });
});
