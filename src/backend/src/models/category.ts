import database from "../lib/setup/database.js";

export const findCategoryNames = async (): Promise<string[]> => {
  const result = await database.getPool().query<{ name: string }>("SELECT name FROM categories ORDER BY id");
  return result.rows.map((row) => row.name);
};

export const createCategory = async (name: string): Promise<boolean> => {
  const result = await database.getPool().query(
    "INSERT INTO categories (name) VALUES ($1) ON CONFLICT (name) DO NOTHING",
    [name]
  );
  return (result.rowCount ?? 0) > 0;
};

export const renameCategory = async (oldName: string, newName: string): Promise<boolean> => {
  const result = await database.getPool().query("UPDATE categories SET name = $2 WHERE name = $1", [oldName, newName]);
  return (result.rowCount ?? 0) > 0;
};

export const deleteCategory = async (name: string): Promise<boolean> => {
  const result = await database.getPool().query("DELETE FROM categories WHERE name = $1", [name]);
  return (result.rowCount ?? 0) > 0;
};
