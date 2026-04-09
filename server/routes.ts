import type { Express, Request, Response } from "express";
import express, { Router } from "express";
import passport from "passport";
import { z } from "zod";
import {
  authUserSchema,
  uploadRequestSchema,
  upsertItemSchema,
} from "../shared/routes.js";
import {
  getDevAuthUser,
  getFrontendUrl,
  isAuthenticated,
  isDevAuthBypassEnabled,
  isOidcConfigured,
} from "./auth.js";
import {
  createItem,
  deleteItem,
  getItemById,
  getItemByFileUrl,
  listItems,
  updateItem,
} from "./storage.js";
import {
  createObjectReadStream,
  createPresignedUpload,
  getObjectMetadata,
  saveLocalObject,
} from "./object-storage.js";

function normalizeItemInput(input: z.infer<typeof upsertItemSchema>) {
  return {
    ...input,
    description: input.description || null,
    date: input.date || null,
    fileUrl: input.fileUrl || null,
    linkUrl: input.linkUrl || null,
    tags: input.tags.map((tag) => tag.trim()).filter(Boolean),
  };
}

export function registerRoutes(app: Express) {
  const router = Router();

  router.get("/auth/user", (req, res) => {
    const payload = authUserSchema.parse({
      isAuthenticated: req.isAuthenticated(),
      user: req.isAuthenticated() ? req.user : null,
    });

    res.json(payload);
  });

  router.get("/items", async (req, res) => {
    const publicOnly = req.query.public === "true";
    const userId = req.isAuthenticated() ? req.user!.id : undefined;

    if (!publicOnly && !userId) {
      return res.status(401).json({ message: "Authentication required." });
    }

    const items = await listItems(publicOnly ? { onlyPublic: true } : { userId });
    res.json(items);
  });

  router.get("/items/:id", async (req, res) => {
    const itemId = Number(req.params.id);
    if (Number.isNaN(itemId)) {
      return res.status(400).json({ message: "Invalid item id." });
    }

    const item = await getItemById(itemId);
    if (!item) {
      return res.status(404).json({ message: "Item not found." });
    }

    const canView =
      item.isPublic || (req.isAuthenticated() && req.user!.id === item.userId);

    if (!canView) {
      return res.status(404).json({ message: "Item not found." });
    }

    return res.json(item);
  });

  router.post("/items", isAuthenticated, async (req: Request, res) => {
    const parsed = upsertItemSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: "Validation failed.",
        issues: parsed.error.flatten(),
      });
    }

    const item = await createItem({
      ...normalizeItemInput(parsed.data),
      userId: req.user!.id,
    });

    return res.status(201).json(item);
  });

  router.put("/items/:id", isAuthenticated, async (req: Request, res) => {
    const itemId = Number(req.params.id);
    if (Number.isNaN(itemId)) {
      return res.status(400).json({ message: "Invalid item id." });
    }

    const parsed = upsertItemSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: "Validation failed.",
        issues: parsed.error.flatten(),
      });
    }

    const item = await updateItem(itemId, req.user!.id, normalizeItemInput(parsed.data));
    if (!item) {
      return res.status(404).json({ message: "Item not found." });
    }

    return res.json(item);
  });

  router.delete("/items/:id", isAuthenticated, async (req: Request, res) => {
    const itemId = Number(req.params.id);
    if (Number.isNaN(itemId)) {
      return res.status(400).json({ message: "Invalid item id." });
    }

    const item = await deleteItem(itemId, req.user!.id);
    if (!item) {
      return res.status(404).json({ message: "Item not found." });
    }

    return res.status(204).send();
  });

  router.post("/uploads/request-url", isAuthenticated, async (req, res) => {
    const parsed = uploadRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: "Validation failed.",
        issues: parsed.error.flatten(),
      });
    }

    const upload = await createPresignedUpload(parsed.data.name, parsed.data.contentType);
    return res.json(upload);
  });

  router.put(
    "/uploads/direct",
    isAuthenticated,
    expressRawUploadMiddleware(),
    async (req: Request, res: Response) => {
      const objectPath = req.query.path;
      const contentType = req.query.contentType;

      if (typeof objectPath !== "string" || !objectPath) {
        return res.status(400).json({ message: "Missing object path." });
      }

      if (typeof contentType !== "string" || !contentType) {
        return res.status(400).json({ message: "Missing content type." });
      }

      const rawBody = req.body;
      if (!Buffer.isBuffer(rawBody) || rawBody.length === 0) {
        return res.status(400).json({ message: "Upload body is required." });
      }

      await saveLocalObject(objectPath, rawBody, contentType);
      return res.status(200).send();
    },
  );

  router.get("/uploads/object", async (req: Request, res: Response) => {
    const objectPath = req.query.path;
    if (typeof objectPath !== "string" || !objectPath) {
      return res.status(400).json({ message: "Missing object path." });
    }

    try {
      const item = await getItemByFileUrl(objectPath);
      const canView =
        !!item && (item.isPublic || (req.isAuthenticated() && req.user!.id === item.userId));

      if (!canView) {
        return res.status(404).json({ message: "File not found." });
      }

      const metadata = await getObjectMetadata(objectPath);
      res.setHeader("Content-Type", metadata.contentType ?? "application/octet-stream");
      res.setHeader("Content-Disposition", "inline");

      const stream = createObjectReadStream(objectPath);
      stream.on("error", () => {
        if (!res.headersSent) {
          res.status(404).json({ message: "File not found." });
        } else {
          res.end();
        }
      });

      stream.pipe(res);
    } catch (error) {
      return res.status(404).json({ message: "File not found." });
    }
  });

  router.get("/login", (req, res, next) => {
    if (isDevAuthBypassEnabled()) {
      req.login(getDevAuthUser(), (error) => {
        if (error) {
          return next(error);
        }

        return res.redirect(`${getFrontendUrl()}/admin`);
      });
      return;
    }

    if (!isOidcConfigured() || !(passport as unknown as { _strategy(name: string): unknown })._strategy("oidc")) {
      return res.status(500).json({
        message:
          "OIDC is not configured. Add OIDC_ISSUER_URL, OIDC_CLIENT_ID, and OIDC_CLIENT_SECRET to your .env file, or enable DEV_AUTH_BYPASS for local development.",
      });
    }

    passport.authenticate("oidc")(req, res, next);
  });

  router.get(
    "/login/callback",
    passport.authenticate("oidc", {
      successReturnToOrRedirect: `${getFrontendUrl()}/admin`,
      failureRedirect: `${getFrontendUrl()}/`,
    }),
  );

  router.get("/logout", (req, res, next) => {
    req.logout((error) => {
      if (error) {
        return next(error);
      }

      req.session.destroy(() => {
        res.redirect(`${getFrontendUrl()}/`);
      });
    });
  });

  app.use("/api", router);
}

function expressRawUploadMiddleware() {
  return express.raw({ type: "*/*", limit: "25mb" });
}
