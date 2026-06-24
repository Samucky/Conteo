# Sistema de Auditoría de Inventario

Aplicación empresarial full stack para auditoría de inventario con escaneo por cámara, roles jerárquicos, 3 conteos diarios por área y reportes Excel.

## Stack

| Capa | Tecnología |
|------|------------|
| Frontend | React Native + Expo (expo-camera) |
| Backend | Node.js + Express (JavaScript) |
| Base de datos | MongoDB Atlas + Mongoose |
| Reportes | ExcelJS |

## Estructura del proyecto

```
conteo2.0/
├── backend/          # API REST Express
│   ├── server.js
│   └── src/
│       ├── config/   # Conexión MongoDB
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       ├── services/ # Generación Excel
│       └── utils/
└── frontend/         # App móvil Expo
    ├── App.js
    └── src/
        ├── api/
        ├── components/
        ├── context/
        ├── navigation/
        ├── screens/
        └── theme/
```

## Roles

| Rol | Permisos |
|-----|----------|
| **Super Admin** | Crea Admins, define Áreas globales, genera reportes |
| **Admin** | Crea Usuarios y los asigna a Áreas, genera reportes de tienda |
| **Usuario** | Escanea SKUs, registra productos y realiza 3 conteos diarios en su área |

## Reglas de negocio

- **Prefijo SKU → Categoría**: El inicio numérico del SKU determina la categoría (ej. `101-ABC` → prefijo `1` → Herramientas).
- **3 conteos diarios**: Secuenciales (1 → 2 → 3) por área.
- **Discrepancias**: Si `contado < esperado`, modal bloqueante obliga clasificar como **Robo** o **Venta**.
- **Escaneo obligatorio**: Toda interacción con SKUs usa la cámara (expo-camera).

## Instalación

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# Edita .env con tu MONGODB_URI y JWT_SECRET
npm run seed    # Datos demo
npm run dev
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env
# Cambia EXPO_PUBLIC_API_URL a la IP de tu máquina (no localhost en dispositivo físico)
npx expo start
```

### Credenciales demo (post seed)

| Rol | Email | Contraseña |
|-----|-------|------------|
| Super Admin | superadmin@conteo.com | admin123 |
| Admin | admin@conteo.com | admin123 |
| Usuario | usuario@conteo.com | admin123 |

## API Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/auth/login` | Inicio de sesión |
| GET | `/api/areas` | Listar áreas |
| POST | `/api/areas` | Crear área (Super Admin) |
| GET | `/api/categories/resolve-sku/:sku` | Resolver categoría por prefijo |
| POST | `/api/products` | Registrar producto |
| GET | `/api/counts/daily-status` | Estado de conteos del día |
| POST | `/api/counts/session/start` | Iniciar conteo 1/2/3 |
| POST | `/api/counts/record` | Registrar línea de conteo |
| GET | `/api/reports/monthly` | Descargar Excel mensual |

## Reporte Excel

Columnas generadas automáticamente:

- Fecha
- Hora del conteo (1, 2 o 3)
- SKU
- Categoría
- Cantidad
- Tipo de Movimiento (Conteo / Robo / Venta)
- Usuario

## UI/UX

- Paleta oscura elegante (`#1A1A2E`) con acentos `#E94560`
- Sistema de alertas unificado (sin `Alert.alert` nativo)
- Modal de discrepancia bloqueante con opciones Robo/Venta
- Navegación por tabs según rol

## Depuración

- Backend: `npm run dev` con nodemon
- Frontend: Expo DevTools + React Native Debugger
- Verifica que `EXPO_PUBLIC_API_URL` apunte a la IP LAN correcta
- MongoDB Atlas: whitelist de IP y URI en `.env`
