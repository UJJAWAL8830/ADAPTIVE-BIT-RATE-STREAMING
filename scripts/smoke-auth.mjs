import assert from "node:assert/strict";
import crypto from "node:crypto";
import { pool } from "../services/auth/dist/db/index.js";

const base = "http://127.0.0.1:8080";
const email = `smoke-${crypto.randomUUID()}@example.test`;
const password = "smoke-test-password-123";
const request = (path, options = {}) => fetch(base + path, { redirect: "manual", ...options });
const post = (path, body, cookie) => request(path, {
  method: "POST",
  headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
  body: JSON.stringify(body),
});
const cookies = response => response.headers.getSetCookie().map(value => value.split(";")[0]).join("; ");

try {
  let response = await request("/health");
  assert.equal(response.status, 200);

  response = await post("/api/initiate", {});
  assert.equal(response.status, 401);

  response = await post("/auth/register", { email, name: "Smoke Test", password });
  assert.equal(response.status, 201);
  const firstCookies = cookies(response);
  assert.match(firstCookies, /access_token=/);
  assert.match(firstCookies, /refresh_token=/);
  const registered = await response.json();
  assert.equal(registered.user.email, email);

  response = await request("/auth/me", { headers: { cookie: firstCookies } });
  assert.equal(response.status, 200);

  response = await post("/api/initiate", {}, firstCookies);
  assert.equal(response.status, 400);

  response = await post("/auth/login", { email, password: "wrong-password" });
  assert.equal(response.status, 401);

  response = await post("/auth/refresh", {}, firstCookies);
  assert.equal(response.status, 200);
  const secondCookies = cookies(response);
  assert.notEqual(secondCookies, firstCookies);

  response = await post("/auth/refresh", {}, firstCookies);
  assert.equal(response.status, 401);

  response = await post("/auth/logout", {}, secondCookies);
  assert.equal(response.status, 200);

  response = await post("/auth/refresh", {}, secondCookies);
  assert.equal(response.status, 401);

  response = await post("/auth/login", { email, password });
  assert.equal(response.status, 200);
  const finalCookies = cookies(response);
  response = await post("/auth/logout", {}, finalCookies);
  assert.equal(response.status, 200);

  response = await request("/auth/google");
  assert.equal(response.status, 503);

  process.stdout.write("Auth gateway smoke test passed: register, login, me, protected upload forwarding, refresh rotation, replay rejection, logout, Google configuration gate.\n");
} finally {
  await pool.query("DELETE FROM users WHERE email = $1", [email]);
  await pool.end();
}
