import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

// Our "timestamp" columns (without time zone) hold UTC wall-clock times.
// Make every connection of this pool run in UTC, so CURRENT_TIMESTAMP
// writes UTC even when the DB server uses local time (home dev DB),
// and read those columns back as UTC. App pool only: the Geo pool
// keeps its own settings.
const appTypes = new pg.TypeOverrides();
const TIMESTAMP_OID = 1114; // PostgreSQL type id of "timestamp without time zone"
appTypes.setTypeParser(
  TIMESTAMP_OID,
  (value) => new Date(value.replace(" ", "T") + "Z"),
);

const pool = new pg.Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_APP_NAME,
  password: process.env.DB_PASSWD,
  port: process.env.DB_PORT,
  types: appTypes,
  options: "-c TimeZone=UTC",
});

// Errors on idle clients are recoverable: the pool discards the broken client.
// Log instead of exiting so a transient DB hiccup does not kill the server.
pool.on("error", (err) => {
  console.error("Unexpected error on idle database client:", err.message);
});

export default pool;

//
