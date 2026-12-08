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
