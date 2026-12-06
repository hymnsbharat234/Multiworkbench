import { Router } from "express";
import { getSettingsController } from "../controllers/settings.controller.js";

const router = Router();

router.get("/", getSettingsController);

export default router;
