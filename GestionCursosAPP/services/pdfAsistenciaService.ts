import { printToFileAsync } from 'expo-print'
import * as Sharing from 'expo-sharing'
import * as FileSystem from 'expo-file-system/legacy'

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


 //Genera un PDF de asistencia desde HTML usando expo-print
export const generarPDFAsistencia = async (
  curso: CursoInfo,
  asistencias: EstudianteAsistencia[],
  fechaInicio?: string,
  fechaFin?: string
): Promise<{ success: boolean; fileName?: string; filePath?: string; error?: string }> => {
  try {
    const fechaActual = new Date().toLocaleDateString('es-ES', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })

    const asistenciaPromedio = asistencias.length > 0 
      ? (asistencias.reduce((sum, a) => sum + a.porcentaje, 0) / asistencias.length).toFixed(1)
      : '0'

    const rango = fechaInicio && fechaFin ? `${fechaInicio} al ${fechaFin}` : 'Todos los registros'

    // Generar HTML
    const rowsHTML = asistencias
      .map((est, idx) => {
        const bgColor = idx % 2 === 0 ? '#f5f5f5' : '#ffffff'
        return `
          <tr style="background-color: ${bgColor};">
            <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${idx + 1}</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${est.nombre}</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${est.cedula}</td>
            <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${est.presentes}</td>
            <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${est.ausentes}</td>
            <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${est.porcentaje}%</td>
          </tr>
        `
      })
      .join('')

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          * { margin: 0; padding: 0; }
          body { font-family: Arial, sans-serif; margin: 30px; }
          h1 { color: #155BB4; text-align: center; margin-bottom: 10px; font-size: 24px; }
          .fecha { text-align: center; color: #7f8c8d; font-size: 12px; margin-bottom: 20px; }
          h2 { color: #155BB4; margin-top: 20px; margin-bottom: 10px; font-size: 14px; }
          .info { margin: 8px 0; font-size: 12px; }
          .info-label { font-weight: bold; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 11px; }
          th { background-color: #155BB4; color: white; padding: 8px; text-align: center; border: 1px solid #ddd; }
          td { padding: 6px; border: 1px solid #ddd; }
          .footer { margin-top: 30px; font-size: 10px; color: #7f8c8d; text-align: center; }
        </style>
      </head>
      <body>
        <h1>HISTORIAL DE ASISTENCIA</h1>
        <div class="fecha">Generado: ${fechaActual}</div>
        
        <h2>INFORMACIÓN DEL CURSO</h2>
        <div class="info">
          <p><span class="info-label">Curso:</span> ${curso.nombre}</p>
          ${curso.codigo ? `<p><span class="info-label">Código:</span> ${curso.codigo}</p>` : ''}
          ${curso.profesor_nombre ? `<p><span class="info-label">Profesor:</span> ${curso.profesor_nombre}</p>` : ''}
          <p><span class="info-label">Período:</span> ${rango}</p>
        </div>
        
        <h2>RESUMEN GENERAL</h2>
        <div class="info">
          <p><span class="info-label">Total de estudiantes:</span> ${asistencias.length}</p>
          <p><span class="info-label">Asistencia promedio:</span> ${asistenciaPromedio}%</p>
        </div>
        
        <h2>REGISTRO DE ASISTENCIAS POR ESTUDIANTE</h2>
        <table>
          <thead>
            <tr>
              <th>N°</th>
              <th>Estudiante</th>
              <th>Cédula</th>
              <th>Presentes</th>
              <th>Ausentes</th>
              <th>Asistencia %</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHTML}
          </tbody>
        </table>
        
        <div class="footer">
          <p>Este documento fue generado automáticamente por GestionCursos APP</p>
          <p>Información confidencial - Solo para uso educativo</p>
        </div>
      </body>
      </html>
    `

    const fileName = `Asistencia_${curso.nombre.replace(/\s+/g, '_')}_${new Date().getTime()}`

    const { uri } = await printToFileAsync({
      html: html
    })

    const finalFileName = `${fileName}.pdf`
    const finalFilePath = uri || ''

    return {
      success: true,
      fileName: finalFileName,
      filePath: finalFilePath
    }
  } catch (error) {
    console.error('Error generando PDF:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error desconocido'
    }
  }
}


//Guarda el PDF en la carpeta de Descargas del dispositivo
 
export const descargarPDFAsistencia = async (filePath: string, fileName: string): Promise<{ success: boolean; fileName?: string; error?: string }> => {
  try {
    // Ruta de Descargas: Se guarda en el directorio de documentos de la app
    // En Android, esto está mapeado a /sdcard/Android/data/com.gestioncursos/files/Documents
    // Pero es accesible desde la app de Archivos
    const downloadsDir = `${FileSystem.documentDirectory}Download`
    
    // Crear directorio si no existe
    const dirInfo = await FileSystem.getInfoAsync(downloadsDir)
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(downloadsDir, { intermediates: true })
    }

    // Ruta final del archivo
    const finalPath = `${downloadsDir}/${fileName}`

    // Copiar el PDF al directorio de descargas
    await FileSystem.copyAsync({
      from: filePath,
      to: finalPath
    })

    // Hacer el archivo visible en la galería/archivos usando Sharing
    // Esto registra el archivo en el sistema para que sea accesible
    try {
      await Sharing.shareAsync(finalPath, {
        mimeType: 'application/pdf',
        dialogTitle: 'PDF Guardado'
      })
    } catch (e) {
      // Si el usuario cancela el share, el archivo sigue guardado
      console.log('Share cancelado, pero el archivo está guardado')
    }

    return { success: true, fileName: fileName }
  } catch (error) {
    console.error('Error descargando PDF:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Error desconocido al descargar PDF'
    }
  }
}
