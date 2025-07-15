import database from "../lib/setup/database.js";

export interface ContactInput {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  message: string;
}

export interface Contact extends ContactInput {
  id: number;
  createdAt: Date;
}

export const createContact = async (input: ContactInput): Promise<Contact> => {
  const result = await database.getPool().query(
    `INSERT INTO contacts (first_name, last_name, email, phone, message)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, first_name AS "firstName", last_name AS "lastName", email, phone, message, created_at AS "createdAt"`,
    [input.firstName, input.lastName, input.email, input.phone || null, input.message]
  );
  return result.rows[0];
};
