import { Router } from "express";
import { authController } from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();
router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/refresh", authController.refresh);
router.post("/logout", authController.logout);
router.get("/me", requireAuth, authController.me);
router.post("/password", requireAuth, authController.setPassword);
router.get("/google", authController.googleStart);
router.get("/google/link", requireAuth, authController.googleLinkStart);
router.get("/google/callback", authController.googleCallback);

export default router;
