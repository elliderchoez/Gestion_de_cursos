import * as SQLite from 'expo-sqlite'

const db = SQLite.openDatabaseSync('gestion_cursos.db')

// Función para migrar base de datos existente
export const migrateDatabase = async () => {
  try {
    console.log('Inicializando base de datos...')
    
    // Inicializar todas las tablas
    await initDB()
    
    // Ejecutar migraciones necesarias
    await migrateEstudiantesTable()
    await migrateHorariosCursos()
    await migrateEdicionesEstudiantes()
    await migrateProfesoresTable()
    
    console.log('Base de datos lista')
  } catch (error: any) {
    console.error('Error en migración:', error)
    throw error
  }
}

// Migración para agregar tabla de horarios
export const migrateHorariosCursos = async () => {
  try {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS horarios_cursos_local (
        id INTEGER PRIMARY KEY,
        curso_id INTEGER NOT NULL,
        dia TEXT,
        hora_inicio TEXT,
        hora_fin TEXT,
        created_at TEXT
      );
    `)
    console.log('Tabla horarios_cursos_local verificada/creada')
  } catch (error: any) {
    console.error('Error en migración de horarios:', error)
  }
}

// Migración para agregar tabla de ediciones pendientes
export const migrateEdicionesEstudiantes = async () => {
  try {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS ediciones_estudiantes_pendientes (
        id INTEGER PRIMARY KEY,
        estudiante_id INTEGER NOT NULL,
        datos_editados TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        sincronizado INTEGER DEFAULT 0
      );
    `)
    console.log('Tabla ediciones_estudiantes_pendientes verificada/creada')
  } catch (error: any) {
    console.error('Error en migración de ediciones:', error)
  }
}

// Migración para actualizar tabla de profesores
export const migrateProfesoresTable = async () => {
  try {
    // Verificar qué columnas existen
    const result = await db.getAllAsync<any>(`PRAGMA table_info(profesores_local);`)
    const columnNames = result?.map((col: any) => col.name) || []
    
    const hasNameColumn = columnNames.includes('name')
    const hasNombreColumn = columnNames.includes('nombre')
    const hasTelefonoColumn = columnNames.includes('telefono')
    const hasEspecialidadColumn = columnNames.includes('especialidad')
    const hasBiografiaColumn = columnNames.includes('biografia')
    const hasUrlFotoColumn = columnNames.includes('url_foto')
    
    // Agregar columna 'name' si no existe
    if (!hasNameColumn) {
      if (hasNombreColumn) {
        // Copiar datos de 'nombre' a 'name'
        try {
          await db.execAsync(`ALTER TABLE profesores_local ADD COLUMN name TEXT;`)
          await db.execAsync(`UPDATE profesores_local SET name = nombre WHERE name IS NULL;`)
          console.log('Columna name agregada a profesores_local y datos copiados')
        } catch (error: any) {
          console.error('Error agregando columna name a profesores:', error)
        }
      } else {
        try {
          await db.execAsync(`ALTER TABLE profesores_local ADD COLUMN name TEXT;`)
          console.log('Columna name agregada a profesores_local')
        } catch (error: any) {
          console.error('Error agregando columna name:', error)
        }
      }
    }
    
    // Agregar columna 'telefono' si no existe
    if (!hasTelefonoColumn) {
      try {
        await db.execAsync(`ALTER TABLE profesores_local ADD COLUMN telefono TEXT;`)
        console.log('Columna telefono agregada a profesores_local')
      } catch (error: any) {
        console.error('Error agregando columna telefono:', error)
      }
    }
    
    // Agregar columna 'especialidad' si no existe
    if (!hasEspecialidadColumn) {
      try {
        await db.execAsync(`ALTER TABLE profesores_local ADD COLUMN especialidad TEXT;`)
        console.log('Columna especialidad agregada a profesores_local')
      } catch (error: any) {
        console.error('Error agregando columna especialidad:', error)
      }
    }
    
    // Agregar columna 'biografia' si no existe
    if (!hasBiografiaColumn) {
      try {
        await db.execAsync(`ALTER TABLE profesores_local ADD COLUMN biografia TEXT;`)
        console.log('Columna biografia agregada a profesores_local')
      } catch (error: any) {
        console.error('Error agregando columna biografia:', error)
      }
    }
    
    // Agregar columna 'url_foto' si no existe
    if (!hasUrlFotoColumn) {
      try {
        await db.execAsync(`ALTER TABLE profesores_local ADD COLUMN url_foto TEXT;`)
        console.log('Columna url_foto agregada a profesores_local')
      } catch (error: any) {
        console.error('Error agregando columna url_foto:', error)
      }
    }
  } catch (error: any) {
    console.error('Error en migración de profesores:', error)
  }
}

