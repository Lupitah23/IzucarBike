# Base de datos CICLOREGISTRO PWA

## Motores compatibles

- MySQL 8.0 o superior
- MariaDB 10.6 o superior

## 1. Crear la base de datos

Desde PowerShell:

```powershell
mysql -u root -p < .\database\schema_mysql.sql
```

Si MySQL no reconoce `<`, ejecuta desde MySQL Workbench o phpMyAdmin el contenido completo de `schema_mysql.sql`.

## 2. Contraseña inicial

El script incluye una contraseña administrativa ficticia que debe reemplazarse antes de desplegar el sistema:

```sql
UPDATE usuario
SET hash_contrasena = '$2b$12$HASH_REAL_GENERADO'
WHERE correo = 'admin@cicloregistro.local';
```

La aplicación debe almacenar un hash generado con bcrypt, Argon2id o scrypt. Nunca guardar contraseñas en texto plano.

## 3. Tablas principales

- `evento`: convocatoria y horarios.
- `usuario`: cuentas administrativas y roles.
- `participante`: datos personales.
- `equipo`: equipos o clubes.
- `categoria`: categorías del evento.
- `regla_categoria`: edades y condiciones vigentes.
- `configuracion_dorsal`: prefijo y rango permitido.
- `inscripcion`: relación participante/categoría/evento.
- `dorsal`: asignación única dentro del evento.
- `pago`: estado y referencia manual del pago.
- `comprobante`: documento generado.
- `entrega`: kit y dorsal entregados.
- `consentimiento`: aceptación del aviso.
- `historial`: auditoría con valores anteriores y nuevos.

## 4. Restricciones importantes

- `uq_inscripcion_participante_evento` impide la misma persona dos veces en el evento.
- `uq_dorsal_evento` impide dorsales duplicados.
- `dorsal.id_inscripcion UNIQUE` impide asignar dos dorsales a una inscripción.
- Las llaves foráneas protegen las relaciones.
- `sp_asignar_dorsal` usa una transacción y bloqueos para asignaciones concurrentes.

## 5. Asignar un dorsal

```sql
CALL sp_asignar_dorsal(
  'UUID-DE-LA-INSCRIPCION',
  'UUID-DEL-USUARIO-AUTORIZADO'
);
```

## 6. Consultas útiles

### Participantes por categoría

```sql
SELECT c.nombre AS categoria, COUNT(i.id_inscripcion) AS participantes
FROM categoria c
LEFT JOIN inscripcion i ON i.id_categoria=c.id_categoria
GROUP BY c.id_categoria,c.nombre;
```

### Pagos pendientes y validados

```sql
SELECT p.estado, COUNT(*) AS cantidad
FROM pago p
GROUP BY p.estado;
```

### Kits entregados

```sql
SELECT
  SUM(CASE WHEN kit_entregado THEN 1 ELSE 0 END) AS entregados,
  COUNT(*) AS registros
FROM entrega;
```

### Dorsales disponibles por categoría

```sql
SELECT
  c.nombre,
  cd.prefijo,
  cd.numero_inicial,
  cd.numero_final,
  COUNT(d.id_dorsal) AS asignados,
  (cd.numero_final-cd.numero_inicial+1-COUNT(d.id_dorsal)) AS disponibles
FROM categoria c
JOIN configuracion_dorsal cd ON cd.id_categoria=c.id_categoria
LEFT JOIN dorsal d ON d.id_evento=c.id_evento
  AND d.prefijo=cd.prefijo
  AND d.estado='Activo'
GROUP BY c.id_categoria,c.nombre,cd.prefijo,cd.numero_inicial,cd.numero_final;
```

### Participantes por equipo

```sql
SELECT e.nombre AS equipo, COUNT(p.id_participante) AS participantes
FROM equipo e
LEFT JOIN participante p ON p.id_equipo=e.id_equipo
GROUP BY e.id_equipo,e.nombre;
```

### Historial administrativo

```sql
SELECT fecha,usuario_nombre,entidad,accion,valores_antes,valores_despues
FROM historial
ORDER BY fecha DESC;
```

## 7. Índices y producción

Antes de usar datos reales:

1. Añadir respaldos automáticos.
2. Crear usuario SQL con privilegios mínimos.
3. Activar TLS.
4. Configurar zona horaria y conexiones SSL.
5. Revisar retención y eliminación de datos personales.
6. Migrar el hash real de administrador.
7. Cambiar todas las contraseñas demo.
