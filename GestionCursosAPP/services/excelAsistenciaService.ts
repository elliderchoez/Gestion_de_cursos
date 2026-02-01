import * as XLSX from 'xlsx'
import * as FileSystem from 'expo-file-system/legacy'
import * as Sharing from 'expo-sharing'

interface AsistenciaData {
  estudiante: string
  cedula: string
  presentes: number
  ausentes: number
  asistencias_totales: number
  porcentaje_asistencia: string
}

interface CursoInfo {
  nombre: string
  profesor?: string
  fecha_inicio?: string
  fecha_fin?: string
  duracion_horas?: number
}

// Generar y descargar reporte de asistencia en Excel
 
export const generarExcelAsistencia = async (
  curso: CursoInfo,
  asistencias: AsistenciaData[]
): Promise<{ success: boolean; fileName?: string; error?: string }> => {
  try {
    // Crear workbook con UNA SOLA hoja
    const wb = XLSX.utils.book_new()

    // Preparar datos con encabezados del curso y detalle de asistencia
    const allData = [
      ['REPORTE DE ASISTENCIA - EDUCACIÓN CONTINUA'],
      [],
      ['INFORMACIÓN DEL CURSO'],
      ['Curso:', curso.nombre],
      ['Profesor:', curso.profesor || 'N/A'],
      ['Período:', `${curso.fecha_inicio || 'N/A'} a ${curso.fecha_fin || 'N/A'}`],
      ['Horas de Duración:', curso.duracion_horas || 'N/A'],
      ['Fecha de Generación:', new Date().toLocaleDateString('es-ES')],
      [],
      ['ESTADÍSTICAS GENERALES'],
      ['Total de Estudiantes:', asistencias.length],
      [
        'Asistencia Promedio:',
        asistencias.length > 0
          ? `${(asistencias.reduce((sum, a) => {
              const num = parseFloat(a.porcentaje_asistencia.replace('%', ''))
              return sum + num
            }, 0) / asistencias.length).toFixed(2)}%`
          : '0%'
      ],
      [
        'Estudiantes Aprobados (≥75%):',
        asistencias.filter(a => {
          const porcentaje = parseFloat(a.porcentaje_asistencia.replace('%', ''))
          return porcentaje >= 75
        }).length
      ],
      [
        'Estudiantes Reprobados (<75%):',
        asistencias.filter(a => {
          const porcentaje = parseFloat(a.porcentaje_asistencia.replace('%', ''))
          return porcentaje < 75
        }).length
      ],
      [],
      ['DETALLE DE ASISTENCIA'],
      [
        'No.',
        'Nombre Completo',
        'Cédula',
        'Asistencias',
        'Ausencias',
        'Total de Clases',
        'Porcentaje de Asistencia',
        'Estado'
      ],
      ...asistencias.map((a, idx) => {
        const porcentaje = parseFloat(a.porcentaje_asistencia.replace('%', ''))
        const estado = porcentaje >= 75 ? 'APROBADO' : 'REPROBADO'

        return [
          idx + 1,
          a.estudiante,
          a.cedula,
          a.presentes,
          a.ausentes,
          a.asistencias_totales,
          a.porcentaje_asistencia,
          estado
        ]
      })
    ]

    const ws = XLSX.utils.aoa_to_sheet(allData)
    ws['!cols'] = [
      { wch: 5 },
      { wch: 25 },
      { wch: 15 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 20 },
      { wch: 12 }
    ]

    // Aplicar estilos a la cabecera de detalle (fila 22 aprox)
    const headerRowIndex = allData.findIndex(row => row[0] === 'No.')
    if (headerRowIndex !== -1) {
      const headerRange = XLSX.utils.decode_range(`A${headerRowIndex + 1}:H${headerRowIndex + 1}`)
      for (let C = headerRange.s.c; C <= headerRange.e.c; ++C) {
        const cellAddress = XLSX.utils.encode_col(C) + (headerRowIndex + 1)
        if (!ws[cellAddress]) continue
        ws[cellAddress].s = {
          fill: { fgColor: { rgb: 'FF155BB4' } },
          font: { bold: true, color: { rgb: 'FFFFFFFF' } },
          alignment: { horizontal: 'center', vertical: 'center' }
        }
      }
    }

    XLSX.utils.book_append_sheet(wb, ws, 'Asistencia')

    // GENERAR ARCHIVO 
    const fileName = `Asistencia_${curso.nombre.replace(/\s+/g, '_')}_${new Date().getTime()}.xlsx`
    const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' })

    const filePath = `${FileSystem.cacheDirectory || '/'}${fileName}`
    
    await FileSystem.writeAsStringAsync(filePath, wbout, {
      encoding: 'base64'
    })

    console.log('Excel generado:', filePath)

    return { success: true, fileName }
  } catch (error: any) {
    console.error('Error generando Excel:', error)
    return {
      success: false,
      error: error.message || 'Error al generar el Excel'
    }
  }
}


//Compartir archivo Excel
 
export const compartirExcelAsistencia = async (fileName: string): Promise<boolean> => {
  try {
    
    const filePath = `${FileSystem.cacheDirectory || '/'}${fileName}`

    
    const fileInfo = await FileSystem.getInfoAsync(filePath)
    if (!fileInfo.exists) {
      console.error('Archivo no encontrado:', filePath)
      return false
    }

    // Compartir
    const canShare = await Sharing.isAvailableAsync()
    if (!canShare) {
      console.log('No se puede compartir en este dispositivo')
      return false
    }

    await Sharing.shareAsync(filePath, {
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      dialogTitle: 'Compartir Reporte de Asistencia'
    })

    return true
  } catch (error: any) {
    console.error('Error compartiendo Excel:', error)
    return false
  }
}


//Descargar archivo Excel
 
export const descargarExcelAsistencia = async (fileName: string): Promise<boolean> => {
  try {
    
    const filePath = `${FileSystem.cacheDirectory || '/'}${fileName}`

    
    const fileInfo = await FileSystem.getInfoAsync(filePath)
    if (!fileInfo.exists) {
      console.error('Archivo no encontrado:', filePath)
      return false
    }

    
    console.log('Archivo disponible en:', filePath)

    return true
  } catch (error: any) {
    console.error('Error descargando Excel:', error)
    return false
  }
}
