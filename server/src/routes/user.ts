import { Router } from "express";
import { pool } from "../db";
import bcrypt from "bcryptjs";
import { requireAuth } from "../middleware/auth";

const router = Router();

const AVATARS = [
  "/images/avatars/male-1.svg",
  "/images/avatars/male-2.svg",
  "/images/avatars/female-1.svg",
  "/images/avatars/female-2.svg",
  "/images/avatars/default.svg",
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const USER_FIELDS = `
  id,
  first_name AS "firstName",
  last_name AS "lastName",
  email,
  bio,
  avatar`;

interface ProfileData {
  firstName: string;
  lastName: string;
  email: string;
  bio: string;
  avatar: string;
}

interface FieldError {
  field: string;
  message: string;
}

// Връща или валидни данни, или грешка с името на полето
function parseProfile(body: unknown): ProfileData | FieldError {
  const { firstName, lastName, email, bio, avatar } = (body ?? {}) as Record<
    string,
    unknown
  >;

  const first = typeof firstName === "string" ? firstName.trim() : "";
  if (first.length === 0 || first.length > 50) {
    return {
      field: "firstName",
      message: "First name is required (up to 50 characters).",
    };
  }

  const last = typeof lastName === "string" ? lastName.trim() : "";
  if (last.length === 0 || last.length > 50) {
    return {
      field: "lastName",
      message: "Last name is required (up to 50 characters).",
    };
  }

  const mail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(mail) || mail.length > 254) {
    return { field: "email", message: "Please enter a valid email address." };
  }

  const about = typeof bio === "string" ? bio.trim() : "";
  if (about.length > 160) {
    return { field: "bio", message: "Bio must be up to 160 characters." };
  }

  if (typeof avatar !== "string" || !AVATARS.includes(avatar)) {
    return {
      field: "avatar",
      message: "Please choose one of the available avatars.",
    };
  }

  return {
    firstName: first,
    lastName: last,
    email: mail,
    bio: about,
    avatar,
  };
}

const isFieldError = (value: ProfileData | FieldError): value is FieldError =>
  "field" in value;

router.get("/me", requireAuth, async (req, res) => {
  try {
    const userId = req.user!.userId;

    const { rows } = await pool.query(
      `SELECT ${USER_FIELDS} FROM users WHERE id = $1`,
      [userId],
    );

    if (rows.length === 0) {
      res.sendStatus(404);
      return;
    }

    res.json(rows[0]);
  } catch (error) {
    console.error("Get current user error:", error);
    res.status(500).json({
      message: "Could not load user profile.",
    });
  }
});

router.patch("/me", requireAuth, async (req, res) => {
  try {
    const userId = req.user!.userId;

    const parsed = parseProfile(req.body);
    if (isFieldError(parsed)) {
      return res.status(400).json(parsed);
    }

    const taken = await pool.query(
      "SELECT 1 FROM users WHERE email = $1 AND id <> $2",
      [parsed.email, userId],
    );
    if (taken.rows.length > 0) {
      return res.status(409).json({
        field: "email",
        message: "An account with this email already exists.",
      });
    }

    const { rows } = await pool.query(
      `UPDATE users
       SET first_name = $1, last_name = $2, email = $3, bio = $4, avatar = $5
       WHERE id = $6
       RETURNING ${USER_FIELDS}`,
      [
        parsed.firstName,
        parsed.lastName,
        parsed.email,
        parsed.bio,
        parsed.avatar,
        userId,
      ],
    );

    if (rows.length === 0) {
      return res.sendStatus(404);
    }
    return res.json(rows[0]);
  } catch (error) {
    // Два едновременни запитвания с един имейл: UNIQUE в базата го хваща
    if ((error as { code?: string }).code === "23505") {
      return res.status(409).json({
        field: "email",
        message: "An account with this email already exists.",
      });
    }

    console.error("Update profile error:", error);
    return res.status(500).json({ message: "Could not update your profile." });
  }
});

// Смяна на парола: изисква сегашната
router.patch("/password", requireAuth, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { currentPassword, newPassword } = (req.body ?? {}) as Record<
      string,
      unknown
    >;

    if (typeof currentPassword !== "string" || currentPassword.length === 0) {
      return res.status(400).json({
        field: "currentPassword",
        message: "Please enter your current password.",
      });
    }
    if (typeof newPassword !== "string" || newPassword.length < 8) {
      return res.status(400).json({
        field: "newPassword",
        message: "New password must be at least 8 characters long.",
      });
    }
    // bcrypt пренебрегва всичко след 72-рия байт, затова не допускаме по-дълги
    if (newPassword.length > 72) {
      return res.status(400).json({
        field: "newPassword",
        message: "New password must be up to 72 characters long.",
      });
    }
    if (newPassword === currentPassword) {
      return res.status(400).json({
        field: "newPassword",
        message: "The new password must be different from the current one.",
      });
    }

    const { rows } = await pool.query(
      "SELECT password_hash FROM users WHERE id = $1",
      [userId],
    );
    if (rows.length === 0) {
      return res.sendStatus(404);
    }

    const matches = await bcrypt.compare(
      currentPassword,
      rows[0].password_hash,
    );
    if (!matches) {
      // 400, а не 401, за да не се чете като изтекла сесия
      return res.status(400).json({
        field: "currentPassword",
        message: "The current password is incorrect.",
      });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await pool.query("UPDATE users SET password_hash = $1 WHERE id = $2", [
      passwordHash,
      userId,
    ]);

    return res.sendStatus(204);
  } catch (error) {
    console.error("Change password error:", error);
    return res.status(500).json({ message: "Could not change your password." });
  }
});

export default router;
