-- Ejecutar una sola vez en la base de datos ya existente para habilitar la reasignación de dorsales.
-- Quita la unicidad histórica del número: solo una asignación Activa debe ocupar cada número.
ALTER TABLE dorsal DROP INDEX uq_dorsal_evento;
CREATE INDEX idx_dorsal_evento_numero ON dorsal(id_evento,prefijo,numero);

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