// Migración para agregar nuevas columnas a estudiantes_local
export const migrateEstudiantesTable = async () => {
  try {
    const columnsToAdd = [
      { name: 'apellidos', type: 'TEXT' },
      { name: 'email', type: 'TEXT' },
      { name: 'sexo', type: 'TEXT' },
      { name: 'nacionalidad', type: 'TEXT' },
      { name: 'tipo_documento', type: 'TEXT' },
      { name: 'canton', type: 'TEXT' },
      { name: 'parroquia', type: 'TEXT' },
      { name: 'barrio', type: 'TEXT' },
      { name: 'direccion', type: 'TEXT' },
      { name: 'password', type: 'TEXT' },
    ]

    for (const column of columnsToAdd) {
      try {
        await db.execAsync(`ALTER TABLE estudiantes_local ADD COLUMN ${column.name} ${column.type};`)
        console.log(`Columna ${column.name} agregada a estudiantes_local`)
      } catch (error: any) {
        // La columna probablemente ya existe
        if (!error.message.includes('duplicate column')) {
          console.error(`Error agregando columna ${column.name}:`, error)
        }
      }
    }
  } catch (error: any) {
    console.error('Error en migración de estudiantes:', error)
  }
}

export const initDB = async () => {
  try {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS cursos_local (
        id INTEGER PRIMARY KEY,
        nombre TEXT,
        descripcion TEXT,
        duracion_horas INTEGER,
        profesor_id INTEGER,
        estado TEXT,
        fecha_inicio TEXT,
        fecha_fin TEXT,
        created_at TEXT
      );

      CREATE TABLE IF NOT EXISTS horarios_cursos_local (
        id INTEGER PRIMARY KEY,
        curso_id INTEGER NOT NULL,
        dia TEXT,
        hora_inicio TEXT,
        hora_fin TEXT,
        created_at TEXT,
        FOREIGN KEY (curso_id) REFERENCES cursos_local(id)
      );

      CREATE TABLE IF NOT EXISTS estudiantes_local (
        id INTEGER PRIMARY KEY,
        nombre TEXT,
        apellidos TEXT,
        cedula TEXT UNIQUE,
        correo TEXT,
        email TEXT,
        telefono TEXT,
        fecha_nacimiento TEXT,
        sexo TEXT,
        nacionalidad TEXT,
        tipo_documento TEXT,
        canton TEXT,
        parroquia TEXT,
        barrio TEXT,
        direccion TEXT,
        password TEXT,
        created_at TEXT
      );

      CREATE TABLE IF NOT EXISTS inscripciones_local (
        id INTEGER PRIMARY KEY,
        curso_id INTEGER,
        estudiante_id INTEGER,
        created_at TEXT
      );

      CREATE TABLE IF NOT EXISTS ediciones_estudiantes_pendientes (
        id INTEGER PRIMARY KEY,
        estudiante_id INTEGER NOT NULL,
        datos_editados TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        sincronizado INTEGER DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS cambios_pendientes (
        id INTEGER PRIMARY KEY,
        tipo TEXT,
        datos TEXT,
        timestamp INTEGER
      );

      CREATE TABLE IF NOT EXISTS asistencias_local (
        id INTEGER PRIMARY KEY,
        curso_id INTEGER NOT NULL,
        estudiante_id INTEGER NOT NULL,
        fecha TEXT NOT NULL,
        presente INTEGER DEFAULT 0,
        nota TEXT,
        sesion TEXT,
        synced INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS profesores_local (
        id INTEGER PRIMARY KEY,
        name TEXT,
        email TEXT,
        especialidad TEXT,
        created_at TEXT
      );
    `)
    console.log('Base de datos local inicializada')
  } catch (error) {
    console.error('Error inicializando BD:', error)
    throw error
  }
}

// Guardar cursos localmente
export const guardarCursosLocal = async (cursos: any[]) => {
  try {
    await db.runAsync('DELETE FROM cursos_local;')
    await db.runAsync('DELETE FROM horarios_cursos_local;')
    
    for (const curso of cursos) {
      await db.runAsync(
        `INSERT OR REPLACE INTO cursos_local (id, nombre, descripcion, duracion_horas, profesor_id, estado, fecha_inicio, fecha_fin, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          curso.id,
          curso.nombre,
          curso.descripcion,
          curso.duracion_horas,
          curso.profesor_id || curso.profesor?.id,
          curso.estado,
          curso.fecha_inicio,
          curso.fecha_fin,
          new Date().toISOString(),
        ]
      )
      
      // Guardar horarios del curso
      if (curso.horarios && Array.isArray(curso.horarios)) {
        for (const horario of curso.horarios) {
          await db.runAsync(
            `INSERT INTO horarios_cursos_local (curso_id, dia, hora_inicio, hora_fin, created_at)
             VALUES (?, ?, ?, ?, ?);`,
            [
              curso.id,
              horario.dia,
              horario.hora_inicio,
              horario.hora_fin,
              new Date().toISOString()
            ]
          )
        }
      }
    }
  } catch (error: any) {
    console.error('Error guardando cursos local:', error)
    throw error
  }
}

