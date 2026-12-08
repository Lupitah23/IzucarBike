import mysql from 'mysql2/promise';
import 'dotenv/config';
import { readFileSync } from 'node:fs';

const caPath = process.env.DB_CA_PATH?.trim();
const caCertificate = process.env.DB_CA_CERT?.replace(/\\n/g, '\n');
const ssl = process.env.DB_SSL === 'true'
  ? {
      minVersion: 'TLSv1.2',
      ...(caCertificate ? { ca: caCertificate } : caPath ? { ca: readFileSync(caPath) } : {})
    }
  : undefined;

export const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'cicloregistro',
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
  waitForConnections: true,
  charset: 'utf8mb4',
  ...(ssl ? { ssl } : {})
});

export async function checkDatabase() {
  const [rows] = await pool.query('SELECT 1 AS ok, DATABASE() AS database_name');
  return rows[0];
}
