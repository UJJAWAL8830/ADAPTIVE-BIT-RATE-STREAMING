import { z } from "zod";

export const registerSchema = z.object({
  email: z.email().transform(value => value.trim().toLowerCase()),
  name: z.string().trim().min(1).max(150),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export const passwordSchema = z.object({
  password: z.string().min(8).max(128),
});
