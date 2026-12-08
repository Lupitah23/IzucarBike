-- CICLOREGISTRO PWA - Esquema MySQL/MariaDB
-- Motor recomendado: MySQL 8+ o MariaDB 10.6+
-- Crear: mysql -u root -p < database/schema_mysql.sql

CREATE DATABASE IF NOT EXISTS cicloregistro
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE cicloregistro;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE evento (
  id_evento CHAR(36) NOT NULL PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  fecha DATE NOT NULL,
  distancia_km DECIMAL(6,2) NOT NULL,
  sede VARCHAR(150) NOT NULL,
  entrega_kits TIME NOT NULL,
  hora_salida TIME NOT NULL,
  cuota_mxn DECIMAL(10,2) NOT NULL DEFAULT 0,
  bolsa_mxn DECIMAL(12,2) NOT NULL DEFAULT 0,
  estado ENUM('Borrador','Activo','Finalizado','Cancelado') NOT NULL DEFAULT 'Borrador',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE evento_imagen (
  id_imagen CHAR(36) NOT NULL PRIMARY KEY,
  id_evento CHAR(36) NOT NULL,
  mime_type VARCHAR(40) NOT NULL,
  nombre VARCHAR(255) NOT NULL,
  contenido MEDIUMBLOB NOT NULL,
  posicion INT NOT NULL DEFAULT 0,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_evento_imagen_orden (id_evento,posicion),
  CONSTRAINT fk_evento_imagen_evento FOREIGN KEY (id_evento)
    REFERENCES evento(id_evento) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE usuario (
  id_usuario CHAR(36) NOT NULL PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  correo VARCHAR(190) NOT NULL UNIQUE,
  hash_contrasena VARCHAR(255) NOT NULL,
  rol ENUM('admin','operator','payments','kits','committee') NOT NULL,
  estado ENUM('Activo','Inactivo') NOT NULL DEFAULT 'Activo',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE equipo (
  id_equipo CHAR(36) NOT NULL PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL UNIQUE,
  telefono VARCHAR(30) NULL,
  correo VARCHAR(190) NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE participante (
  id_participante CHAR(36) NOT NULL PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  nombre_normalizado VARCHAR(150) NOT NULL,
  fecha_nacimiento DATE NOT NULL,
  modalidad ENUM('Varonil','Femenil') NOT NULL,
  telefono VARCHAR(30) NOT NULL,
  correo VARCHAR(190) NOT NULL,
  foto LONGTEXT NULL,
  id_equipo CHAR(36) NULL,
  contacto_emergencia_nombre VARCHAR(150) NOT NULL,
  contacto_emergencia_telefono VARCHAR(30) NOT NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_participante_equipo FOREIGN KEY (id_equipo) REFERENCES equipo(id_equipo),
  INDEX idx_participante_nombre (nombre_normalizado),
  INDEX idx_participante_correo (correo),
  INDEX idx_participante_telefono (telefono)
) ENGINE=InnoDB;

CREATE TABLE categoria (
  id_categoria CHAR(36) NOT NULL PRIMARY KEY,
  id_evento CHAR(36) NOT NULL,
  nombre VARCHAR(150) NOT NULL,
  modalidad ENUM('Varonil','Femenil') NOT NULL,
  cupo_maximo INT UNSIGNED NOT NULL,
  estado ENUM('Activa','Inactiva') NOT NULL DEFAULT 'Activa',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_categoria_evento FOREIGN KEY (id_evento) REFERENCES evento(id_evento) ON DELETE CASCADE,
  CONSTRAINT uq_categoria_evento_nombre UNIQUE (id_evento,nombre),
  CONSTRAINT chk_cupo CHECK (cupo_maximo > 0)
) ENGINE=InnoDB;

CREATE TABLE regla_categoria (
  id_regla CHAR(36) NOT NULL PRIMARY KEY,
  id_categoria CHAR(36) NOT NULL,
  edad_min INT UNSIGNED NULL,
  edad_max INT UNSIGNED NULL,
  fecha_referencia DATE NOT NULL,
  version VARCHAR(30) NOT NULL,
  condiciones VARCHAR(500) NULL,
  vigente_desde DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  vigente_hasta DATETIME NULL,
  CONSTRAINT fk_regla_categoria FOREIGN KEY (id_categoria) REFERENCES categoria(id_categoria) ON DELETE CASCADE,
  CONSTRAINT chk_edades CHECK (edad_min IS NULL OR edad_max IS NULL OR edad_min <= edad_max),
  INDEX idx_regla_categoria_vigente (id_categoria,vigente_desde,vigente_hasta)
) ENGINE=InnoDB;

CREATE TABLE configuracion_dorsal (
  id_config CHAR(36) NOT NULL PRIMARY KEY,
  id_categoria CHAR(36) NOT NULL UNIQUE,
  prefijo VARCHAR(20) NOT NULL,
  numero_inicial INT UNSIGNED NOT NULL,
  numero_final INT UNSIGNED NOT NULL,
  estado ENUM('Activa','Inactiva') NOT NULL DEFAULT 'Activa',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_config_categoria FOREIGN KEY (id_categoria) REFERENCES categoria(id_categoria) ON DELETE CASCADE,
  CONSTRAINT chk_rango_dorsal CHECK (numero_inicial >= 1 AND numero_inicial <= numero_final),
  CONSTRAINT uq_prefijo_categoria UNIQUE (id_categoria,prefijo,numero_inicial,numero_final)
) ENGINE=InnoDB;

CREATE TABLE inscripcion (
  id_inscripcion CHAR(36) NOT NULL PRIMARY KEY,
  id_evento CHAR(36) NOT NULL,
  id_participante CHAR(36) NOT NULL,
  id_categoria CHAR(36) NOT NULL,
  folio VARCHAR(30) NOT NULL,
  fecha_inscripcion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  estado ENUM('Borrador','Solicitud recibida','En revisión','Pendiente de pago','Pago validado','Confirmada','Dorsal asignado','Kit/dorsal entregado','Cancelada','Rechazada') NOT NULL DEFAULT 'Solicitud recibida',
  observaciones VARCHAR(1000) NULL,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_inscripcion_evento FOREIGN KEY (id_evento) REFERENCES evento(id_evento),
  CONSTRAINT fk_inscripcion_participante FOREIGN KEY (id_participante) REFERENCES participante(id_participante),
  CONSTRAINT fk_inscripcion_categoria FOREIGN KEY (id_categoria) REFERENCES categoria(id_categoria),
  CONSTRAINT uq_inscripcion_folio UNIQUE (folio),
  CONSTRAINT uq_inscripcion_participante_evento UNIQUE (id_evento,id_participante),
  INDEX idx_inscripcion_estado (estado),
  INDEX idx_inscripcion_categoria (id_categoria)
) ENGINE=InnoDB;

CREATE TABLE dorsal (
  id_dorsal CHAR(36) NOT NULL PRIMARY KEY,
  id_evento CHAR(36) NOT NULL,
  id_inscripcion CHAR(36) NOT NULL UNIQUE,
  prefijo VARCHAR(20) NOT NULL,
  numero INT UNSIGNED NOT NULL,
  fecha_asignacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  asignado_por CHAR(36) NOT NULL,
  estado ENUM('Activo','Cancelado','Reasignado') NOT NULL DEFAULT 'Activo',
  numero_unico_activo INT UNSIGNED GENERATED ALWAYS AS (CASE WHEN estado='Activo' THEN numero ELSE NULL END) STORED,
  CONSTRAINT fk_dorsal_evento FOREIGN KEY (id_evento) REFERENCES evento(id_evento),
  CONSTRAINT fk_dorsal_inscripcion FOREIGN KEY (id_inscripcion) REFERENCES inscripcion(id_inscripcion),
  CONSTRAINT fk_dorsal_usuario FOREIGN KEY (asignado_por) REFERENCES usuario(id_usuario),
  INDEX idx_dorsal_evento_numero (id_evento,prefijo,numero),
  UNIQUE KEY uq_dorsal_activo_evento (id_evento,prefijo,numero_unico_activo)
) ENGINE=InnoDB;

CREATE TABLE pago (
  id_pago CHAR(36) NOT NULL PRIMARY KEY,
  id_inscripcion CHAR(36) NOT NULL,
  importe DECIMAL(10,2) NOT NULL,
  referencia VARCHAR(150) NULL,
  estado ENUM('Pendiente','Validado','Observado','Rechazado') NOT NULL DEFAULT 'Pendiente',
  validado_por CHAR(36) NULL,
  fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_validacion DATETIME NULL,
  observaciones VARCHAR(1000) NULL,
  CONSTRAINT fk_pago_inscripcion FOREIGN KEY (id_inscripcion) REFERENCES inscripcion(id_inscripcion) ON DELETE CASCADE,
  CONSTRAINT fk_pago_usuario FOREIGN KEY (validado_por) REFERENCES usuario(id_usuario),
  INDEX idx_pago_estado (estado)
) ENGINE=InnoDB;

CREATE TABLE comprobante (
  id_comprobante CHAR(36) NOT NULL PRIMARY KEY,
  id_inscripcion CHAR(36) NOT NULL,
  folio VARCHAR(30) NOT NULL,
  fecha_generacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  version VARCHAR(30) NOT NULL DEFAULT '1.0',
  nota VARCHAR(500) NOT NULL,
  contenido_hash CHAR(64) NULL,
  CONSTRAINT fk_comprobante_inscripcion FOREIGN KEY (id_inscripcion) REFERENCES inscripcion(id_inscripcion),
  INDEX idx_comprobante_folio (folio)
) ENGINE=InnoDB;

CREATE TABLE entrega (
  id_entrega CHAR(36) NOT NULL PRIMARY KEY,
  id_inscripcion CHAR(36) NOT NULL UNIQUE,
  kit_entregado BOOLEAN NOT NULL DEFAULT FALSE,
  dorsal_entregado BOOLEAN NOT NULL DEFAULT FALSE,
  fecha_entrega DATETIME NULL,
  usuario_entrega CHAR(36) NULL,
  observaciones VARCHAR(1000) NULL,
  CONSTRAINT fk_entrega_inscripcion FOREIGN KEY (id_inscripcion) REFERENCES inscripcion(id_inscripcion),
  CONSTRAINT fk_entrega_usuario FOREIGN KEY (usuario_entrega) REFERENCES usuario(id_usuario)
) ENGINE=InnoDB;

CREATE TABLE consentimiento (
  id_consentimiento CHAR(36) NOT NULL PRIMARY KEY,
  id_participante CHAR(36) NOT NULL,
  aviso_version VARCHAR(30) NOT NULL,
  finalidad VARCHAR(500) NOT NULL,
  evidencia VARCHAR(255) NULL,
  aceptado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  periodo_conservacion VARCHAR(100) NULL,
  revocado_en DATETIME NULL,
  CONSTRAINT fk_consentimiento_participante FOREIGN KEY (id_participante) REFERENCES participante(id_participante) ON DELETE CASCADE,
  INDEX idx_consentimiento_participante (id_participante,aceptado_en)
) ENGINE=InnoDB;

CREATE TABLE historial (
  id_historial CHAR(36) NOT NULL PRIMARY KEY,
  usuario CHAR(36) NULL,
  usuario_nombre VARCHAR(150) NULL,
  entidad VARCHAR(60) NOT NULL,
  id_registro VARCHAR(36) NOT NULL,
  accion VARCHAR(100) NOT NULL,
  valores_antes JSON NULL,
  valores_despues JSON NULL,
  fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ip_origen VARCHAR(45) NULL,
  CONSTRAINT fk_historial_usuario FOREIGN KEY (usuario) REFERENCES usuario(id_usuario),
  INDEX idx_historial_entidad (entidad,id_registro),
  INDEX idx_historial_fecha (fecha)
) ENGINE=InnoDB;

-- Datos ficticios para demostración
INSERT INTO evento
(id_evento,nombre,fecha,distancia_km,sede,entrega_kits,hora_salida,cuota_mxn,bolsa_mxn,estado)
VALUES
(UUID(),'2.º Reto Bike Izúcar 2026','2026-11-29',40,'Zócalo de Izúcar','07:00:00','08:00:00',100,50000,'Activo');

SET @id_evento = (SELECT id_evento FROM evento WHERE nombre='2.º Reto Bike Izúcar 2026');

INSERT INTO usuario (id_usuario,nombre,correo,hash_contrasena,rol,estado)
VALUES (UUID(),'Administrador','admin@cicloregistro.local','$2b$12$REEMPLAZAR_POR_HASH_SEGuro','admin','Activo');

INSERT INTO equipo (id_equipo,nombre,telefono,correo)
VALUES (UUID(),'Rueda Libre','222 000 1234','ruedalibre.demo@example.com');

SET @id_equipo=(SELECT id_equipo FROM equipo WHERE nombre='Rueda Libre');

INSERT INTO categoria (id_categoria,id_evento,nombre,modalidad,cupo_maximo,estado) VALUES
(UUID(),@id_evento,'Élite varonil','Varonil',50,'Activa'),
(UUID(),@id_evento,'Intermedio varonil','Varonil',80,'Activa'),
(UUID(),@id_evento,'Principiante varonil','Varonil',100,'Activa'),
(UUID(),@id_evento,'Veteranos varonil 60+','Varonil',40,'Activa'),
(UUID(),@id_evento,'Intermedio femenil','Femenil',60,'Activa'),
(UUID(),@id_evento,'Principiante femenil','Femenil',60,'Activa');

INSERT INTO configuracion_dorsal (id_config,id_categoria,prefijo,numero_inicial,numero_final,estado)
SELECT UUID(),id_categoria,
  CASE nombre
    WHEN 'Élite varonil' THEN 'A'
    WHEN 'Intermedio varonil' THEN 'B'
    WHEN 'Principiante varonil' THEN 'C'
    WHEN 'Veteranos varonil 60+' THEN 'D'
    WHEN 'Intermedio femenil' THEN 'E'
    ELSE 'F'
  END,
  1,
  CASE nombre
    WHEN 'Élite varonil' THEN 50
    WHEN 'Intermedio varonil' THEN 80
    WHEN 'Principiante varonil' THEN 100
    WHEN 'Veteranos varonil 60+' THEN 40
    WHEN 'Intermedio femenil' THEN 60
    ELSE 60
  END,
  'Activa'
FROM categoria WHERE id_evento=@id_evento;

INSERT INTO participante
(id_participante,nombre,nombre_normalizado,fecha_nacimiento,modalidad,telefono,correo,id_equipo,contacto_emergencia_nombre,contacto_emergencia_telefono)
VALUES
(UUID(),'Carlos Mendoza','carlos mendoza','1998-03-15','Varonil','222 000 1234','carlos.demo@example.com',@id_equipo,'María Mendoza','222 000 4321');

SET @id_participante=(SELECT id_participante FROM participante WHERE correo='carlos.demo@example.com');
SET @id_categoria=(SELECT id_categoria FROM categoria WHERE id_evento=@id_evento AND nombre='Intermedio varonil');
SET @id_admin=(SELECT id_usuario FROM usuario WHERE correo='admin@cicloregistro.local');

INSERT INTO inscripcion
(id_inscripcion,id_evento,id_participante,id_categoria,folio,estado)
VALUES
(UUID(),@id_evento,@id_participante,@id_categoria,'CB-2026-001','Dorsal asignado');

SET @id_inscripcion=(SELECT id_inscripcion FROM inscripcion WHERE folio='CB-2026-001');

INSERT INTO dorsal
(id_dorsal,id_evento,id_inscripcion,prefijo,numero,asignado_por,estado)
VALUES
(UUID(),@id_evento,@id_inscripcion,'B',24,@id_admin,'Activo');

INSERT INTO pago
(id_pago,id_inscripcion,importe,referencia,estado,validado_por,fecha_validacion)
VALUES
(UUID(),@id_inscripcion,100,'DEMO-001','Validado',@id_admin,CURRENT_TIMESTAMP);

INSERT INTO entrega
(id_entrega,id_inscripcion,kit_entregado,dorsal_entregado,fecha_entrega,usuario_entrega)
VALUES
(UUID(),@id_inscripcion,TRUE,TRUE,CURRENT_TIMESTAMP,@id_admin);

INSERT INTO consentimiento
(id_consentimiento,id_participante,aviso_version,finalidad,evidencia,periodo_conservacion)
VALUES
(UUID(),@id_participante,'privacidad-v1','Gestión académica y operación del evento','CASO-DEMO', 'Hasta cierre del evento y políticas aprobadas');

-- Procedimiento seguro para asignar el siguiente dorsal disponible
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_asignar_dorsal$$
CREATE PROCEDURE sp_asignar_dorsal(
  IN p_id_inscripcion CHAR(36),
  IN p_id_usuario CHAR(36)
)
BEGIN
  DECLARE v_id_evento CHAR(36);
  DECLARE v_id_categoria CHAR(36);
  DECLARE v_estado VARCHAR(40);
  DECLARE v_pago VARCHAR(20);
  DECLARE v_prefijo VARCHAR(20);
  DECLARE v_inicio INT UNSIGNED;
  DECLARE v_fin INT UNSIGNED;
  DECLARE v_numero INT UNSIGNED;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='No fue posible asignar el dorsal';
  END;

  START TRANSACTION;

  SELECT i.id_evento,i.id_categoria,i.estado,p.estado
    INTO v_id_evento,v_id_categoria,v_estado,v_pago
  FROM inscripcion i
  LEFT JOIN pago p ON p.id_inscripcion=i.id_inscripcion
  WHERE i.id_inscripcion=p_id_inscripcion
  FOR UPDATE;

  IF v_estado IS NULL THEN
    ROLLBACK;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Inscripción no encontrada';
  END IF;

  IF v_estado NOT IN ('Confirmada','Dorsal asignado') THEN
    ROLLBACK;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='La inscripción no está confirmada';
  END IF;

  IF v_pago <> 'Validado' THEN
    ROLLBACK;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='El pago no está validado';
  END IF;

  IF EXISTS (SELECT 1 FROM dorsal d WHERE d.id_inscripcion=p_id_inscripcion AND d.estado='Activo') THEN
    ROLLBACK;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='La inscripción ya tiene dorsal';
  END IF;

  SELECT c.prefijo,c.numero_inicial,c.numero_final
    INTO v_prefijo,v_inicio,v_fin
  FROM configuracion_dorsal c
  WHERE c.id_categoria=v_id_categoria AND c.estado='Activa'
  FOR UPDATE;

  IF v_prefijo IS NULL THEN
    ROLLBACK;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='La categoría no tiene rango activo';
  END IF;

  SET v_numero=v_inicio;
  buscar_dorsal: WHILE v_numero<=v_fin DO
    IF NOT EXISTS (
      SELECT 1 FROM dorsal d
      WHERE d.id_evento=v_id_evento
        AND d.prefijo=v_prefijo
        AND d.numero=v_numero
        AND d.estado='Activo'
    ) THEN
      IF EXISTS (SELECT 1 FROM dorsal WHERE id_inscripcion=p_id_inscripcion) THEN
        UPDATE dorsal
        SET id_evento=v_id_evento,prefijo=v_prefijo,numero=v_numero,
            asignado_por=p_id_usuario,fecha_asignacion=CURRENT_TIMESTAMP,estado='Activo'
        WHERE id_inscripcion=p_id_inscripcion;
      ELSE
        INSERT INTO dorsal
          (id_dorsal,id_evento,id_inscripcion,prefijo,numero,asignado_por,estado)
        VALUES
          (UUID(),v_id_evento,p_id_inscripcion,v_prefijo,v_numero,p_id_usuario,'Activo');
      END IF;

      UPDATE inscripcion
        SET estado='Dorsal asignado', actualizado_en=CURRENT_TIMESTAMP
      WHERE id_inscripcion=p_id_inscripcion;

      INSERT INTO historial
        (id_historial,usuario,entidad,id_registro,accion,valores_antes,valores_despues)
      VALUES
        (UUID(),p_id_usuario,'dorsal',p_id_inscripcion,'Dorsal asignado',
         JSON_OBJECT('estado','Confirmada'),
         JSON_OBJECT('prefijo',v_prefijo,'numero',v_numero));

      COMMIT;
      SELECT CONCAT(v_prefijo,'-',LPAD(v_numero,3,'0')) AS dorsal_asignado;
      LEAVE buscar_dorsal;
    END IF;
    SET v_numero=v_numero+1;
  END WHILE;

  ROLLBACK;
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='No quedan dorsales disponibles';
END$$
DELIMITER ;
