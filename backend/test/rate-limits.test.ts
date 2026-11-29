import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { loginRateLimit, registrationRateLimit } from "../src/rate-limits.js";

async function withServer(app: express.Express, run: (url: string) => Promise<void>) {
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Test server did not bind to a TCP port");
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test("login throttles repeated failed attempts but does not count successful sign-ins", async () => {
  const app = express();
  app.post("/login", loginRateLimit, (req, res) => res.status(req.get("x-test-success") ? 200 : 401).json({ ok: true }));
  await withServer(app, async (url) => {
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const successful = await fetch(url + "/login", { method: "POST", headers: { "x-test-success": "1" } });
      assert.equal(successful.status, 200);
    }
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await fetch(url + "/login", { method: "POST" });
      assert.equal(response.status, 401);
    }
    const blocked = await fetch(url + "/login", { method: "POST" });
    assert.equal(blocked.status, 429);
    assert.ok(blocked.headers.get("ratelimit-limit"));
  });
});

test("registration throttles account creation attempts", async () => {
  const app = express();
  app.post("/register", registrationRateLimit, (_req, res) => res.status(201).json({ created: true }));
  await withServer(app, async (url) => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await fetch(url + "/register", { method: "POST" });
      assert.equal(response.status, 201);
    }
    const blocked = await fetch(url + "/register", { method: "POST" });
    assert.equal(blocked.status, 429);
    assert.ok(blocked.headers.get("ratelimit-limit"));
  });
});
