/**
 * Crea/actualiza el Super Admin en el servidor de Render.
 * Requiere SETUP_SECRET configurado en Render y el endpoint /api/auth/bootstrap desplegado.
 *
 * Uso:
 *   npm run setup-remote
 */
const API_URL = process.env.RENDER_API_URL || 'https://conteo-lwz1.onrender.com/api';
const SETUP_SECRET = process.env.SETUP_SECRET || 'conteo-setup-2024';

const payload = {
  name: 'Samuel Chim',
  email: 'samuchim10@gmail.com',
  password: 'samuel',
  secret: SETUP_SECRET,
};

const run = async () => {
  const res = await fetch(`${API_URL}/auth/bootstrap`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  console.log(res.status, data);

  if (!res.ok) {
    process.exit(1);
  }
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
