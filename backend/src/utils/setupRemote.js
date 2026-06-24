/**
 * Crea/actualiza el Super Admin en el servidor de Render.
 *
 * Requisitos en Render (Environment):
 *   SETUP_SECRET = mismo valor que uses aquí
 *   JWT_SECRET   = tu clave JWT (no es lo mismo que SETUP_SECRET)
 *
 * Uso:
 *   set SETUP_SECRET=conteo-setup-2024
 *   npm run setup-remote
 */
const API_URL = (process.env.RENDER_API_URL || 'https://conteo-lwz1.onrender.com/api').replace(/\/$/, '');
const SETUP_SECRET = process.env.SETUP_SECRET || 'conteo-setup-2024';

const payload = {
  name: 'Samuel Chim',
  email: 'samuchim10@gmail.com',
  password: 'samuel',
  secret: SETUP_SECRET,
};

const run = async () => {
  const url = `${API_URL}/auth/bootstrap`;
  console.log('POST', url);

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const raw = await res.text();
  let data;

  try {
    data = JSON.parse(raw);
  } catch {
    console.error(`Respuesta no JSON (${res.status}):`);
    console.error(raw.slice(0, 500));
    console.error('\nPosibles causas:');
    console.error('- El backend en Render aún no tiene el endpoint /api/auth/bootstrap (haz git push)');
    console.error('- RENDER_API_URL incorrecta (debe terminar en /api)');
    console.error('- Render devolviendo HTML de error o página de inicio');
    process.exit(1);
  }

  console.log(res.status, data);

  if (!res.ok) {
    if (res.status === 401) {
      console.error('\nSETUP_SECRET incorrecto. En Render → Environment agrega:');
      console.error(`SETUP_SECRET=${SETUP_SECRET}`);
      console.error('Luego redeploy y vuelve a ejecutar npm run setup-remote');
    }
    process.exit(1);
  }

  console.log('\nSuper Admin listo: samuchim10@gmail.com / samuel');
};

run().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
