import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: number;
      };
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({
      message: "You need to log in to perform this action.",
    });
    return;
  }

  const token = authHeader.split(" ")[1];
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    res.status(500).json({
      message: "JWT_SECRET is not configured.",
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, secret) as { userId: number };

    req.user = {
      userId: decoded.userId,
    };

    next();
  } catch {
    res.status(401).json({
      message: "Your session has expired. Please log in again.",
    });
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    next();
    return;
  }

  const token = authHeader.split(" ")[1];
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    next();
    return;
  }

  try {
    const decoded = jwt.verify(token, secret) as { userId: number };

    req.user = {
      userId: decoded.userId,
    };
  } catch {
    // Invalid token: continue as an unauthenticated visitor.
  }

  next();
}
