import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { accounts, users } from "../db/schema.js";

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export const userRepository = {
  async findByEmail(email: string) {
    const [user] = await db.select().from(users)
      .where(eq(sql`lower(${users.email})`, normalizeEmail(email))).limit(1);
    return user ?? null;
  },

  async findById(userId: string) {
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    return user ?? null;
  },

  async findByProviderAccount(provider: string, providerAccountId: string) {
    const [row] = await db.select({ user: users }).from(accounts)
      .innerJoin(users, eq(accounts.userId, users.id))
      .where(and(eq(accounts.provider, provider), eq(accounts.providerAccountId, providerAccountId)))
      .limit(1);
    return row?.user ?? null;
  },

  async createLocalUser(input: { email: string; name: string; passwordHash: string }) {
    const [user] = await db.insert(users).values({
      email: normalizeEmail(input.email),
      name: input.name,
      passwordHash: input.passwordHash,
    }).returning();
    return user;
  },

  async upsertOAuthUser(input: { provider: string; providerAccountId: string; email: string; name: string }) {
    return db.transaction(async (tx) => {
      const [linked] = await tx.select({ user: users }).from(accounts)
        .innerJoin(users, eq(accounts.userId, users.id))
        .where(and(eq(accounts.provider, input.provider), eq(accounts.providerAccountId, input.providerAccountId)))
        .limit(1);
      if (linked) return { kind: "existing" as const, user: linked.user };

      const [sameEmail] = await tx.select().from(users)
        .where(eq(sql`lower(${users.email})`, normalizeEmail(input.email))).limit(1);
      if (sameEmail) return { kind: "link_required" as const, user: sameEmail };

      const [user] = await tx.insert(users).values({
        email: normalizeEmail(input.email), name: input.name,
      }).returning();
      await tx.insert(accounts).values({
        userId: user.id, provider: input.provider, providerAccountId: input.providerAccountId,
      });
      return { kind: "created" as const, user };
    });
  },

  async linkOAuthAccount(userId: string, provider: string, providerAccountId: string) {
    await db.insert(accounts).values({ userId, provider, providerAccountId }).onConflictDoNothing();
    const linked = await this.findByProviderAccount(provider, providerAccountId);
    return linked?.id === userId;
  },

  async setPasswordHash(userId: string, passwordHash: string) {
    const [user] = await db.update(users).set({ passwordHash, updatedAt: new Date() })
      .where(and(eq(users.id, userId), isNull(users.passwordHash))).returning();
    return user ?? null;
  },
};
