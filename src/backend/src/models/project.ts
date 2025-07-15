import database from "../lib/setup/database.js";

export interface Project {
  id: string;
  title: string;
  description: string;
  category: string;
  before_image: string | null;
  after_image: string | null;
  gallery: string[];
  features: string[];
  location: string;
  price: string;
  availability: string;
  featured: boolean;
}

const projectColumns =
  "id, title, description, category, before_image, after_image, gallery, features, location, price, availability, featured";

const updatableColumns = [
  "id",
  "title",
  "description",
  "category",
  "before_image",
  "after_image",
  "gallery",
  "features",
  "location",
  "price",
  "availability",
  "featured",
] as const satisfies readonly (keyof Project)[];

export const findProjects = async (category?: string): Promise<Project[]> => {
  const result = category
    ? await database.getPool().query(
        `SELECT ${projectColumns} FROM projects WHERE category = $1 ORDER BY created_at`,
        [category]
      )
    : await database.getPool().query(`SELECT ${projectColumns} FROM projects ORDER BY created_at`);
  return result.rows;
};

export const findFeaturedProjects = async (): Promise<Project[]> => {
  const result = await database.getPool().query(
    `SELECT ${projectColumns} FROM projects WHERE featured ORDER BY created_at`
  );
  return result.rows;
};

export const findProjectById = async (id: string): Promise<Project | null> => {
  const result = await database.getPool().query(`SELECT ${projectColumns} FROM projects WHERE id = $1`, [id]);
  return result.rows[0] ?? null;
};

export const createProject = async (input: Project): Promise<Project> => {
  const result = await database.getPool().query(
    `INSERT INTO projects (${updatableColumns.join(", ")})
     VALUES (${updatableColumns.map((_, idx) => `$${idx + 1}`).join(", ")})
     RETURNING ${projectColumns}`,
    updatableColumns.map((column) => input[column])
  );
  return result.rows[0];
};

export const updateProject = async (id: string, changes: Partial<Project>): Promise<Project | null> => {
  const columns = updatableColumns.filter((column) => changes[column] !== undefined);
  const assignments = columns.map((column, idx) => `${column} = $${idx + 2}`);
  const result = await database.getPool().query(
    `UPDATE projects SET ${[...assignments, "updated_at = NOW()"].join(", ")}
     WHERE id = $1 RETURNING ${projectColumns}`,
    [id, ...columns.map((column) => changes[column])]
  );
  return result.rows[0] ?? null;
};

export const deleteProject = async (id: string): Promise<Project | null> => {
  const result = await database.getPool().query(`DELETE FROM projects WHERE id = $1 RETURNING ${projectColumns}`, [id]);
  return result.rows[0] ?? null;
};
