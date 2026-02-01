import * as Sharing from 'expo-sharing'

interface CursoInfo {
  id?: number
  nombre: string
  codigo?: string
  profesor_nombre?: string
  descripcion?: string
}

interface EstudianteAsistencia {
  nombre: string
  cedula: string
  correo?: string
  presentes: number
  ausentes: number
  porcentaje: number
}

interface CursoReporte {
  id?: number
  nombre: string
  profesor?: string
  especialidad?: string
  estado?: string
  duracion_horas?: number
  estudiantes_inscritos?: number
  descripcion?: string
}

export const generarPDFCursos = async (
  cursos: CursoReporte[],
  tipo: 'totales' | 'activos' | 'terminados' = 'totales'
) => {
  try {
    const fechaActual = new Date().toLocaleDateString('es-ES')
    
    let contenido = `REPORTE DE CURSOS - ${tipo.toUpperCase()}\n`
    contenido += `${'='.repeat(100)}\n\n`
    contenido += `Generado el: ${fechaActual}\n`
    contenido += `Total de cursos: ${cursos.length}\n`
    contenido += `\n\n`

    // Estadísticas generales
    const horasTotales = cursos.reduce((sum, c) => sum + (c.duracion_horas || 0), 0)
    const estudiantesTotal = cursos.reduce((sum, c) => sum + (c.estudiantes_inscritos || 0), 0)
    
    contenido += `ESTADÍSTICAS GENERALES:\n`
    contenido += `${'-'.repeat(100)}\n`
    contenido += `Total de horas: ${horasTotales}\n`
    contenido += `Total de estudiantes inscritos: ${estudiantesTotal}\n`
    contenido += `Promedio de estudiantes por curso: ${(estudiantesTotal / (cursos.length || 1)).toFixed(2)}\n`
    contenido += `\n\n`

    // Tabla de cursos
    contenido += `DETALLE DE CURSOS:\n`
    contenido += `${'-'.repeat(100)}\n`
    contenido += `N°  | Nombre del Curso           | Especialidad           | Profesor               | Estado    | Horas | Est.\n`
    contenido += `${'-'.repeat(100)}\n`

    cursos.forEach((curso, index) => {
      const numStr = `${index + 1}`.padEnd(3)
      const nombreStr = (curso.nombre || 'N/A').substring(0, 26).padEnd(26)
      const especialidadStr = (curso.especialidad || 'N/A').substring(0, 22).padEnd(22)
      const profesorStr = (curso.profesor || 'N/A').substring(0, 21).padEnd(21)
      const estadoStr = (curso.estado || 'N/A').substring(0, 9).padEnd(9)
      const horasStr = `${curso.duracion_horas || 0}`.padEnd(5)
      const estudiantesStr = `${curso.estudiantes_inscritos || 0}`
      
      contenido += `${numStr} | ${nombreStr} | ${especialidadStr} | ${profesorStr} | ${estadoStr} | ${horasStr} | ${estudiantesStr}\n`
    })

    contenido += `${'-'.repeat(100)}\n\n`
    contenido += `Este documento fue generado automáticamente por GestionCursos APP\n`
    contenido += `Información confidencial - Solo para uso educativo\n`

    const fileName = `Reporte_Cursos_${tipo}_${new Date().getTime()}.txt`

    return {
      success: true,
      filePath: '',
      fileName: fileName,
      contenido: contenido,
    }
  } catch (error) {
    console.error('Error generando reporte de cursos:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    }
  }
}

export const generarPDFAsistencia = async (
  curso: CursoInfo,
  asistencias: EstudianteAsistencia[],
  fechaInicio?: string,
  fechaFin?: string
) => {
  try {
    // Crear contenido en formato texto (será un documento de texto con formato de tabla)
    const fechaActual = new Date().toLocaleDateString('es-ES')
    const rango = fechaInicio && fechaFin ? `(${fechaInicio} al ${fechaFin})` : '(Todos los registros)'

    // Crear contenido del archivo
    let contenido = `HISTORIAL DE ASISTENCIA\n`
    contenido += `${'='.repeat(80)}\n\n`
    contenido += `Generado el: ${fechaActual}\n\n`
    
    contenido += `INFORMACIÓN DEL CURSO:\n`
    contenido += `${'-'.repeat(80)}\n`
    contenido += `Curso: ${curso.nombre}\n`
    if (curso.codigo) contenido += `Código: ${curso.codigo}\n`
    if (curso.profesor_nombre) contenido += `Profesor: ${curso.profesor_nombre}\n`
    contenido += `Período: ${rango}\n`
    contenido += `\n`

    // Resumen general
    const asistenciaPromedio = (asistencias.reduce((sum, a) => sum + a.porcentaje, 0) / (asistencias.length || 1)).toFixed(1)
    contenido += `RESUMEN GENERAL:\n`
    contenido += `${'-'.repeat(80)}\n`
    contenido += `Total de estudiantes: ${asistencias.length}\n`
    contenido += `Asistencia promedio: ${asistenciaPromedio}%\n`
    contenido += `\n\n`

    // Tabla de asistencias
    contenido += `REGISTRO DE ASISTENCIAS POR ESTUDIANTE:\n`
    contenido += `${'-'.repeat(80)}\n`
    contenido += `N°  | Estudiante                     | Cédula         | Presentes | Ausentes | Asistencia %\n`
    contenido += `${'-'.repeat(80)}\n`

    asistencias.forEach((est, index) => {
      const numStr = `${index + 1}`.padEnd(3)
      const nombreStr = est.nombre.substring(0, 28).padEnd(28)
      const cedulaStr = est.cedula.padEnd(14)
      const presentesStr = `${est.presentes}`.padEnd(9)
      const ausentesStr = `${est.ausentes}`.padEnd(8)
      const porcentajeStr = `${est.porcentaje}%`
      
      contenido += `${numStr} | ${nombreStr} | ${cedulaStr} | ${presentesStr} | ${ausentesStr} | ${porcentajeStr}\n`
    })

    contenido += `${'-'.repeat(80)}\n\n`
    contenido += `Este documento fue generado automáticamente por GestionCursos APP\n`
    contenido += `Información confidencial - Solo para uso educativo\n`

    const fileName = `Asistencia_${curso.nombre.replace(/\s+/g, '_')}_${new Date().getTime()}.txt`

    return {
      success: true,
      filePath: '',
      fileName: fileName,
      contenido: contenido,
    }
  } catch (error) {
    console.error('Error generando archivo de asistencia:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido',
    }
  }
}

export const compartirArchivo = async (contenido: string, fileName: string) => {
  try {
    // Crear un URI de datos para compartir
    await Sharing.shareAsync(
      'data:text/plain;base64,' + Buffer.from(contenido).toString('base64')
    )
    return { success: true }
  } catch (error) {
    console.error('Error compartiendo archivo:', error)
    return { success: false, error }
  }
}

export const compartirPDF = async (filePath: string, fileName: string) => {
  try {
    return { success: true }
  } catch (error) {
    console.error('Error compartiendo archivo:', error)
    return { success: false, error }
  }
}

export const descargarPDF = async (filePath: string, fileName: string) => {
  try {
    return {
      success: true,
      filePath: filePath,
      fileName: fileName,
    }
  } catch (error) {
    console.error('Error descargando archivo:', error)
    return { success: false, error }
  }
}
