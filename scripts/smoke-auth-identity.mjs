import assert from "node:assert/strict";
import crypto from "node:crypto";
import { pool } from "../services/auth/dist/db/index.js";
import { userRepository } from "../services/auth/dist/repositories/user.repository.js";

const id = crypto.randomUUID();
const localEmail = `local-${id}@example.test`;
const googleEmail = `google-${id}@example.test`;

try {
  const local = await userRepository.createLocalUser({
    email: localEmail, name: "Local Test", passwordHash: "test-only-hash",
  });
  let result = await userRepository.upsertOAuthUser({
    provider: "google", providerAccountId: `local-${id}`, email: localEmail, name: "Local Test",
  });
  assert.equal(result.kind, "link_required");
  assert.equal(result.user.id, local.id);

  assert.equal(await userRepository.linkOAuthAccount(local.id, "google", `local-${id}`), true);
  result = await userRepository.upsertOAuthUser({
    provider: "google", providerAccountId: `local-${id}`, email: localEmail, name: "Local Test",
  });
  assert.equal(result.kind, "existing");
  assert.equal(result.user.id, local.id);

  const first = await userRepository.upsertOAuthUser({
    provider: "google", providerAccountId: `google-${id}`, email: googleEmail, name: "Google Test",
  });
  assert.equal(first.kind, "created");
  const second = await userRepository.upsertOAuthUser({
    provider: "google", providerAccountId: `google-${id}`, email: googleEmail, name: "Google Test",
  });
  assert.equal(second.kind, "existing");
  assert.equal(second.user.id, first.user.id);
  process.stdout.write("Identity smoke test passed: explicit linking and returning Google sign-in preserve users.id.\n");
} finally {
  await pool.query("DELETE FROM users WHERE email IN ($1, $2)", [localEmail, googleEmail]);
  await pool.end();
}
