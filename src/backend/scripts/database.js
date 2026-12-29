import pg from "pg";

const DATABASE = process.env.DATABASE || "postgresql://localhost:5432/livinvicta";

const pool = new pg.Pool({ connectionString: DATABASE, connectionTimeoutMillis: 10_000 });

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name TEXT UNIQUE NOT NULL
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        category TEXT NOT NULL,
        before_image TEXT,
        after_image TEXT,
        gallery TEXT[] NOT NULL DEFAULT '{}',
        features TEXT[] NOT NULL DEFAULT '{}',
        location TEXT NOT NULL,
        price TEXT NOT NULL,
        availability TEXT NOT NULL,
        featured BOOLEAN NOT NULL DEFAULT false,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CHECK ((before_image IS NULL) = (after_image IS NULL))
      )
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_projects_created_at ON projects (created_at)
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS contacts (
        id SERIAL PRIMARY KEY,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT,
        message TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await client.query(`
      DROP TABLE IF EXISTS session
    `);

    await client.query(`
      DROP TABLE IF EXISTS users
    `);

    console.log("Database migration complete");
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
