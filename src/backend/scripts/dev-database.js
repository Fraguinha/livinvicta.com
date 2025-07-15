import bcrypt from "bcryptjs";
import pg from "pg";

const DATABASE = process.env.DATABASE || "postgresql://localhost:5432/livinvicta";

const pool = new pg.Pool({ connectionString: DATABASE, connectionTimeoutMillis: 10_000 });

const categories = ["Apartments", "Suites", "Rooms", "Renovations"];

const projects = [
  {
    id: "apartment-1",
    title: "Modern City Apartment",
    description: "A stylish apartment in the heart of Porto, featuring open living spaces, a balcony with city views, and modern amenities.",
    category: "Apartments",
    features: ["2 bedrooms", "1 bathroom", "Open kitchen/living area", "Balcony with city view", "Underground parking"],
    location: "Porto, Portugal",
    price: "350,000 €",
    availability: "Available",
    featured: true,
  },
  {
    id: "suite-1",
    title: "Luxury Suite in Boutique Hotel",
    description: "An elegant suite with premium furnishings, spa bathroom, and access to exclusive hotel amenities in Lisbon.",
    category: "Suites",
    features: ["King-size bed", "Spa bathroom", "Private terrace", "Room service", "Access to pool & gym"],
    location: "Lisbon, Portugal",
    price: "220 €/night",
    availability: "Booked",
    featured: true,
  },
  {
    id: "room-1",
    title: "Cozy Student Room",
    description: "A comfortable and affordable room ideal for students, close to the university and public transport in Braga.",
    category: "Rooms",
    features: ["Single bed", "Desk & chair", "Shared kitchen", "High-speed internet", "Laundry facilities"],
    location: "Braga, Portugal",
    price: "350 €/month",
    availability: "Available",
    featured: true,
  },
  {
    id: "renovation-1",
    title: "Historic Townhouse Renovation",
    description: "Complete renovation of a historic townhouse in Coimbra, preserving original features while adding modern comforts.",
    category: "Renovations",
    features: ["Restored facade", "Modern kitchen", "Energy-efficient windows", "Refinished hardwood floors", "Smart home system"],
    location: "Coimbra, Portugal",
    price: "Contact for details",
    availability: "Available",
    featured: false,
  },
];

async function seed() {
  const client = await pool.connect();
  try {
    for (const name of categories) {
      await client.query("INSERT INTO categories (name) VALUES ($1) ON CONFLICT (name) DO NOTHING", [name]);
    }

    for (const project of projects) {
      await client.query(
        `INSERT INTO projects (id, title, description, category, features, location, price, availability, featured)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO NOTHING`,
        [
          project.id,
          project.title,
          project.description,
          project.category,
          project.features,
          project.location,
          project.price,
          project.availability,
          project.featured,
        ]
      );
    }

    await client.query(
      `INSERT INTO users (email, password, role) VALUES ($1, $2, 'admin')
       ON CONFLICT (email) DO UPDATE SET password = EXCLUDED.password, role = 'admin'`,
      ["admin@example.com", await bcrypt.hash("admin", 10)]
    );

    console.log("Development database created");
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error("Development database creation failed:", err);
  process.exit(1);
});
