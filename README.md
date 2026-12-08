# CICLOREGISTRO PWA

Prototipo funcional en React + Node.js para el 2.º Reto Bike Izúcar 2026. Incluye portal público, inscripción de participantes, consulta por folio, panel del comité, categorías y reglas configurables, asignación de dorsales, validación manual de pagos, entrega de kits, exportación CSV, bitácora, y PWA instalable.

## Requisitos

- Node.js 20 o superior.
- Navegador moderno.

## Puesta en marcha

```bash
npm install
```

Abre dos terminales en esta carpeta:

```bash
npm run server
```

```bash
npm run dev
```

Vite muestra la dirección local (normalmente `http://localhost:5173`). La API escucha en el puerto 3001. Los registros se guardan en `server/data.json` y se crean automáticamente al iniciar.

## Despliegue web y API

Netlify publica la interfaz React; no inicia por sí solo el servidor Node.js ni conecta MySQL. Publica el backend en un servicio Node.js y configura en Netlify la variable de entorno `VITE_API_URL` con la URL base pública del backend, por ejemplo `https://mi-api.example.com` (sin `/api` al final). Luego vuelve a publicar el sitio para que Vite incorpore esa dirección.

En el servicio del backend usa Node.js 20 o superior y el comando `npm run server` para MySQL/TiDB. Configura `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true` y un `SESSION_SECRET` propio. Para TiDB Cloud usa TLS; `DB_CA_PATH` o `DB_CA_CERT` son opcionales si la instancia requiere un certificado CA específico. Importa `database/schema_mysql.sql` en la instancia alojada para crear la base y sus tablas. Nunca guardes contraseñas reales en el repositorio. El servidor escucha en el puerto indicado por el proveedor mediante `PORT`. `npm run server:json` es solo para demostración local; sus datos viven en el disco del servidor.

## Acceso de demostración

- Correo: `admin@cicloregistro.local`
- Contraseña inicial: `admin123`

Cambia la contraseña desde Configuración antes de usarlo en un equipo compartido. No uses el prototipo con participantes reales hasta definir el aviso de privacidad, reglas oficiales y controles de producción.

## Módulos

- Convocatoria del evento con fecha, sede, distancia, horarios y cuota anunciados.
- Solicitud de inscripción con validaciones de campos, contacto de emergencia y posible duplicidad por teléfono/correo.
- Consulta de estado con folio.
- Inicio de sesión administrativo, contraseña con scrypt y token con vigencia.
- Estados diferenciados de inscripción, pago y entrega.
- Categorías con modalidad, edades opcionales, cupo y rango de prefijo configurable. Los valores precargados son de demostración, no reglas oficiales.
- Asignación del primer dorsal disponible al confirmar la inscripción y validar el pago; verificación en backend para evitar asignación duplicada.
- Registro manual del pago y entrega de kit/dorsal con bitácora.
- Indicadores y exportación CSV.
- Manifest, icono SVG y service worker para interfaz offline. Los cambios administrativos requieren servidor.

## Notas técnicas

El prototipo usa almacenamiento JSON local para mantener la instalación sencilla. Para varios usuarios simultáneos, despliegue público o datos reales, se debe migrar a PostgreSQL/MySQL, usar autenticación de sesión segura, HTTPS, gestión de usuarios y roles completa, respaldos, rate limiting y aviso de privacidad aprobado. El JSON de demostración no ofrece las garantías transaccionales de un motor relacional.

La conexión de Google Fonts es opcional; si no hay internet, el diseño usa fuentes de reserva. El flujo de comprobante está listo para imprimir desde el navegador; aún no se integra un generador de PDF. No se procesan pagos en línea.