// Obtener cursos locales con información de profesor y horarios
export const obtenerCursosLocal = async (): Promise<any[]> => {
  try {
    let result: any[] = []
    
    try {
      result = await db.getAllAsync<any>(`
        SELECT c.*, p.id as profesor_id, p.name as profesor_nombre, p.email as profesor_email
        FROM cursos_local c
        LEFT JOIN profesores_local p ON c.profesor_id = p.id
        ORDER BY c.nombre ASC;
      `)
    } catch (joinError: any) {
      console.warn('Error en JOIN con profesores, obteniendo cursos sin profesor:', joinError.message)
      // Si el JOIN falla, obtener solo cursos
      result = await db.getAllAsync<any>('SELECT * FROM cursos_local ORDER BY nombre ASC;')
    }
    
    if (!result || result.length === 0) {
      console.log('No hay cursos en la caché local')
      return []
    }
    
    // Obtener horarios para cada curso
    const cursosConHorarios = await Promise.all((result).map(async (curso: any) => {
      let horarios: any[] = []
      try {
        const horariosResult = await db.getAllAsync<any>(
          `SELECT dia, hora_inicio, hora_fin FROM horarios_cursos_local WHERE curso_id = ? ORDER BY dia ASC;`,
          [curso.id]
        )
        horarios = horariosResult || []
      } catch (error) {
        // Tabla de horarios aún no existe o está vacía
        horarios = []
      }
      
      return {
        ...curso,
        profesor: curso.profesor_id ? {
          id: curso.profesor_id,
          name: curso.profesor_nombre,
          email: curso.profesor_email
        } : null,
        horarios: horarios
      }
    }))
    
    return cursosConHorarios
  } catch (error: any) {
    console.error('Error obteniendo cursos local:', error.message)
    return []
  }
}

