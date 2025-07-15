import database from "../lib/setup/database.js";

export interface User {
  id: number;
  email: string;
  password: string | null;
  google_id: string | null;
  role: "admin" | "user";
}

const userColumns = "id, email, password, google_id, role";

export const findUserByEmail = async (email: string): Promise<User | null> => {
  const result = await database.getPool().query(`SELECT ${userColumns} FROM users WHERE email = $1`, [email]);
  return result.rows[0] ?? null;
};

export const findUserById = async (id: number): Promise<User | null> => {
  const result = await database.getPool().query(`SELECT ${userColumns} FROM users WHERE id = $1`, [id]);
  return result.rows[0] ?? null;
};

export const findOrCreateGoogleUser = async (googleId: string, email: string): Promise<User | null> => {
  const pool = database.getPool();
  const existing = await pool.query(`SELECT ${userColumns} FROM users WHERE google_id = $1`, [googleId]);
  if (existing.rows[0]) return existing.rows[0];
  const result = await pool.query(
    `INSERT INTO users (email, google_id) VALUES ($1, $2)
     ON CONFLICT (email) DO UPDATE SET google_id = EXCLUDED.google_id WHERE users.google_id IS NULL
     RETURNING ${userColumns}`,
    [email, googleId]
  );
  return result.rows[0] ?? null;
};
