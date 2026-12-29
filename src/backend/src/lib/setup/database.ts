import pg from "pg";

let pool: pg.Pool;

const connect = async (connectionString: string) => {
  pool = new pg.Pool({ connectionString, connectionTimeoutMillis: 10_000 });
  const client = await pool.connect();
  client.release();
  console.log("Connected to database");
};

const getPool = () => pool;

export const isUniqueViolation = (error: unknown): boolean =>
  error instanceof pg.DatabaseError && error.code === "23505";

export default { connect, getPool };