// Guardar múltiples estudiantes de un curso (para caché)
export const guardarEstudiantesDelCursoLocal = async (cursoId: number, estudiantes: any[]) => {
  try {
    // Primero eliminar estudiantes anteriores de este curso
    await db.runAsync('DELETE FROM inscripciones_local WHERE curso_id = ?;', [cursoId])
    
    // Luego guardar los nuevos estudiantes e inscripciones
    for (const estudiante of estudiantes) {
      // Guardar o actualizar estudiante
      await db.runAsync(
        `INSERT OR REPLACE INTO estudiantes_local (id, nombre, apellidos, cedula, correo, email, telefono, fecha_nacimiento, sexo, nacionalidad, tipo_documento, canton, parroquia, barrio, direccion, password, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          estudiante.id,
          estudiante.nombre,
          estudiante.apellidos || null,
          estudiante.cedula,
          estudiante.correo || estudiante.email || null,
          estudiante.email || null,
          estudiante.telefono || null,
          estudiante.fecha_nacimiento || null,
          estudiante.sexo || null,
          estudiante.nacionalidad || null,
          estudiante.tipo_documento || null,
          estudiante.canton || null,
          estudiante.parroquia || null,
          estudiante.barrio || null,
          estudiante.direccion || null,
          estudiante.password || null,
          estudiante.created_at || new Date().toISOString(),
        ]
      )
      
      // Guardar inscripción
      await db.runAsync(
        `INSERT OR IGNORE INTO inscripciones_local (curso_id, estudiante_id, created_at)
         VALUES (?, ?, ?);`,
        [cursoId, estudiante.id, estudiante.pivot?.created_at || new Date().toISOString()]
      )
    }
    console.log(`${estudiantes.length} estudiante(s) guardado(s) localmente`)
  } catch (error: any) {
    console.error('Error guardando estudiantes del curso local:', error)
    throw error
  }
}

// Guardar estudiante localmente
export const guardarEstudianteLocal = async (estudiante: any): Promise<number> => {
  try {
    const id = Math.floor(Math.random() * 1000000)
    // Usar correo si existe, sino usar email
    const emailFinal = estudiante.correo || estudiante.email || null
    
    await db.runAsync(
      `INSERT OR IGNORE INTO estudiantes_local (id, nombre, apellidos, cedula, correo, email, telefono, fecha_nacimiento, sexo, nacionalidad, tipo_documento, canton, parroquia, barrio, direccion, password, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        id,
        estudiante.nombre,
        estudiante.apellidos || null,
        estudiante.cedula,
        emailFinal,
        emailFinal, // Ambos campos con el mismo valor
        estudiante.telefono || null,
        estudiante.fecha_nacimiento || null,
        estudiante.sexo || null,
        estudiante.nacionalidad || null,
        estudiante.tipo_documento || null,
        estudiante.canton || null,
        estudiante.parroquia || null,
        estudiante.barrio || null,
        estudiante.direccion || null,
        estudiante.password || null,
        new Date().toISOString(),
      ]
    )
    return id
  } catch (error: any) {
    console.error('Error guardando estudiante local:', error)
    throw error
  }
}

// Obtener estudiantes de un curso localmente
export const obtenerEstudiantesLocal = async (cursoId: number): Promise<any[]> => {
  try {
    let result: any[] = []
    
    try {
      // Obtener IDs de estudiantes inscritos en el curso
      const inscripciones = await db.getAllAsync<any>(
        `SELECT DISTINCT estudiante_id FROM inscripciones_local WHERE curso_id = ?;`,
        [cursoId]
      )
      
      if (!inscripciones || inscripciones.length === 0) {
        console.log(`No hay inscritos para el curso ${cursoId}`)
        return []
      }
      
      const ids = inscripciones.map((i: any) => i.estudiante_id)
      const placeholders = ids.map(() => '?').join(',')
      
      // Obtener datos de estudiantes
      result = await db.getAllAsync<any>(
        `SELECT * FROM estudiantes_local WHERE id IN (${placeholders}) ORDER BY nombre ASC;`,
        ids
      )
    } catch (joinError: any) {
      console.warn(`Error obteniendo estudiantes del curso ${cursoId}:`, joinError.message)
      result = []
    }
    
    return result || []
  } catch (error: any) {
    console.error('Error obteniendo estudiantes local:', error.message)
    return []
  }
}

// Actualizar profesor localmente
export const actualizarProfesorLocal = async (profesorId: number, datosActualizados: any): Promise<void> => {
  try {
    const campos = Object.keys(datosActualizados).filter(k => datosActualizados[k] !== undefined)
    const setClause = campos.map(campo => `${campo} = ?`).join(', ')
    const valores = campos.map(campo => datosActualizados[campo])
    
    await db.runAsync(
      `UPDATE profesores_local SET ${setClause} WHERE id = ?;`,
      [...valores, profesorId]
    )
    console.log(`Profesor ${profesorId} actualizado localmente`)
  } catch (error: any) {
    console.error('Error actualizando profesor local:', error)
    throw error
  }
}

// Inscribir estudiante localmente
export const inscribirEstudianteLocal = async (
  cursoId: number,
  estudianteId: number
) => {
  try {
    await db.runAsync(
      `INSERT OR IGNORE INTO inscripciones_local (curso_id, estudiante_id, created_at)
       VALUES (?, ?, ?);`,
      [cursoId, estudianteId, new Date().toISOString()]
    )
    console.log(`Estudiante ${estudianteId} inscrito localmente en curso ${cursoId}`)
  } catch (error: any) {
    console.error('Error inscribiendo estudiante local:', error)
    throw error
  }
}

// Guardar inscripción pendiente de sincronizar
export const guardarInscripcionPendiente = async (cursoId: number, datosEstudiante: any): Promise<number> => {
  try {
    // Primero guardar el estudiante si es nuevo
    // Usar correo si existe, sino usar email
    const emailFinal = datosEstudiante.correo || datosEstudiante.email || ''
    
    console.log('Guardando inscripción pendiente con datos:', {
      correo: datosEstudiante.correo,
      email: datosEstudiante.email,
      emailFinal: emailFinal
    })
    
    await db.runAsync(
      `INSERT OR IGNORE INTO estudiantes_local (id, nombre, apellidos, cedula, correo, email, telefono, fecha_nacimiento, sexo, nacionalidad, tipo_documento, canton, parroquia, barrio, direccion, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        datosEstudiante.id || Date.now(), // Usar timestamp como ID temporal si no existe
        datosEstudiante.nombre,
        datosEstudiante.apellidos,
        datosEstudiante.cedula,
        emailFinal, // correo
        emailFinal, // email (ambos con el mismo valor)
        datosEstudiante.telefono,
        datosEstudiante.fecha_nacimiento,
        datosEstudiante.sexo,
        datosEstudiante.nacionalidad,
        datosEstudiante.tipo_documento,
        datosEstudiante.canton,
        datosEstudiante.parroquia,
        datosEstudiante.barrio,
        datosEstudiante.direccion,
        new Date().toISOString(),
      ]
    )
    
    const estudianteId = datosEstudiante.id || Date.now()
    
    // Guardar inscripción pendiente
    await guardarCambiosPendientes('inscribir_estudiante', {
      curso_id: cursoId,
      estudiante_id: estudianteId,
      timestamp: Date.now(),
    })
    
    // Inscribir localmente
    await inscribirEstudianteLocal(cursoId, estudianteId)
    
    return estudianteId
  } catch (error: any) {
    console.error('Error guardando inscripción pendiente:', error)
    throw error
  }
}

// Obtener cambios pendientes (incluye inscripciones, etc)
export const obtenerCambiosPendientes = async (): Promise<any[]> => {
  try {
    const result = await db.getAllAsync<any>(
      `SELECT * FROM cambios_pendientes ORDER BY timestamp ASC;`
    )
    return result || []
  } catch (error: any) {
    console.error('Error obteniendo cambios pendientes:', error)
    return []
  }
}

// Obtener cambios pendientes (antiguos, para compatibilidad)
export const obtenerCambiosPendientesAntiguos = async (): Promise<any[]> => {
  try {
    const result = await db.getAllAsync<any>(
      `SELECT * FROM cambios_pendientes ORDER BY timestamp ASC;`
    )
    return result || []
  } catch (error: any) {
    console.error('Error obteniendo cambios pendientes:', error)
    return []
  }
}

// Eliminar cambio pendiente después de sincronizar
export const eliminarCambioPendiente = async (cambioId: number): Promise<void> => {
  try {
    await db.runAsync(
      `DELETE FROM cambios_pendientes WHERE id = ?;`,
      [cambioId]
    )
    console.log('Cambio pendiente eliminado:', cambioId)
  } catch (error: any) {
    console.error('Error eliminando cambio pendiente:', error)
  }
}

// Limpiar cambios pendientes después de sincronizar
export const limpiarCambiosPendientes = async (ids: number[]) => {
  try {
    for (const id of ids) {
      await db.runAsync(
        'DELETE FROM cambios_pendientes WHERE id = ?;',
        [id]
      )
    }
  } catch (error: any) {
    console.error('Error limpiando cambios pendientes:', error)
    throw error
  }
}

// ============== ASISTENCIA ==============

// Crear tabla de asistencias locales
export const crearTablaAsistenciasLocal = async () => {
  try {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS asistencias_local (
        id INTEGER PRIMARY KEY,
        curso_id INTEGER NOT NULL,
        estudiante_id INTEGER NOT NULL,
        fecha TEXT NOT NULL,
        presente INTEGER DEFAULT 0,
        nota TEXT,
        sesion TEXT,
        synced INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `)
    console.log('Tabla asistencias_local creada')
  } catch (error: any) {
    console.error('Error creando tabla asistencias_local:', error)
  }
}

// Guardar asistencias localmente (UNA por día - usa REPLACE para actualizar)
export const guardarAsistenciasLocal = async (
  cursoId: number,
  fecha: string,
  asistencias: any[]
): Promise<void> => {
  try {
    console.log(`💾 Guardando ${asistencias.length} asistencias para curso ${cursoId}, fecha ${fecha}`)
    
    for (const asistencia of asistencias) {
      // Usar INSERT OR REPLACE para UNA asistencia por día
      await db.runAsync(
        `INSERT OR REPLACE INTO asistencias_local (curso_id, estudiante_id, fecha, presente, nota, synced)
         VALUES (?, ?, ?, ?, ?, 0)`,
        [
          cursoId,
          asistencia.estudiante_id,
          fecha,
          asistencia.presente ? 1 : 0,
          asistencia.nota || null
        ]
      )
    }
    console.log('Asistencias guardadas localmente')
  } catch (error: any) {
    console.error('Error guardando asistencias:', error)
    throw error
  }
}

// Obtener asistencias locales de una fecha
export const obtenerAsistenciasLocal = async (
  cursoId: number,
  fecha: string
): Promise<any[]> => {
  try {
    const result = await db.getAllAsync<any>(
      `SELECT * FROM asistencias_local 
       WHERE curso_id = ? AND fecha = ?
       ORDER BY id ASC`,
      [cursoId, fecha]
    )
    return result || []
  } catch (error: any) {
    console.error('Error obteniendo asistencias locales:', error)
    return []
  }
}

// Obtener historial de asistencias de un curso desde base de datos local
export const obtenerHistorialAsistenciasLocal = async (
  cursoId: number
): Promise<any[]> => {
  try {
    const asistencias = await db.getAllAsync<any>(
      `SELECT * FROM asistencias_local 
       WHERE curso_id = ?
       ORDER BY fecha DESC`,
      [cursoId]
    )
    
    // Agrupar por fecha
    const historialAgrupado: { [key: string]: any } = {}
    
    asistencias?.forEach((asistencia: any) => {
      if (!historialAgrupado[asistencia.fecha]) {
        historialAgrupado[asistencia.fecha] = {
          fecha: asistencia.fecha,
          fecha_formateada: formatearFecha(asistencia.fecha),
          sesion: 'General',
          estudiantes: [],
          presentes: 0,
          ausentes: 0,
          total: 0
        }
      }
      
      historialAgrupado[asistencia.fecha].estudiantes.push({
        id: asistencia.estudiante_id,
        presente: asistencia.presente === 1 || asistencia.presente === true
      })
      
      if (asistencia.presente === 1 || asistencia.presente === true) {
        historialAgrupado[asistencia.fecha].presentes += 1
      } else {
        historialAgrupado[asistencia.fecha].ausentes += 1
      }
      
      historialAgrupado[asistencia.fecha].total += 1
    })
    
    return Object.values(historialAgrupado)
  } catch (error: any) {
    console.error('Error obteniendo historial local:', error)
    return []
  }
}

// Función auxiliar para formatear fecha
const formatearFecha = (fecha: string): string => {
  try {
    const date = new Date(fecha + 'T00:00:00')
    const dias = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
    const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
    
    const diaSemana = dias[date.getDay()]
    const dia = date.getDate()
    const mes = meses[date.getMonth()]
    const año = date.getFullYear()
    
    return `${diaSemana}, ${dia} de ${mes} de ${año}`
  } catch {
    return fecha
  }
}

// Obtener cambios de asistencia pendientes de sincronizar
export const obtenerAsistenciasPendientes = async (): Promise<any[]> => {
  try {
    const result = await db.getAllAsync<any>(
      `SELECT * FROM asistencias_local WHERE synced = 0
       ORDER BY fecha DESC, curso_id ASC`
    )
    return result || []
  } catch (error: any) {
    console.error('Error obteniendo asistencias pendientes:', error)
    return []
  }
}

// Marcar asistencias como sincronizadas
export const marcarAsistenciasComoSincronizadas = async (
  cursoId: number,
  fecha: string
): Promise<void> => {
  try {
    await db.runAsync(
      `UPDATE asistencias_local SET synced = 1 
       WHERE curso_id = ? AND fecha = ?`,
      [cursoId, fecha]
    )
    console.log('Asistencias marcadas como sincronizadas')
  } catch (error: any) {
    console.error('Error marcando sincronizadas:', error)
    throw error
  }
}

// Limpiar asistencias sincronizadas
export const limpiarAsistenciasSincronizadas = async (): Promise<void> => {
  try {
    await db.runAsync(`DELETE FROM asistencias_local WHERE synced = 1`)
    console.log('Asistencias sincronizadas eliminadas')
  } catch (error: any) {
    console.error('Error limpiando asistencias:', error)
    throw error
  }
}

// ========== FUNCIONES PARA ADMIN OFFLINE ==========

// Guardar profesores localmente
export const guardarProfesoresLocal = async (profesores: any[]): Promise<void> => {
  try {
    await db.runAsync('DELETE FROM profesores_local;')
    
    for (const profesor of profesores) {
      await db.runAsync(
        `INSERT OR REPLACE INTO profesores_local (id, name, email, telefono, especialidad, biografia, url_foto, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          profesor.id,
          profesor.nombre || profesor.name,
          profesor.email,
          profesor.telefono || '',
          profesor.especialidad || '',
          profesor.biografia || '',
          profesor.url_foto || '',
          new Date().toISOString(),
        ]
      )
    }
    console.log('Profesores guardados localmente')
  } catch (error: any) {
    console.error('Error guardando profesores local:', error)
    throw error
  }
}

// Obtener profesores locales
export const obtenerProfesoresLocal = async (): Promise<any[]> => {
  try {
    const result = await db.getAllAsync<any>('SELECT * FROM profesores_local ORDER BY name ASC;')
    return result || []
  } catch (error: any) {
    console.error('Error obteniendo profesores local:', error)
    return []
  }
}

// Guardar cambios pendientes de cursos (ediciones, cambio de profesor, etc)
export const guardarCambiosPendientes = async (tipo: string, datos: any): Promise<void> => {
  try {
    await db.runAsync(
      `INSERT INTO cambios_pendientes (tipo, datos, timestamp)
       VALUES (?, ?, ?);`,
      [tipo, JSON.stringify(datos), Date.now()]
    )
    console.log(`Cambio pendiente guardado: ${tipo}`)
  } catch (error: any) {
    console.error('Error guardando cambio pendiente:', error)
    throw error
  }
}
// Limpiar toda la base de datos local
export const limpiarBaseDatosLocal = async (): Promise<void> => {
  try {
    await db.runAsync(`DELETE FROM cursos_local;`)
    await db.runAsync(`DELETE FROM estudiantes_local;`)
    await db.runAsync(`DELETE FROM inscripciones_local;`)
    await db.runAsync(`DELETE FROM asistencias_local;`)
    await db.runAsync(`DELETE FROM profesores_local;`)
    await db.runAsync(`DELETE FROM cambios_pendientes;`)
    console.log('Base de datos local limpiada')
  } catch (error: any) {
    console.error('Error limpiando BD local:', error)
    throw error
  }
}

// Guardar todos los estudiantes en caché local
export const guardarEstudiantesLocal = async (estudiantes: any[]): Promise<void> => {
  try {
    // Guardar todos los estudiantes
    for (const estudiante of estudiantes) {
      await db.runAsync(
        `INSERT OR REPLACE INTO estudiantes_local (id, nombre, apellidos, cedula, correo, email, telefono, fecha_nacimiento, sexo, nacionalidad, tipo_documento, canton, parroquia, barrio, direccion, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          estudiante.id,
          estudiante.nombre || '',
          estudiante.apellidos || '',
          estudiante.cedula || '',
          estudiante.correo || '',
          estudiante.email || '',
          estudiante.telefono || '',
          estudiante.fecha_nacimiento || '',
          estudiante.sexo || '',
          estudiante.nacionalidad || '',
          estudiante.tipo_documento || '',
          estudiante.canton || '',
          estudiante.parroquia || '',
          estudiante.barrio || '',
          estudiante.direccion || '',
          new Date().toISOString()
        ]
      )
    }
    console.log('Estudiantes guardados en caché local:', estudiantes.length)
  } catch (error: any) {
    console.error('Error guardando estudiantes local:', error)
  }
}

// Obtener todos los estudiantes de la caché local
export const obtenerTodosEstudiantesLocal = async (): Promise<any[]> => {
  try {
    const result = await db.getAllAsync<any>(
      `SELECT * FROM estudiantes_local ORDER BY nombre ASC;`
    )
    return result || []
  } catch (error: any) {
    console.error('Error obteniendo estudiantes local:', error)
    return []
  }
}

// Guardar edición pendiente de estudiante (para sincronización posterior)
export const guardarEdicionEstudiantePendiente = async (estudianteId: number, datosEditados: any): Promise<void> => {
  try {
    await db.runAsync(
      `INSERT INTO ediciones_estudiantes_pendientes (estudiante_id, datos_editados, timestamp, sincronizado)
       VALUES (?, ?, ?, 0);`,
      [estudianteId, JSON.stringify(datosEditados), Date.now()]
    )
    console.log('Edición de estudiante guardada como pendiente:', estudianteId)
  } catch (error: any) {
    console.error('Error guardando edición pendiente:', error)
  }
}

// Obtener ediciones pendientes de estudiantes
export const obtenerEdicionesPendientesEstudiantes = async (): Promise<any[]> => {
  try {
    const result = await db.getAllAsync<any>(
      `SELECT * FROM ediciones_estudiantes_pendientes WHERE sincronizado = 0;`
    )
    return result || []
  } catch (error: any) {
    console.error('Error obteniendo ediciones pendientes:', error)
    return []
  }
}

// Marcar edición como sincronizada
export const marcarEdicionComoSincronizada = async (edicionId: number): Promise<void> => {
  try {
    await db.runAsync(
      `UPDATE ediciones_estudiantes_pendientes SET sincronizado = 1 WHERE id = ?;`,
      [edicionId]
    )
  } catch (error: any) {
    console.error('Error marcando edición como sincronizada:', error)
  }
}

// Actualizar estudiante localmente sin conexión
export const actualizarEstudianteLocal = async (estudianteId: number, datosActualizados: any): Promise<void> => {
  try {
    // Construir el UPDATE de forma segura
    const campos = Object.keys(datosActualizados)
    if (campos.length === 0) {
      console.log('No hay datos para actualizar')
      return
    }

    const setClause = campos.map(campo => `${campo} = ?`).join(', ')
    const valores = campos.map(campo => datosActualizados[campo])
    
    await db.runAsync(
      `UPDATE estudiantes_local SET ${setClause} WHERE id = ?;`,
      [...valores, estudianteId]
    )
    
    // Guardar como edición pendiente para sincronización
    await guardarEdicionEstudiantePendiente(estudianteId, datosActualizados)
    console.log('Estudiante actualizado localmente:', estudianteId)
  } catch (error: any) {
    console.error('Error actualizando estudiante local:', error.message)
  }
}

