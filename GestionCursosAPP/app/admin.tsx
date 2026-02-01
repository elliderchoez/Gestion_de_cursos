import React, { useState, useEffect, useCallback, useRef } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, TextInput, FlatList, ActivityIndicator, Share, Platform } from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { api } from '../api'
import { DayPicker } from '../components/DayPicker'
import * as DocumentPicker from 'expo-document-picker'
import * as XLSX from 'xlsx'
import * as FileSystem from 'expo-file-system/legacy'
import * as Sharing from 'expo-sharing'
import * as Print from 'expo-print'
import { guardarAsistenciasLocal, obtenerAsistenciasLocal, marcarAsistenciasComoSincronizadas, migrateDatabase, guardarCursosLocal, obtenerCursosLocal, guardarProfesoresLocal, obtenerProfesoresLocal, guardarCambiosPendientes, obtenerCambiosPendientes, obtenerHistorialAsistenciasLocal, guardarEstudiantesLocal, obtenerTodosEstudiantesLocal, guardarEstudiantesDelCursoLocal, obtenerEstudiantesLocal, guardarEdicionEstudiantePendiente, obtenerEdicionesPendientesEstudiantes, marcarEdicionComoSincronizada, actualizarEstudianteLocal, inscribirEstudianteLocal, guardarInscripcionPendiente, eliminarCambioPendiente, actualizarProfesorLocal, guardarEstudianteLocal } from '../services/dbLocal'
import { generarPDFAsistencia, compartirPDF } from '../services/pdfService'
import { generarPDFAsistencia as generarPDFReal, descargarPDFAsistencia } from '../services/pdfAsistenciaService'
import { generarExcelAsistencia, compartirExcelAsistencia } from '../services/excelAsistenciaService'
import NetInfo from '@react-native-community/netinfo'

export default function AdminHome() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const [activeTab, setActiveTab] = useState<'dashboard' | 'profesores' | 'estudiantes' | 'cursos' | 'reportes'>('dashboard')
  const [createProfessorVisible, setCreateProfessorVisible] = useState(false)
  const [createCourseVisible, setCreateCourseVisible] = useState(false)
  const [professorData, setProfessorData] = useState({ name: '', email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [profesores, setProfesores] = useState<any[]>([])
  const [profesoresLoading, setProfesoresLoading] = useState(false)
  const [cursos, setCursos] = useState<any[]>([])
  const [cursosLoading, setCursosLoading] = useState(false)
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [busquedaCursos, setBusquedaCursos] = useState('')
  const [filtroAvanzadoCursos, setFiltroAvanzadoCursos] = useState({
    profesor: '',
    estado: 'todos',
    dia: '',
    duracion_min: '',
    duracion_max: '',
  })
  const [estadisticas, setEstadisticas] = useState({
    cursos: {
      total: 0,
      activos: 0,
      terminados: 0,
    },
    profesores: 0,
    estudiantes: 0,
    inscripciones: 0,
  })
  const [estadisticasLoading, setEstadisticasLoading] = useState(false)
  const [searchProfessor, setSearchProfessor] = useState('')
  const [selectedProfessor, setSelectedProfessor] = useState<any>(null)
  const [courseData, setCourseData] = useState({
    nombre: '',
    descripcion: '',
    duracion_horas: '',
    horarios: [] as Array<{ dia: string; hora_inicio: string; hora_fin: string }>,
  })
  const [loadingCourse, setLoadingCourse] = useState(false)
  const [showProfessorMenu, setShowProfessorMenu] = useState(false)
  const [profesorDetallesVisible, setProfesorDetallesVisible] = useState(false)
  const [profesorSeleccionado, setProfesorSeleccionado] = useState<any>(null)
  const [cursosProfesor, setCursosProfesor] = useState<any[]>([])
  const [editandoProfesor, setEditandoProfesor] = useState(false)
  const [datosEditarProfesor, setDatosEditarProfesor] = useState({ name: '', email: '', telefono: '', especialidad: '', biografia: '', url_foto: '' })
  const [searchProfesores, setSearchProfesores] = useState('')
  
  
  const [estudiantes, setEstudiantes] = useState<any[]>([])
  const [estudiantesLoading, setEstudiantesLoading] = useState(false)
  const [searchEstudiantes, setSearchEstudiantes] = useState('')
  const [estudianteSeleccionado, setEstudianteSeleccionado] = useState<any>(null)
  const [estudianteDetallesVisible, setEstudianteDetallesVisible] = useState(false)
  const [editandoEstudiante, setEditandoEstudiante] = useState(false)
  const [datosEditarEstudiante, setDatosEditarEstudiante] = useState({ 
    nombre: '', 
    apellidos: '',
    cedula: '', 
    correo: '', 
    telefono: '', 
    fecha_nacimiento: '',
    sexo: '',
    nacionalidad: '',
    tipo_documento: '',
    canton: '',
    parroquia: '',
    barrio: '',
    direccion: ''
  })
  const [cursoActualEstudiante, setCursoActualEstudiante] = useState<any>(null)
  
  
  const [cursoDetallesVisible, setCursoDetallesVisible] = useState(false)
  const [cursoSeleccionadoDetalles, setCursoSeleccionadoDetalles] = useState<any>(null)
  const [estudiantesCursoDetalles, setEstudiantesCursoDetalles] = useState<any[]>([])
  const [cursosDelEstudianteActual, setCursosDelEstudianteActual] = useState<any[]>([])
  const [cargandoCursosEstudiante, setCargandoCursosEstudiante] = useState(false)
  const [editandoCurso, setEditandoCurso] = useState(false)
  const [datosEditarCurso, setDatosEditarCurso] = useState<any>(null)
  const [mostrarInscripcionManualAdmin, setMostrarInscripcionManualAdmin] = useState(false)
  const [datosNuevoEstudianteAdmin, setDatosNuevoEstudianteAdmin] = useState<any>({
    nombre: '',
    apellidos: '',
    correo: '',
    telefono: '',
    fecha_nacimiento: '',
    sexo: '',
    nacionalidad: '',
    tipo_documento: '',
    cedula: '',
    canton: '',
    parroquia: '',
    barrio: '',
    direccion: '',
  })
  const [inscribiendoAdmin, setInscribiendoAdmin] = useState(false)
  
  
  const [mostrarBuscadorAvanzado, setMostrarBuscadorAvanzado] = useState(false)
  const [filtrosBuscador, setFiltrosBuscador] = useState({
    nombre: '',
    especialidad: '',
    dia: '',
    profesor: '',
    duracion_min: '',
    duracion_max: '',
    estado: 'todos'
  })
  const [mostrarCambiarProfesor, setMostrarCambiarProfesor] = useState(false)
  const [mostrarSelectorProfesor, setMostrarSelectorProfesor] = useState(false)
  const [nuevoProfesorSeleccionado, setNuevoProfesorSeleccionado] = useState<any>(null)
  const [cambiantdoProfesor, setCambiandoProfesor] = useState(false)
  
  
  const [modalAsistencia, setModalAsistencia] = useState(false)
  const [modalHistorialAsistencia, setModalHistorialAsistencia] = useState(false)
  const [modalDetallesHistorial, setModalDetallesHistorial] = useState(false)
  const [modalDescargarAsistencia, setModalDescargarAsistencia] = useState(false)
  const [registroSeleccionadoDescarga, setRegistroSeleccionadoDescarga] = useState<any>(null)
  const [registroSeleccionadoDetalles, setRegistroSeleccionadoDetalles] = useState<any>(null)
  const [asistenciasData, setAsistenciasData] = useState<any[]>([])
  const [fechaAsistencia, setFechaAsistencia] = useState(new Date())
  const [asistenciasGuardadas, setAsistenciasGuardadas] = useState<{ [key: number]: boolean }>({})
  const [historialAsistencias, setHistorialAsistencias] = useState<any[]>([])
  const [cargandoAsistencia, setCargandoAsistencia] = useState(false)
  const [notasAsistencia, setNotasAsistencia] = useState<{ [key: number]: string }>({})
  const [tieneConexion, setTieneConexion] = useState(true)
  const [cargandoExcelAdmin, setCargandoExcelAdmin] = useState(false)
  const [fechaAsistenciaTexto, setFechaAsistenciaTexto] = useState(
    new Date().toISOString().split('T')[0]
  )
  const [cursosVisitados, setCursosVisitados] = useState<number[]>([])
  const [filtrosHistorial, setFiltrosHistorial] = useState({
    busqueda: '',
    fechaInicio: '',
    fechaFin: '',
    presentes: true,
    ausentes: true,
  })
  
 
  const [porcentajeAsistenciaMinimo, setPorcentajeAsistenciaMinimo] = useState('75')
  const [reportesData, setReportesData] = useState({
    totalCursos: 0,
    cursosActivos: 0,
    cursosTerminados: 0,
    totalEstudiantes: 0,
    totalProfesores: 0,
    asistenciaPromedio: 0,
    estudiantesAprobados: 0,
    estudiantesReprobados: 0,
  })
  const [cargandoReportes, setCargandoReportes] = useState(false)
  const [reportesPorCurso, setReportesPorCurso] = useState<any[]>([])
  const [mostrarDetalleReporte, setMostrarDetalleReporte] = useState(false)
  const [reporteSeleccionado, setReporteSeleccionado] = useState<any>(null)
  const [datosReporteDetallado, setDatosReporteDetallado] = useState<any[]>([])
  const [cargandoReporteDetallado, setCargandoReporteDetallado] = useState(false)
  
  
  const [filtrosReporte, setFiltrosReporte] = useState({
    sexo: '',
    edad: '',
    nacionalidad: '',
    ubicacion: '',
    especialidad: '',
    busqueda: '',
    diaSemana: '', 
  })
  const [busquedaCursoAsistencia, setBusquedaCursoAsistencia] = useState('')
  
  
  const [mostrarModalAsistenciaPorCurso, setMostrarModalAsistenciaPorCurso] = useState(false)
  const [mostrarListaCursos, setMostrarListaCursos] = useState(false)
  const [mostrarDetalleEstudiantesCurso, setMostrarDetalleEstudiantesCurso] = useState(false)
  const [cursoSeleccionadoAsistencia, setCursoSeleccionadoAsistencia] = useState<any>(null)
  const [estudiantesAsistenciaCurso, setEstudiantesAsistenciaCurso] = useState<any[]>([])
  const [cargandoEstudiantesAsistencia, setCargandoEstudiantesAsistencia] = useState(false)
  const [cargandoEstudiantesDetalles, setCargandoEstudiantesDetalles] = useState(false)
  const [filtrosCursosAsistencia, setFiltrosCursosAsistencia] = useState({
    nombre: '',
    profesor: '',
    dia: '',
  })
  const [cursosDisponiblesAsistencia, setCursosDisponiblesAsistencia] = useState<any[]>([])
  
  
  const [mostrarListaProfesoresReporte, setMostrarListaProfesoresReporte] = useState(false)
  const [mostrarDetalleCursosPorProfesor, setMostrarDetalleCursosPorProfesor] = useState(false)
  const [profesorSeleccionadoReporte, setProfesorSeleccionadoReporte] = useState<any>(null)
  const [cursosProfesorReporte, setCursosProfesorReporte] = useState<any[]>([])
  const [cargandoCursosProfesor, setCargandoCursosProfesor] = useState(false)
  
  
  const [mostrarSelectorSexo, setMostrarSelectorSexo] = useState(false)
  const [mostrarSelectorTipoDoc, setMostrarSelectorTipoDoc] = useState(false)

  useEffect(() => {
    if (activeTab === 'dashboard') {
      cargarEstadisticas()
    } else if (activeTab === 'profesores') {
      cargarProfesores()
    } else if (activeTab === 'estudiantes') {
      cargarEstudiantes()
    } else if (activeTab === 'cursos') {
      cargarCursos()
    }
  }, [activeTab])

  
  useEffect(() => {
    const init = async () => {
      try {
        await migrateDatabase()
      } catch (error) {
        console.error('Error en migración:', error)
      }
    }
    init()
  }, [])

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const nuevoEstadoConexion = state.isConnected ?? false
      setTieneConexion(nuevoEstadoConexion)
      
      // Si la conexión se restauró, sincronizar cambios pendientes
      if (nuevoEstadoConexion && !tieneConexion) {
        console.log('Conexión restaurada, sincronizando cambios...')
        setTimeout(() => {
          sincronizarCambiosPendientes()
        }, 1000)
      }
    })
    return () => unsubscribe()
  }, [tieneConexion])

  
  useEffect(() => {
    if (activeTab === 'cursos') {
      const interval = setInterval(() => {
        cargarCursos()
      }, 30000) 
      
      return () => clearInterval(interval)
    }
  }, [activeTab])

  
  useEffect(() => {
    if (activeTab === 'cursos') {
      cargarCursos()
    }
  }, [filtroAvanzadoCursos.estado])

 
  useEffect(() => {
    if (activeTab === 'dashboard') {
      const interval = setInterval(() => {
        cargarEstadisticas()
      }, 15000) 
      
      return () => clearInterval(interval)
    } else if (activeTab === 'reportes') {
      const cargarDatos = async () => {
        try {
          // Cargar todos los datos necesarios para reportes
          console.log('Cargando datos iniciales para reportes...')
          
          const cursosData = cursos && cursos.length > 0 ? cursos : await cargarCursos()
          const estudiantesData = estudiantes && estudiantes.length > 0 ? estudiantes : await cargarEstudiantes()
          const profesoresData = profesores && profesores.length > 0 ? profesores : await cargarProfesores()
          
          console.log('Datos iniciales cargados:')
          console.log(' - Cursos:', cursosData?.length || 0)
          console.log(' - Estudiantes:', estudiantesData?.length || 0)
          console.log(' - Profesores:', profesoresData?.length || 0)
          
          // Ahora cargar el historial y reportes
          if (historialPlano && historialPlano.length > 0) {
            console.log('Usando historial en caché:', historialPlano.length, 'registros')
            cargarReportes(historialPlano, cursosData, estudiantesData, profesoresData)
            return
          }
          
          console.log('Historial no está en caché, cargando...')
          if (cursosData && cursosData.length > 0) {
            console.log('Cargando historial de asistencias...')
            const historialData = await cargarHistorialAsistenciasCompleto(cursosData)
            console.log('Historial cargado con', historialData?.length || 0, 'registros')
            console.log('Calculando reportes con datos personalizados...')
            cargarReportes(historialData, cursosData, estudiantesData, profesoresData)
          } else {
            console.log('No hay cursos, generando reportes vacíos')
            cargarReportes([], cursosData, estudiantesData, profesoresData)
          }
        } catch (error) {
          console.error('Error cargando datos para reportes:', error)
          cargarReportes(historialPlano || [], cursos, estudiantes, profesores)
        }
      }
      
      cargarDatos()
      
    }
  }, [activeTab, porcentajeAsistenciaMinimo])


  const cargarEstadisticas = async () => {
    if (!tieneConexion) {
      // Sin conexión, calcular basado en datos locales
      setEstadisticasLoading(true)
      try {
        const estadisticasLocales = {
          cursos: {
            total: cursos.length,
            activos: cursos.filter((c: any) => c.estado === 'activo').length,
            terminados: cursos.filter((c: any) => c.estado === 'terminado').length,
          },
          profesores: profesores.length,
          estudiantes: estudiantes.length,
          inscripciones: estudiantes.length,
        }
        setEstadisticas(estadisticasLocales)
      } catch (error) {
        console.error('Error cargando estadísticas locales:', error)
      } finally {
        setEstadisticasLoading(false)
      }
      return
    }

    setEstadisticasLoading(true)
    try {
      const response = await api.get('/estadisticas')
      const statsData = response.data
      
      if (!statsData.estudiantes || statsData.estudiantes === 0) {
        try {
          const cursosResponse = await api.get('/cursos/listar-todos')
          const cursos = cursosResponse.data
          
          let totalEstudiantes = 0
          let totalInscripciones = 0
          
          for (const curso of cursos) {
            try {
              const estudiantesResponse = await api.get(`/cursos/${curso.id}/estudiantes`)
              const estudiantes = Array.isArray(estudiantesResponse.data) ? estudiantesResponse.data : []
              totalEstudiantes += estudiantes.length
              totalInscripciones += estudiantes.length
            } catch (error) {
              console.error(`Error cargando estudiantes del curso ${curso.id}:`, error)
            }
          }
          
          statsData.estudiantes = totalEstudiantes
          statsData.inscripciones = totalInscripciones
        } catch (error) {
          console.error('Error calculando estadísticas manualmente:', error)
        }
      }
      
      setEstadisticas(statsData)
    } catch (error) {
      console.error('Error cargando estadísticas:', error)
    } finally {
      setEstadisticasLoading(false)
    }
  }

  const descargarReporteCursosPDF = async (tipo: 'totales' | 'activos' | 'terminados') => {
    try {
      setCargandoReportes(true)
      
      let datosAExportar = datosReporteDetallado.filter((item: any) => {
        if (filtrosReporte.busqueda && !item.nombre?.toLowerCase().includes(filtrosReporte.busqueda.toLowerCase())) {
          return false
        }
        if (filtrosReporte.especialidad && !item.profesor?.toLowerCase().includes(filtrosReporte.especialidad.toLowerCase())) {
          return false
        }
        if (filtrosReporte.diaSemana) {
          const horariosTieneDia = item.horario?.toLowerCase().includes(filtrosReporte.diaSemana.toLowerCase())
          if (!horariosTieneDia) {
            return false
          }
        }
        return true
      })

      const horasTotales = datosAExportar.reduce((sum: number, c: any) => sum + (c.duracion_horas || 0), 0)
      const estudiantesTotal = datosAExportar.reduce((sum: number, c: any) => sum + (c.estudiantes_inscritos || 0), 0)
      
      const cursosConAsistencia = datosAExportar.filter((c: any) => c.asistencia_promedio !== null)
      const promedioAsistenciaTotal = cursosConAsistencia.length > 0 
        ? cursosConAsistencia.reduce((sum: number, c: any) => sum + (c.asistencia_promedio || 0), 0) / cursosConAsistencia.length
        : 0
      
      const fechaActual = new Date().toLocaleDateString('es-ES')

      let tablasHTML = datosAExportar.map((curso: any, index: number) => `
        <tr style="border-bottom: 1px solid #ddd; ${index % 2 === 0 ? 'background-color: #f9f9f9;' : ''}">
          <td style="padding: 8px; border: 1px solid #ddd;">${index + 1}</td>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>${curso.nombre}</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;">${curso.profesor || 'N/A'}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${curso.horario || 'No especificado'}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: center;"><span style="background-color: ${curso.estado === 'activo' ? '#4caf50' : '#ff9800'}; color: white; padding: 3px 8px; border-radius: 3px;">${curso.estado}</span></td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${curso.duracion_horas || 0}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${curso.estudiantes_inscritos || 0}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${curso.asistencia_promedio !== null && curso.asistencia_promedio !== undefined ? curso.asistencia_promedio.toFixed(2) + '%' : 'N/A'}</td>
        </tr>
      `).join('')

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Reporte de Cursos</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .header h1 { color: #155BB4; margin: 0; }
            .header p { color: #666; margin: 5px 0; }
            .stats { background-color: #f0f5ff; padding: 15px; margin-bottom: 20px; border-radius: 5px; }
            .stats-row { display: flex; justify-content: space-around; gap: 20px; }
            .stat-item { text-align: center; }
            .stat-item h3 { color: #155BB4; margin: 0 0 5px 0; }
            .stat-item p { margin: 0; color: #666; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background-color: #155BB4; color: white; padding: 12px; text-align: left; font-weight: bold; }
            .footer { margin-top: 30px; text-align: center; color: #999; font-size: 11px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>REPORTE DE CURSOS - ${tipo.toUpperCase()}</h1>
            <p>Generado el: ${fechaActual}</p>
            <p>Total de cursos: ${datosAExportar.length}</p>
          </div>

          <div class="stats">
            <div class="stats-row">
              <div class="stat-item">
                <h3>${horasTotales}</h3>
                <p>Total de Horas</p>
              </div>
              <div class="stat-item">
                <h3>${estudiantesTotal}</h3>
                <p>Estudiantes Inscritos</p>
              </div>
              <div class="stat-item">
                <h3>${promedioAsistenciaTotal.toFixed(2)}%</h3>
                <p>Promedio de Asistencia</p>
              </div>
            </div>
          </div>

          <h2>DETALLE DE CURSOS</h2>
          <table>
            <thead>
              <tr>
                <th style="width: 5%;">N°</th>
                <th style="width: 22%;">Nombre del Curso</th>
                <th style="width: 15%;">Profesor</th>
                <th style="width: 13%;">Horario</th>
                <th style="width: 10%; text-align: center;">Estado</th>
                <th style="width: 8%; text-align: center;">Horas</th>
                <th style="width: 12%; text-align: center;">Estudiantes</th>
                <th style="width: 12%; text-align: center;">Asistencia</th>
              </tr>
            </thead>
            <tbody>
              ${tablasHTML}
            </tbody>
          </table>

          <div class="footer">
            <p>Este documento fue generado automáticamente por GestionCursos APP</p>
            <p>Información confidencial - Solo para uso educativo</p>
          </div>
        </body>
        </html>
      `

      const fileName = `Reporte_Cursos_${tipo}_${new Date().getTime()}.pdf`
      const filePath = `${FileSystem.cacheDirectory}${fileName}`
      
      const pdfContent = await Print.printToFileAsync({
        html: html,
        base64: false
      })

      await FileSystem.writeAsStringAsync(filePath, pdfContent.uri, { encoding: FileSystem.EncodingType.UTF8 })

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(pdfContent.uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Reporte de Cursos ${tipo}`,
          UTI: 'com.adobe.pdf'
        })
      } else {
        Alert.alert('Información', 'El archivo PDF se ha generado pero no se puede compartir en este dispositivo.')
      }

      Alert.alert('Éxito', `Reporte de cursos ${tipo} descargado (${datosAExportar.length} cursos)`)
    } catch (error) {
      console.error('Error descargando reporte:', error)
      Alert.alert('Error', `No se pudo descargar el reporte: ${error}`)
    } finally {
      setCargandoReportes(false)
    }
  }

  const descargarPDFAsistenciaPorCurso = async () => {
    try {
      setCargandoReportes(true)
      const fechaActual = new Date().toLocaleDateString('es-ES')
      const minAsistencia = parseInt(porcentajeAsistenciaMinimo) || 75
      
      let tablasHTML = estudiantesAsistenciaCurso.map((est: any, index: number) => {
        const estadoColor = est.estado === 'APROBADO' ? '#4CAF50' : '#FF9800'
        return `
          <tr style="border-bottom: 1px solid #ddd; ${index % 2 === 0 ? 'background-color: #f9f9f9;' : ''}">
            <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${index + 1}</td>
            <td style="padding: 10px; border: 1px solid #ddd;">${est.nombre}</td>
            <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${est.cedula || 'N/A'}</td>
            <td style="padding: 10px; border: 1px solid #ddd; text-align: center; font-weight: bold;">${est.porcentaje.toFixed(2)}%</td>
            <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${est.presentes}</td>
            <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${est.ausentes}</td>
            <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${est.total}</td>
            <td style="padding: 10px; border: 1px solid #ddd; text-align: center; background-color: ${estadoColor}; color: white; font-weight: bold;">
              ${est.estado}
            </td>
          </tr>
        `
      }).join('')

      const totalAprobados = estudiantesAsistenciaCurso.filter((est: any) => est.estado === 'APROBADO').length
      const totalReprobados = estudiantesAsistenciaCurso.length - totalAprobados
      const porcentajeAprobacion = ((totalAprobados / estudiantesAsistenciaCurso.length) * 100).toFixed(2)

      const cursoInfo = cursoSeleccionadoAsistencia
      const profesor = cursos.find((c: any) => c.id === cursoSeleccionadoAsistencia.id)?.profesor?.name || 'N/A'

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Reporte de Asistencia - ${cursoInfo.nombre}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .header h1 { color: #155BB4; margin: 0; }
            .header p { color: #666; margin: 5px 0; }
            .info-box { background-color: #e8f4f8; padding: 12px; margin-bottom: 20px; border-left: 4px solid #155BB4; line-height: 1.6; }
            .info-box p { margin: 5px 0; color: #333; }
            .stats { display: flex; justify-content: space-around; flex-wrap: wrap; margin: 20px 0; }
            .stat-box { background-color: #f0f5ff; padding: 15px; border-radius: 5px; text-align: center; flex: 1; margin: 5px; min-width: 100px; }
            .stat-box h3 { color: #155BB4; margin: 0; font-size: 22px; }
            .stat-box p { margin: 5px 0; color: #666; font-size: 12px; }
            .stat-aprobado { color: #4CAF50; }
            .stat-reprobado { color: #FF9800; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background-color: #155BB4; color: white; padding: 12px; text-align: left; font-weight: bold; font-size: 11px; }
            td { padding: 10px; border: 1px solid #ddd; font-size: 12px; }
            .footer { margin-top: 30px; text-align: center; color: #999; font-size: 11px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>REPORTE DE ASISTENCIA</h1>
            <h2 style="color: #555; margin-top: 10px;">${cursoInfo.nombre}</h2>
            <p style="margin-top: 20px;">Generado el: ${fechaActual}</p>
          </div>

          <div class="info-box">
            <p><strong>Profesor:</strong> ${profesor}</p>
            <p><strong>Porcentaje mínimo para aprobar:</strong> ${minAsistencia}%</p>
            <p><strong>Total de estudiantes:</strong> ${estudiantesAsistenciaCurso.length}</p>
          </div>

          <div class="stats">
            <div class="stat-box">
              <h3>${estudiantesAsistenciaCurso.length}</h3>
              <p>Total de Estudiantes</p>
            </div>
            <div class="stat-box">
              <h3 class="stat-aprobado">${totalAprobados}</h3>
              <p>Aprobados (${porcentajeAprobacion}%)</p>
            </div>
            <div class="stat-box">
              <h3 class="stat-reprobado">${totalReprobados}</h3>
              <p>Reprobados</p>
            </div>
          </div>

          <h2 style="color: #155BB4; margin-top: 30px;">DETALLE DE ASISTENCIA POR ESTUDIANTE</h2>
          <table>
            <thead>
              <tr>
                <th style="width: 4%;">N°</th>
                <th style="width: 18%;">Nombre</th>
                <th style="width: 12%;">Cédula</th>
                <th style="width: 11%; text-align: center;">Porcentaje</th>
                <th style="width: 10%; text-align: center;">Presentes</th>
                <th style="width: 10%; text-align: center;">Ausentes</th>
                <th style="width: 10%; text-align: center;">Total</th>
                <th style="width: 15%; text-align: center;">Estado</th>
              </tr>
            </thead>
            <tbody>
              ${tablasHTML}
            </tbody>
          </table>

          <div class="footer">
            <p>Este documento fue generado automáticamente por GestionCursos APP</p>
            <p>Información confidencial - Solo para uso educativo</p>
          </div>
        </body>
        </html>
      `

      const fileName = `Reporte_Asistencia_${cursoInfo.nombre}_${new Date().getTime()}.pdf`
      
      const pdfContent = await Print.printToFileAsync({
        html: html,
        base64: false
      })

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(pdfContent.uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Reporte de Asistencia - ${cursoInfo.nombre}`,
          UTI: 'com.adobe.pdf'
        })
      } else {
        Alert.alert('Información', 'El archivo PDF se ha generado pero no se puede compartir en este dispositivo.')
      }

      Alert.alert('Éxito', `Reporte de asistencia descargado (${estudiantesAsistenciaCurso.length} estudiantes)`)
    } catch (error) {
      console.error('Error descargando reporte:', error)
      Alert.alert('Error', `No se pudo descargar el reporte: ${error}`)
    } finally {
      setCargandoReportes(false)
    }
  }

  const descargarPDFEstudiante = async (estudiante: any) => {
    try {
      setCargandoReportes(true)
      
      const cursosDelEstudiante = cursos.filter((c: any) => {
        const asistenciasEstudiante = historialAsistencias.filter(
          (a: any) => a.estudiante_id === estudiante.id && a.curso_id === c.id
        )
        return asistenciasEstudiante.length > 0
      })
      
      console.log('Cursos encontrados para estudiante:', cursosDelEstudiante.length)
      
      const cursosConStats = cursosDelEstudiante.map((curso: any) => {
        const asistenciasCurso = historialAsistencias.filter(
          (a: any) => a.estudiante_id === estudiante.id && a.curso_id === curso.id
        )
        
        const presentes = asistenciasCurso.filter((a: any) => a.presente).length
        const total = asistenciasCurso.length
        const porcentaje = total > 0 ? (presentes / total) * 100 : 0
        
        return {
          ...curso,
          presentes,
          ausentes: total - presentes,
          total_clases: total,
          porcentaje_asistencia: Math.round(porcentaje * 100) / 100,
          estado: porcentaje >= parseInt(porcentajeAsistenciaMinimo) ? 'APROBADO' : 'REPROBADO'
        }
      })
      
      const fechaActual = new Date().toLocaleDateString('es-ES')
      
      // Función para formatear fechas ISO a formato local
      const formatFecha = (fecha: any): string => {
        if (!fecha) return 'N/A'
        try {
          const date = new Date(fecha)
          if (isNaN(date.getTime())) return fecha
          return date.toLocaleDateString('es-ES', { 
            year: 'numeric', 
            month: '2-digit', 
            day: '2-digit' 
          })
        } catch (e) {
          return fecha || 'N/A'
        }
      }
      
      let tablasHTML = cursosConStats.map((curso: any, index: number) => `
        <tr style="border-bottom: 1px solid #ddd; ${index % 2 === 0 ? 'background-color: #f9f9f9;' : ''}">
          <td style="padding: 8px; border: 1px solid #ddd;">${index + 1}</td>
          <td style="padding: 8px; border: 1px solid #ddd;"><strong>${curso.nombre}</strong></td>
          <td style="padding: 8px; border: 1px solid #ddd;">${curso.profesor?.name || 'N/A'}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${curso.presentes}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${curso.ausentes}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${curso.total_clases}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: center; font-weight: bold;">${curso.porcentaje_asistencia.toFixed(2)}%</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: center; background-color: ${curso.estado === 'APROBADO' ? '#4caf50' : '#ff9800'}; color: white; border-radius: 3px;">${curso.estado}</td>
        </tr>
      `).join('')
      
      const promedioAsistencia = cursosConStats.length > 0 
        ? (cursosConStats.reduce((sum: number, c: any) => sum + c.porcentaje_asistencia, 0) / cursosConStats.length).toFixed(2)
        : 0
      
      const aprobados = cursosConStats.filter((c: any) => c.estado === 'APROBADO').length
      const reprobados = cursosConStats.length - aprobados
      
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Reporte del Estudiante - ${estudiante.nombre}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; line-height: 1.6; }
            .header { text-align: center; margin-bottom: 30px; border-bottom: 3px solid #155BB4; padding-bottom: 15px; }
            .header h1 { color: #155BB4; margin: 0; font-size: 28px; }
            .header p { color: #666; margin: 5px 0; }
            .section-title { color: #155BB4; font-size: 16px; font-weight: bold; margin-top: 20px; margin-bottom: 12px; border-bottom: 2px solid #155BB4; padding-bottom: 8px; }
            .student-info { background-color: #e8f4f8; padding: 15px; margin-bottom: 20px; border-left: 4px solid #155BB4; border-radius: 5px; }
            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
            .info-item { background-color: #fff; padding: 10px; border-radius: 5px; border: 1px solid #ddd; }
            .info-label { color: #666; font-size: 11px; font-weight: bold; text-transform: uppercase; margin-bottom: 3px; }
            .info-value { color: #333; font-size: 13px; font-weight: 600; }
            .stats { background-color: #f0f5ff; padding: 15px; margin-bottom: 20px; border-radius: 5px; }
            .stats-row { display: flex; justify-content: space-around; gap: 20px; }
            .stat-item { text-align: center; }
            .stat-item h3 { color: #155BB4; margin: 0 0 5px 0; font-size: 24px; }
            .stat-item p { margin: 0; color: #666; font-size: 13px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background-color: #155BB4; color: white; padding: 12px; text-align: left; font-weight: bold; font-size: 12px; }
            td { padding: 10px; border: 1px solid #ddd; font-size: 12px; }
            tr:nth-child(even) { background-color: #f9f9f9; }
            .footer { margin-top: 30px; text-align: center; color: #999; font-size: 11px; border-top: 1px solid #ddd; padding-top: 15px; }
            .location-info { background-color: #fff9e6; padding: 12px; border-left: 4px solid #ff9800; border-radius: 5px; margin: 10px 0; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>REPORTE ACADÉMICO DEL ESTUDIANTE</h1>
            <p>Generado el: ${fechaActual}</p>
          </div>

          <div class="section-title">📋 INFORMACIÓN PERSONAL</div>
          <div class="info-grid">
            <div class="info-item">
              <div class="info-label">Nombres y Apellidos</div>
              <div class="info-value">${estudiante.nombre} ${estudiante.apellidos || ''}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Tipo de Documento</div>
              <div class="info-value">${estudiante.tipo_documento || 'N/A'}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Número de Cédula</div>
              <div class="info-value">${estudiante.cedula || 'N/A'}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Fecha de Nacimiento</div>
              <div class="info-value">${formatFecha(estudiante.fecha_nacimiento)}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Sexo</div>
              <div class="info-value">${estudiante.sexo || 'N/A'}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Nacionalidad</div>
              <div class="info-value">${estudiante.nacionalidad || 'N/A'}</div>
            </div>
          </div>

          <div class="section-title"> INFORMACIÓN DE CONTACTO</div>
          <div class="info-grid">
            <div class="info-item">
              <div class="info-label">Email</div>
              <div class="info-value">${estudiante.correo || 'N/A'}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Teléfono</div>
              <div class="info-value">${estudiante.telefono || 'N/A'}</div>
            </div>
          </div>

          <div class="section-title"> INFORMACIÓN DE UBICACIÓN</div>
          <div class="location-info">
            <div style="margin-bottom: 8px;"><strong>Dirección:</strong> ${estudiante.direccion || 'N/A'}</div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
              <div><strong>Cantón:</strong> ${estudiante.canton || 'N/A'}</div>
              <div><strong>Parroquia:</strong> ${estudiante.parroquia || 'N/A'}</div>
              <div><strong>Barrio:</strong> ${estudiante.barrio || 'N/A'}</div>
            </div>
          </div>

          <div class="section-title"> RESUMEN ACADÉMICO</div>
          <div class="stats">
            <div class="stats-row">
              <div class="stat-item">
                <h3>${cursosConStats.length}</h3>
                <p>Cursos Inscritos</p>
              </div>
              <div class="stat-item">
                <h3>${aprobados}</h3>
                <p>Cursos Aprobados</p>
              </div>
              <div class="stat-item">
                <h3>${reprobados}</h3>
                <p>Cursos Reprobados</p>
              </div>
              <div class="stat-item">
                <h3>${promedioAsistencia}%</h3>
                <p>Promedio Asistencia</p>
              </div>
            </div>
          </div>

          <div class="section-title"> DETALLE DE CURSOS</div>
          <table>
            <thead>
              <tr>
                <th style="width: 5%;">N°</th>
                <th style="width: 30%;">Nombre del Curso</th>
                <th style="width: 15%;">Profesor</th>
                <th style="width: 10%; text-align: center;">Presentes</th>
                <th style="width: 10%; text-align: center;">Ausentes</th>
                <th style="width: 10%; text-align: center;">Total</th>
                <th style="width: 12%; text-align: center;">Asistencia</th>
                <th style="width: 12%; text-align: center;">Estado</th>
              </tr>
            </thead>
            <tbody>
              ${tablasHTML}
            </tbody>
          </table>

          <div class="footer">
            <p>Este documento fue generado automáticamente por GestionCursos APP</p>
            <p>Información confidencial - Solo para uso educativo</p>
            <p style="font-size: 10px; margin-top: 10px;">Sistema de Gestión Académica | ${new Date().getFullYear()}</p>
          </div>
        </body>
        </html>
      `

      const pdfContent = await Print.printToFileAsync({
        html: html,
        base64: false
      })

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(pdfContent.uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Reporte de ${estudiante.nombre}`,
          UTI: 'com.adobe.pdf'
        })
      } else {
        Alert.alert('Información', 'El archivo PDF se ha generado pero no se puede compartir en este dispositivo.')
      }

      Alert.alert('Éxito', `Reporte del estudiante descargado`)
    } catch (error) {
      console.error('Error descargando reporte de estudiante:', error)
      Alert.alert('Error', `No se pudo descargar el reporte: ${error}`)
    } finally {
      setCargandoReportes(false)
    }
  }

  const descargarPDFProfesores = async () => {
    try {
      setCargandoReportes(true)
      const fechaActual = new Date().toLocaleDateString('es-ES')
      
      let tablasHTML = datosReporteDetallado.map((prof: any, index: number) => `
        <tr style="border-bottom: 1px solid #ddd; ${index % 2 === 0 ? 'background-color: #f9f9f9;' : ''}">
          <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${index + 1}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${prof.nombre}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${prof.email || 'N/A'}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${prof.telefono || 'N/A'}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${prof.especialidad || 'N/A'}</td>
        </tr>
      `).join('')

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Reporte de Profesores</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .header h1 { color: #155BB4; margin: 0; }
            .header p { color: #666; margin: 5px 0; }
            .stats { background-color: #f0f5ff; padding: 15px; margin-bottom: 20px; border-radius: 5px; }
            .stats-item { text-align: center; margin: 10px 0; }
            .stats-item h3 { color: #155BB4; margin: 0; }
            .stats-item p { margin: 0; color: #666; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background-color: #155BB4; color: white; padding: 12px; text-align: left; font-weight: bold; }
            .footer { margin-top: 30px; text-align: center; color: #999; font-size: 11px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>REPORTE DE PROFESORES</h1>
            <p>Generado el: ${fechaActual}</p>
            <p>Total de profesores: ${datosReporteDetallado.length}</p>
          </div>

          <div class="stats">
            <div class="stats-item">
              <h3>${datosReporteDetallado.length}</h3>
              <p>Profesores Registrados</p>
            </div>
          </div>

          <h2>DETALLE DE PROFESORES</h2>
          <table>
            <thead>
              <tr>
                <th style="width: 8%;">N°</th>
                <th style="width: 30%;">Nombre</th>
                <th style="width: 28%;">Email</th>
                <th style="width: 17%;">Teléfono</th>
                <th style="width: 17%;">Especialidad</th>
              </tr>
            </thead>
            <tbody>
              ${tablasHTML}
            </tbody>
          </table>

          <div class="footer">
            <p>Este documento fue generado automáticamente por GestionCursos APP</p>
            <p>Información confidencial - Solo para uso educativo</p>
          </div>
        </body>
        </html>
      `

      const fileName = `Reporte_Profesores_${new Date().getTime()}.pdf`
      
      const pdfContent = await Print.printToFileAsync({
        html: html,
        base64: false
      })

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(pdfContent.uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Reporte de Profesores',
          UTI: 'com.adobe.pdf'
        })
      } else {
        Alert.alert('Información', 'El archivo PDF se ha generado pero no se puede compartir en este dispositivo.')
      }

      Alert.alert('Éxito', `Reporte de profesores descargado (${datosReporteDetallado.length} profesores)`)
    } catch (error) {
      console.error('Error descargando reporte:', error)
      Alert.alert('Error', `No se pudo descargar el reporte: ${error}`)
    } finally {
      setCargandoReportes(false)
    }
  }

  const descargarPDFCursosPorProfesor = async () => {
    try {
      setCargandoReportes(true)
      const fechaActual = new Date().toLocaleDateString('es-ES')

      let tablasHTML = cursosProfesorReporte.map((curso: any, index: number) => `
        <tr style="border-bottom: 1px solid #ddd; ${index % 2 === 0 ? 'background-color: #f9f9f9;' : ''}">
          <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${index + 1}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${curso.nombre}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${curso.horario}</td>
          <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${curso.estudiantes_inscritos}</td>
          <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${curso.duracion_horas}h</td>
          <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">
            ${curso.asistencia_promedio !== null ? curso.asistencia_promedio.toFixed(2) + '%' : 'N/A'}
          </td>
          <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">
            <span style="background-color: ${curso.estado === 'activo' ? '#4CAF50' : '#FF9800'}; color: white; padding: 4px 8px; border-radius: 4px; font-weight: bold;">
              ${curso.estado?.toUpperCase() || 'N/A'}
            </span>
          </td>
        </tr>
      `).join('')

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Cursos - ${profesorSeleccionadoReporte?.nombre}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .header h1 { color: #155BB4; margin: 0; }
            .header p { color: #666; margin: 5px 0; }
            .info-box { background-color: #e8f4f8; padding: 12px; margin-bottom: 20px; border-left: 4px solid #155BB4; line-height: 1.6; }
            .info-box p { margin: 5px 0; color: #333; }
            .stats { background-color: #f0f5ff; padding: 15px; margin-bottom: 20px; border-radius: 5px; }
            .stats-item { text-align: center; margin: 10px 0; }
            .stats-item h3 { color: #155BB4; margin: 0; }
            .stats-item p { margin: 0; color: #666; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background-color: #155BB4; color: white; padding: 12px; text-align: left; font-weight: bold; font-size: 11px; }
            td { padding: 10px; border: 1px solid #ddd; font-size: 12px; }
            .footer { margin-top: 30px; text-align: center; color: #999; font-size: 11px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>CURSOS DEL PROFESOR</h1>
            <h2 style="color: #555; margin-top: 10px;">${profesorSeleccionadoReporte?.nombre || 'N/A'}</h2>
            <p style="margin-top: 20px;">Generado el: ${fechaActual}</p>
          </div>

          <div class="info-box">
            <p><strong>Email:</strong> ${profesorSeleccionadoReporte?.email || 'N/A'}</p>
            <p><strong>Especialidad:</strong> ${profesorSeleccionadoReporte?.especialidad || 'N/A'}</p>
            <p><strong>Total de cursos:</strong> ${cursosProfesorReporte.length}</p>
          </div>

          <div class="stats">
            <div class="stats-item">
              <h3>${cursosProfesorReporte.length}</h3>
              <p>Cursos Asignados</p>
            </div>
          </div>

          <h2>DETALLE DE CURSOS</h2>
          <table>
            <thead>
              <tr>
                <th style="width: 5%;">N°</th>
                <th style="width: 25%;">Nombre del Curso</th>
                <th style="width: 18%;">Horario</th>
                <th style="width: 10%; text-align: center;">Estudiantes</th>
                <th style="width: 8%; text-align: center;">Duración</th>
                <th style="width: 12%; text-align: center;">Asistencia Prom.</th>
                <th style="width: 12%; text-align: center;">Estado</th>
              </tr>
            </thead>
            <tbody>
              ${tablasHTML}
            </tbody>
          </table>

          <div class="footer">
            <p>Este documento fue generado automáticamente por GestionCursos APP</p>
            <p>Información confidencial - Solo para uso educativo</p>
          </div>
        </body>
        </html>
      `

      const fileName = `Reporte_Cursos_${profesorSeleccionadoReporte?.nombre}_${new Date().getTime()}.pdf`
      
      const pdfContent = await Print.printToFileAsync({
        html: html,
        base64: false
      })

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(pdfContent.uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Cursos - ${profesorSeleccionadoReporte?.nombre}`,
          UTI: 'com.adobe.pdf'
        })
      } else {
        Alert.alert('Información', 'El archivo PDF se ha generado pero no se puede compartir en este dispositivo.')
      }

      Alert.alert('Éxito', `Reporte de cursos descargado (${cursosProfesorReporte.length} cursos)`)
    } catch (error) {
      console.error('Error descargando reporte:', error)
      Alert.alert('Error', `No se pudo descargar el reporte: ${error}`)
    } finally {
      setCargandoReportes(false)
    }
  }

  const descargarReporteEstudiantesPDF = async () => {
    try {
      setCargandoReportes(true)
      let datosAExportar = [...datosReporteDetallado]
      const fechaActual = new Date().toLocaleDateString('es-ES')

      let tablasHTML = datosAExportar.map((est: any, index: number) => `
        <tr style="border-bottom: 1px solid #ddd; ${index % 2 === 0 ? 'background-color: #f9f9f9;' : ''}">
          <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${index + 1}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${est.nombre}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${est.cedula || 'N/A'}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${est.correo || 'N/A'}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${est.telefono || 'N/A'}</td>
          <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${est.sexo || 'N/A'}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${est.nacionalidad || 'N/A'}</td>
        </tr>
      `).join('')

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Reporte de Estudiantes</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .header h1 { color: #155BB4; margin: 0; }
            .header p { color: #666; margin: 5px 0; }
            .stats { background-color: #f0f5ff; padding: 15px; margin-bottom: 20px; border-radius: 5px; }
            .stats-item { text-align: center; margin: 10px 0; }
            .stats-item h3 { color: #155BB4; margin: 0; }
            .stats-item p { margin: 0; color: #666; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background-color: #155BB4; color: white; padding: 12px; text-align: left; font-weight: bold; }
            .footer { margin-top: 30px; text-align: center; color: #999; font-size: 11px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>REPORTE DE ESTUDIANTES</h1>
            <p>Generado el: ${fechaActual}</p>
            <p>Total de estudiantes: ${datosAExportar.length}</p>
          </div>

          <div class="stats">
            <div class="stats-item">
              <h3>${datosAExportar.length}</h3>
              <p>Estudiantes Registrados</p>
            </div>
          </div>

          <h2>DETALLE DE ESTUDIANTES</h2>
          <table>
            <thead>
              <tr>
                <th style="width: 5%;">N°</th>
                <th style="width: 20%;">Nombre</th>
                <th style="width: 15%;">Cédula</th>
                <th style="width: 18%;">Correo</th>
                <th style="width: 15%;">Teléfono</th>
                <th style="width: 12%; text-align: center;">Sexo</th>
                <th style="width: 15%;">Nacionalidad</th>
              </tr>
            </thead>
            <tbody>
              ${tablasHTML}
            </tbody>
          </table>

          <div class="footer">
            <p>Este documento fue generado automáticamente por GestionCursos APP</p>
            <p>Información confidencial - Solo para uso educativo</p>
          </div>
        </body>
        </html>
      `

      const fileName = `Reporte_Estudiantes_${new Date().getTime()}.pdf`
      
      const pdfContent = await Print.printToFileAsync({
        html: html,
        base64: false
      })

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(pdfContent.uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Reporte de Estudiantes',
          UTI: 'com.adobe.pdf'
        })
      } else {
        Alert.alert('Información', 'El archivo PDF se ha generado pero no se puede compartir en este dispositivo.')
      }

      Alert.alert('Éxito', `Reporte de estudiantes descargado (${datosAExportar.length} estudiantes)`)
    } catch (error) {
      console.error('Error descargando reporte:', error)
      Alert.alert('Error', `No se pudo descargar el reporte: ${error}`)
    } finally {
      setCargandoReportes(false)
    }
  }

  const descargarReporteProfesoresPDF = async () => {
    try {
      setCargandoReportes(true)
      let datosAExportar = [...datosReporteDetallado]
      const fechaActual = new Date().toLocaleDateString('es-ES')

      let tablasHTML = datosAExportar.map((prof: any, index: number) => `
        <tr style="border-bottom: 1px solid #ddd; ${index % 2 === 0 ? 'background-color: #f9f9f9;' : ''}">
          <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${index + 1}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${prof.nombre}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${prof.email || 'N/A'}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${prof.telefono || 'N/A'}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${prof.especialidad || 'General'}</td>
        </tr>
      `).join('')

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Reporte de Profesores</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .header h1 { color: #155BB4; margin: 0; }
            .header p { color: #666; margin: 5px 0; }
            .stats { background-color: #f0f5ff; padding: 15px; margin-bottom: 20px; border-radius: 5px; }
            .stats-item { text-align: center; margin: 10px 0; }
            .stats-item h3 { color: #155BB4; margin: 0; }
            .stats-item p { margin: 0; color: #666; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background-color: #155BB4; color: white; padding: 12px; text-align: left; font-weight: bold; }
            .footer { margin-top: 30px; text-align: center; color: #999; font-size: 11px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>REPORTE DE PROFESORES</h1>
            <p>Generado el: ${fechaActual}</p>
            <p>Total de profesores: ${datosAExportar.length}</p>
          </div>

          <div class="stats">
            <div class="stats-item">
              <h3>${datosAExportar.length}</h3>
              <p>Profesores Registrados</p>
            </div>
          </div>

          <h2>DETALLE DE PROFESORES</h2>
          <table>
            <thead>
              <tr>
                <th style="width: 8%;">N°</th>
                <th style="width: 30%;">Nombre</th>
                <th style="width: 28%;">Email</th>
                <th style="width: 17%;">Teléfono</th>
                <th style="width: 17%;">Especialidad</th>
              </tr>
            </thead>
            <tbody>
              ${tablasHTML}
            </tbody>
          </table>

          <div class="footer">
            <p>Este documento fue generado automáticamente por GestionCursos APP</p>
            <p>Información confidencial - Solo para uso educativo</p>
          </div>
        </body>
        </html>
      `

      const fileName = `Reporte_Profesores_${new Date().getTime()}.pdf`
      
      const pdfContent = await Print.printToFileAsync({
        html: html,
        base64: false
      })

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(pdfContent.uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Reporte de Profesores',
          UTI: 'com.adobe.pdf'
        })
      } else {
        Alert.alert('Información', 'El archivo PDF se ha generado pero no se puede compartir en este dispositivo.')
      }

      Alert.alert('Éxito', `Reporte de profesores descargado (${datosAExportar.length} profesores)`)
    } catch (error) {
      console.error('Error descargando reporte:', error)
      Alert.alert('Error', `No se pudo descargar el reporte: ${error}`)
    } finally {
      setCargandoReportes(false)
    }
  }

  const descargarReporteAsistenciaCursoPDF = async () => {
    try {
      setCargandoReportes(true)
      let datosAExportar = [...datosReporteDetallado]
      const fechaActual = new Date().toLocaleDateString('es-ES')
      const minAsistencia = parseInt(porcentajeAsistenciaMinimo) || 75

      let tablasHTML = datosAExportar.map((item: any, index: number) => {
        const porcentaje = item.porcentaje || 0
        const estadoColor = porcentaje >= minAsistencia ? '#4CAF50' : '#FF9800'
        return `
          <tr style="border-bottom: 1px solid #ddd; ${index % 2 === 0 ? 'background-color: #f9f9f9;' : ''}">
            <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${index + 1}</td>
            <td style="padding: 10px; border: 1px solid #ddd;">${item.nombre}</td>
            <td style="padding: 10px; border: 1px solid #ddd; text-align: center; font-weight: bold;">${porcentaje.toFixed(2)}%</td>
            <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${item.presentes || 0}</td>
            <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${item.ausentes || 0}</td>
            <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${item.total_clases || 0}</td>
            <td style="padding: 10px; border: 1px solid #ddd; text-align: center; background-color: ${estadoColor}; color: white; font-weight: bold;">
              ${porcentaje >= minAsistencia ? 'APROBADO' : 'REPROBADO'}
            </td>
          </tr>
        `
      }).join('')

      const totalAprobados = datosAExportar.filter((item: any) => (item.porcentaje || 0) >= minAsistencia).length
      const totalReprobados = datosAExportar.length - totalAprobados

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Reporte de Asistencia</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .header h1 { color: #155BB4; margin: 0; }
            .header p { color: #666; margin: 5px 0; }
            .info-box { background-color: #e8f4f8; padding: 10px; margin-bottom: 20px; border-left: 4px solid #155BB4; }
            .stats { display: flex; justify-content: space-around; margin: 20px 0; }
            .stat-box { background-color: #f0f5ff; padding: 15px; border-radius: 5px; text-align: center; flex: 1; margin: 0 5px; }
            .stat-box h3 { color: #155BB4; margin: 0; font-size: 24px; }
            .stat-box p { margin: 5px 0; color: #666; font-size: 12px; }
            .stat-aprobado { color: #4CAF50; }
            .stat-reprobado { color: #FF9800; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background-color: #155BB4; color: white; padding: 12px; text-align: left; font-weight: bold; }
            .footer { margin-top: 30px; text-align: center; color: #999; font-size: 11px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>REPORTE DE ASISTENCIA</h1>
            <p>Generado el: ${fechaActual}</p>
            <p>${reporteSeleccionado?.titulo || 'Reporte de Asistencia'}</p>
          </div>

          <div class="info-box">
            <p><strong>Porcentaje mínimo para aprobar:</strong> ${minAsistencia}%</p>
            <p><strong>Total de registros:</strong> ${datosAExportar.length}</p>
          </div>

          <div class="stats">
            <div class="stat-box">
              <h3>${datosAExportar.length}</h3>
              <p>Total de Registros</p>
            </div>
            <div class="stat-box">
              <h3 class="stat-aprobado">${totalAprobados}</h3>
              <p>Aprobados</p>
            </div>
            <div class="stat-box">
              <h3 class="stat-reprobado">${totalReprobados}</h3>
              <p>Reprobados</p>
            </div>
          </div>

          <h2>DETALLE DE ASISTENCIA</h2>
          <table>
            <thead>
              <tr>
                <th style="width: 5%;">N°</th>
                <th style="width: 25%;">Nombre</th>
                <th style="width: 12%; text-align: center;">Porcentaje</th>
                <th style="width: 12%; text-align: center;">Presentes</th>
                <th style="width: 12%; text-align: center;">Ausentes</th>
                <th style="width: 12%; text-align: center;">Total Clases</th>
                <th style="width: 12%; text-align: center;">Estado</th>
              </tr>
            </thead>
            <tbody>
              ${tablasHTML}
            </tbody>
          </table>

          <div class="footer">
            <p>Este documento fue generado automáticamente por GestionCursos APP</p>
            <p>Información confidencial - Solo para uso educativo</p>
          </div>
        </body>
        </html>
      `

      const fileName = `Reporte_Asistencia_${new Date().getTime()}.pdf`
      
      const pdfContent = await Print.printToFileAsync({
        html: html,
        base64: false
      })

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(pdfContent.uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Reporte de Asistencia',
          UTI: 'com.adobe.pdf'
        })
      } else {
        Alert.alert('Información', 'El archivo PDF se ha generado pero no se puede compartir en este dispositivo.')
      }

      Alert.alert('Éxito', `Reporte de asistencia descargado (${datosAExportar.length} registros)`)
    } catch (error) {
      console.error('Error descargando reporte:', error)
      Alert.alert('Error', `No se pudo descargar el reporte: ${error}`)
    } finally {
      setCargandoReportes(false)
    }
  }

  const reportesCache = useRef<{ minAsistencia: number; datos: any; timestamp: number } | null>(null)

  const cargarReportes = useCallback(async (historialPersonalizado?: any[], cursosPersonalizados?: any[], estudiantesPersonalizados?: any[], profesoresPersonalizados?: any[]) => {
    setCargandoReportes(true)
    try {
      const minAsistencia = parseInt(porcentajeAsistenciaMinimo) || 75
      
      const ahora = Date.now()
      if (reportesCache.current && 
          reportesCache.current.minAsistencia === minAsistencia && 
          (ahora - reportesCache.current.timestamp) < 5000) {
        console.log('Usando cache de reportes')
        setReportesData(reportesCache.current.datos.reportesData)
        setReportesPorCurso(reportesCache.current.datos.reportesPorCurso)
        setCargandoReportes(false)
        return
      }
      
      let totalAsistencias = 0
      let asistenciasPresentes = 0
      let cursosConAsistencia = new Map<number, any>()
      let estudiantesPorAsistencia = new Map<number, { presente: number; total: number }>()

      const historialAUsar = historialPersonalizado || historialPlano || [];
      const cursosAUsar = cursosPersonalizados || cursos || [];
      const estudiantesAUsar = estudiantesPersonalizados || estudiantes || [];
      const profesoresAUsar = profesoresPersonalizados || profesores || [];
      
      const historialLength = historialAUsar.length;
      console.log('Procesando historial para reportes, registros totales:', historialLength);
      console.log('Cursos a usar en reportes:', cursosAUsar.length);

      const inicioProcessamiento = performance.now()
      
      historialAUsar.forEach((asistencia: any) => {
        totalAsistencias++
        if (asistencia.presente) {
          asistenciasPresentes++
        }
        
        const cursoId = asistencia.curso_id
        const estudianteId = asistencia.estudiante_id
        
        if (!cursosConAsistencia.has(cursoId)) {
          cursosConAsistencia.set(cursoId, {
            id: cursoId,
            nombre: asistencia.curso_nombre || `Curso ${cursoId}`,
            presente: 0,
            ausente: 0,
            total: 0,
          })
        }
        
        if (!estudiantesPorAsistencia.has(estudianteId)) {
          estudiantesPorAsistencia.set(estudianteId, { presente: 0, total: 0 })
        }
        
        const stats = estudiantesPorAsistencia.get(estudianteId)!
        stats.total++
        if (asistencia.presente) {
          stats.presente++
        }
        
        const cursoStats = cursosConAsistencia.get(cursoId)!
        cursoStats.total++
        if (asistencia.presente) {
          cursoStats.presente++
        } else {
          cursoStats.ausente++
        }
      })

      const tiempoProcessamiento = performance.now() - inicioProcessamiento
      console.log('Asistencias procesadas en', tiempoProcessamiento.toFixed(2), 'ms')
      console.log('Cursos con asistencia:', cursosConAsistencia.size)

      let aprobados = 0
      let reprobados = 0
      
      estudiantesAUsar.forEach((estudiante: any) => {
        let porcentaje = 0
        if (estudiantesPorAsistencia.has(estudiante.id)) {
          const stats = estudiantesPorAsistencia.get(estudiante.id)!
          porcentaje = stats.total > 0 ? (stats.presente / stats.total) * 100 : 0
        }
        
        if (porcentaje >= minAsistencia) {
          aprobados++
        } else {
          reprobados++
        }
      })

      const asistenciaPromedio = totalAsistencias > 0 
        ? (asistenciasPresentes / totalAsistencias) * 100 
        : 0

      const reportesCursos = Array.from(cursosConAsistencia.values()).map(curso => {
        const porcentajeCurso = curso.total > 0 ? (curso.presente / curso.total) * 100 : 0
        return {
          id: curso.id,
          nombre: curso.nombre,
          presente: curso.presente,
          ausente: curso.ausente,
          total: curso.total,
          porcentaje: Math.round(porcentajeCurso * 100) / 100,
        }
      })

      console.log('Reportes calculados:', { aprobados, reprobados, asistenciaPromedio, totalCursos: cursosAUsar.length })
      console.log('Reportes por curso:', reportesCursos.length)

      const nuevosDatos = {
        totalCursos: cursosAUsar.length,
        cursosActivos: cursosAUsar.filter(c => c.estado === 'activo').length,
        cursosTerminados: cursosAUsar.filter(c => c.estado === 'terminado').length,
        totalEstudiantes: estudiantesAUsar.length,
        totalProfesores: profesoresAUsar.length,
        asistenciaPromedio: Math.round(asistenciaPromedio * 100) / 100,
        estudiantesAprobados: aprobados,
        estudiantesReprobados: reprobados,
      }
      
      reportesCache.current = {
        minAsistencia,
        datos: { reportesData: nuevosDatos, reportesPorCurso: reportesCursos },
        timestamp: ahora
      }

      setReportesData(nuevosDatos)
      setReportesPorCurso(reportesCursos)

      console.log('Reportes cargados exitosamente');
      
    } catch (error) {
      console.error('Error cargando reportes:', error)
      Alert.alert('Error', 'No se pudieron cargar los reportes')
    } finally {
      setCargandoReportes(false)
    }
  }, [porcentajeAsistenciaMinimo, cursos, estudiantes, profesores])

  const actualizarPorcentajeAsistencia = (nuevoValor: string) => {
    setPorcentajeAsistenciaMinimo(nuevoValor)
    cargarReportes()
  }

  const estudiantesAsistenciaCache = useRef<{ cursoId: number; minAsistencia: number; datos: any; timestamp: number } | null>(null)

  const cargarEstudiantesAsistenciaCurso = useCallback(async (cursoId: number) => {
    try {
      setCargandoEstudiantesAsistencia(true)
      const minAsistencia = parseInt(porcentajeAsistenciaMinimo) || 75
      
      const ahora = Date.now()
      if (estudiantesAsistenciaCache.current &&
          estudiantesAsistenciaCache.current.cursoId === cursoId &&
          estudiantesAsistenciaCache.current.minAsistencia === minAsistencia &&
          (ahora - estudiantesAsistenciaCache.current.timestamp) < 10000) {
        console.log('Usando cache de estudiantes asistencia')
        setEstudiantesAsistenciaCurso(estudiantesAsistenciaCache.current.datos)
        setCargandoEstudiantesAsistencia(false)
        return
      }
      
      const cursoActual = cursos.find((c: any) => c.id === cursoId)
      
      // Si historialAsistencias está vacío, cargar el historial completo
      let historialAUsar = historialAsistencias
      if (!historialAUsar || historialAUsar.length === 0) {
        console.log('historialAsistencias vacío, cargando historial completo...')
        const cursosAUsar = cursos && cursos.length > 0 ? cursos : await cargarCursos()
        const historialData = await cargarHistorialAsistenciasCompleto(cursosAUsar)
        historialAUsar = historialData || []
      }
      
      // Si el historial es plano (tiene curso_id directamente), usarlo; si no, necesitamos conversión
      let historialPlanoLocal: any[] = []
      if (historialAUsar.length > 0) {
        if (historialAUsar[0]?.estudiante_id !== undefined) {
          // Ya es plano
          historialPlanoLocal = historialAUsar
        } else if (historialAUsar[0]?.estudiantes && Array.isArray(historialAUsar[0].estudiantes)) {
          // Está agrupado, necesitamos aplanarlo
          historialAUsar.forEach((registro: any) => {
            registro.estudiantes.forEach((est: any) => {
              historialPlanoLocal.push({
                fecha: registro.fecha,
                estudiante_id: est.estudiante_id,
                estudiante_nombre: est.nombre,
                estudiante_cedula: est.cedula,
                presente: est.presente,
                nota: est.nota,
                curso_id: registro.curso_id,
                curso_nombre: registro.curso_nombre
              })
            })
          })
        }
      }
      
      const asistenciasCurso = historialPlanoLocal.filter((a: any) => a.curso_id === cursoId)
      
      const estudiantesInscritosIds = cursoActual?.inscripciones?.map((i: any) => i.estudiante_id) || []
      
      const estudiantesPorId = new Map<number, any>()
      
      asistenciasCurso.forEach((asistencia: any) => {
        const estId = asistencia.estudiante_id
        if (!estudiantesPorId.has(estId)) {
          estudiantesPorId.set(estId, {
            estudiante_id: estId,
            nombre: asistencia.estudiante_nombre,
            cedula: asistencia.estudiante_cedula,
            presentes: 0,
            ausentes: 0,
            total: 0,
          })
        }
        
        const estudiante = estudiantesPorId.get(estId)!
        estudiante.total += 1
        
        if (asistencia.presente) {
          estudiante.presentes += 1
        } else {
          estudiante.ausentes += 1
        }
      })
      
      const todosLosEstudiantes: any[] = []
      
      const estudiantesConAsistencia = Array.from(estudiantesPorId.values()).map((est: any) => {
        const porcentaje = (est.presentes / est.total) * 100
        return {
          ...est,
          porcentaje: parseFloat(porcentaje.toFixed(2)),
          estado: porcentaje >= minAsistencia ? 'APROBADO' : 'REPROBADO'
        }
      })
      
      todosLosEstudiantes.push(...estudiantesConAsistencia)
      
      const estudiantesSinAsistencia = estudiantes.filter((est: any) => 
        estudiantesInscritosIds.includes(est.id) && !estudiantesPorId.has(est.id)
      ).map((est: any) => ({
        estudiante_id: est.id,
        nombre: est.nombre || 'Sin nombre',
        cedula: est.cedula || 'N/A',
        presentes: 0,
        ausentes: 0,
        total: 0,
        porcentaje: 0,
        estado: 'REPROBADO'
      }))
      
      todosLosEstudiantes.push(...estudiantesSinAsistencia)
      
      todosLosEstudiantes.sort((a, b) => a.nombre.localeCompare(b.nombre))
      
      estudiantesAsistenciaCache.current = {
        cursoId,
        minAsistencia,
        datos: todosLosEstudiantes,
        timestamp: ahora
      }
      
      setEstudiantesAsistenciaCurso(todosLosEstudiantes)
    } catch (error) {
      console.error('Error cargando estudiantes:', error)
      Alert.alert('Error', 'No se pudo cargar los estudiantes del curso')
    } finally {
      setCargandoEstudiantesAsistencia(false)
    }
  }, [porcentajeAsistenciaMinimo, cursos, estudiantes])

  const cargarCursosPorProfesor = async (profesorId: number) => {
    try {
      setCargandoCursosProfesor(true)
      
      // Si no hay cursos en memoria, cargar desde caché
      let cursosAUsar = cursos
      if (!cursosAUsar || cursosAUsar.length === 0) {
        cursosAUsar = await obtenerCursosLocal()
      }
      
      // Si historialPlano está vacío, cargar el historial completo
      let historialAUsar = historialPlano
      if (!historialAUsar || historialAUsar.length === 0) {
        console.log('historialPlano vacío en cargarCursosPorProfesor, cargando...')
        const cursosParaHistorial = cursosAUsar && cursosAUsar.length > 0 ? cursosAUsar : await cargarCursos()
        const historialData = await cargarHistorialAsistenciasCompleto(cursosParaHistorial)
        historialAUsar = historialData || []
      }
      
      const cursosDelProfesor = cursosAUsar.filter((c: any) => c.profesor_id === profesorId || c.profesor?.id === profesorId)
      
      const cursosConDetalles = cursosDelProfesor.map((curso: any) => {
        const asistenciasDelCurso = historialAUsar.filter((a: any) => a.curso_id === curso.id)
        const estudiantesUnicos = new Set(asistenciasDelCurso.map((a: any) => a.estudiante_id)).size
        const estudiantesInscritos = estudiantesUnicos > 0 ? estudiantesUnicos : (curso.inscripciones?.length || 0)
        
        let asistenciaPromedio: number | null = null
        if (asistenciasDelCurso.length > 0) {
          const totalPresentes = asistenciasDelCurso.filter((a: any) => a.presente).length
          asistenciaPromedio = (totalPresentes / asistenciasDelCurso.length) * 100
        }
        
        let horarioFormato = 'No especificado'
        if (curso.horarios && Array.isArray(curso.horarios) && curso.horarios.length > 0) {
          horarioFormato = curso.horarios.map((h: any) => `${h.dia} ${h.hora_inicio}-${h.hora_fin}`).join(', ')
        } else if (curso.horario) {
          horarioFormato = curso.horario
        }
        
        return {
          id: curso.id,
          nombre: curso.nombre,
          descripcion: curso.descripcion || '',
          estado: curso.estado,
          duracion_horas: curso.duracion_horas || 0,
          horario: horarioFormato,
          estudiantes_inscritos: estudiantesInscritos,
          asistencia_promedio: asistenciaPromedio,
          horarios: curso.horarios || []
        }
      })
      
      cursosConDetalles.sort((a: any, b: any) => a.nombre.localeCompare(b.nombre))
      
      setCursosProfesorReporte(cursosConDetalles)
    } catch (error) {
      console.error('Error cargando cursos del profesor:', error)
      Alert.alert('Error', 'No se pudo cargar los cursos del profesor')
    } finally {
      setCargandoCursosProfesor(false)
    }
  }

  const cargarDetallesReporte = async (tipo: string) => {
    setCargandoReporteDetallado(true)
    
    const historialAUsar = historialAsistencias || []
    const cursosAUsar = cursos || []
    const estudiantesAUsar = estudiantes || []
    const profesoresAUsar = profesores || []
    
    console.log('Cargando reporte tipo:', tipo)
    console.log('Cursos disponibles:', cursosAUsar.length)
    console.log('Estudiantes disponibles:', estudiantesAUsar.length)
    console.log('Historial disponible:', historialAUsar.length)
    
    try {
      let datos: any[] = []
      
      switch(tipo) {
        case 'cursos_totales':
          console.log('Mostrando todos los cursos')
          const cursosTotales = cursosAUsar || []
          datos = cursosTotales.map((c: any) => {
            let horarioFormato = 'No especificado'
            if (c.horarios && Array.isArray(c.horarios) && c.horarios.length > 0) {
              horarioFormato = c.horarios.map((h: any) => `${h.dia} ${h.hora_inicio}-${h.hora_fin}`).join(', ')
            } else if (c.horario) {
              horarioFormato = c.horario
            }
            
            const asistenciasDelCurso = (historialAUsar || []).filter((a: any) => a.curso_id === c.id)
            let asistenciaPromedio: number | null = null
            if (asistenciasDelCurso.length > 0) {
              const totalPresentes = asistenciasDelCurso.filter((a: any) => a.presente).length
              asistenciaPromedio = (totalPresentes / asistenciasDelCurso.length) * 100
            }
            
            const estudiantesUnicos = new Set(asistenciasDelCurso.map((a: any) => a.estudiante_id)).size
            const estudiantesInscritos = estudiantesUnicos > 0 ? estudiantesUnicos : (c.inscripciones?.length || 0)
            
            return {
              id: c.id,
              nombre: c.nombre,
              profesor: c.profesor?.name || 'N/A',
              horario: horarioFormato,
              estado: c.estado,
              duracion_horas: c.duracion_horas || 0,
              estudiantes_inscritos: estudiantesInscritos,
              asistencia_promedio: asistenciaPromedio,
              descripcion: c.descripcion || ''
            }
          })
          break
          
        case 'cursos_activos':
          console.log('Mostrando cursos activos')
          const cursosActivos = (cursosAUsar || []).filter(c => c.estado === 'activo')
          datos = cursosActivos.map((c: any) => {
            let horarioFormato = 'No especificado'
            if (c.horarios && Array.isArray(c.horarios) && c.horarios.length > 0) {
              horarioFormato = c.horarios.map((h: any) => `${h.dia} ${h.hora_inicio}-${h.hora_fin}`).join(', ')
            } else if (c.horario) {
              horarioFormato = c.horario
            }
            
            const asistenciasDelCurso = (historialAUsar || []).filter((a: any) => a.curso_id === c.id)
            let asistenciaPromedio: number | null = null
            if (asistenciasDelCurso.length > 0) {
              const totalPresentes = asistenciasDelCurso.filter((a: any) => a.presente).length
              asistenciaPromedio = (totalPresentes / asistenciasDelCurso.length) * 100
            }
            
            const estudiantesUnicos = new Set(asistenciasDelCurso.map((a: any) => a.estudiante_id)).size
            const estudiantesInscritos = estudiantesUnicos > 0 ? estudiantesUnicos : (c.inscripciones?.length || 0)
            
            return {
              id: c.id,
              nombre: c.nombre,
              profesor: c.profesor?.name || 'N/A',
              horario: horarioFormato,
              estado: c.estado,
              duracion_horas: c.duracion_horas || 0,
              estudiantes_inscritos: estudiantesInscritos,
              asistencia_promedio: asistenciaPromedio,
              descripcion: c.descripcion || ''
            }
          })
          break
          
        case 'cursos_terminados':
          console.log('Mostrando cursos terminados')
          const cursosTerminados = (cursosAUsar || []).filter(c => c.estado === 'terminado')
          datos = cursosTerminados.map((c: any) => {
            let horarioFormato = 'No especificado'
            if (c.horarios && Array.isArray(c.horarios) && c.horarios.length > 0) {
              horarioFormato = c.horarios.map((h: any) => `${h.dia} ${h.hora_inicio}-${h.hora_fin}`).join(', ')
            } else if (c.horario) {
              horarioFormato = c.horario
            }
            
            const asistenciasDelCurso = (historialAUsar || []).filter((a: any) => a.curso_id === c.id)
            let asistenciaPromedio: number | null = null
            if (asistenciasDelCurso.length > 0) {
              const totalPresentes = asistenciasDelCurso.filter((a: any) => a.presente).length
              asistenciaPromedio = (totalPresentes / asistenciasDelCurso.length) * 100
            }
            
            const estudiantesUnicos = new Set(asistenciasDelCurso.map((a: any) => a.estudiante_id)).size
            const estudiantesInscritos = estudiantesUnicos > 0 ? estudiantesUnicos : (c.inscripciones?.length || 0)
            
            return {
              id: c.id,
              nombre: c.nombre,
              profesor: c.profesor?.name || 'N/A',
              horario: horarioFormato,
              estado: c.estado,
              duracion_horas: c.duracion_horas || 0,
              estudiantes_inscritos: estudiantesInscritos,
              asistencia_promedio: asistenciaPromedio,
              descripcion: c.descripcion || ''
            }
          })
          break
          
        case 'total_estudiantes':
          console.log('Mostrando estudiantes')
          datos = (estudiantes || []).map((e: any) => ({
            id: e.id,
            nombre: e.nombre,
            cedula: e.cedula || 'N/A',
            correo: e.correo || 'N/A',
            telefono: e.telefono || 'N/A'
          }))
          break
          
        case 'total_profesores':
          console.log('Mostrando profesores')
          datos = (profesores || []).map((p: any) => ({
            id: p.id,
            nombre: p.name || p.nombre,
            email: p.email || 'N/A',
            telefono: p.telefono || 'N/A',
            especialidad: p.especialidad || 'General'
          }))
          break
          
        case 'aprobados':
          console.log('Mostrando aprobados')
          {
            const minAsistencia = parseInt(porcentajeAsistenciaMinimo) || 75
            const estudiantesPorId = new Map<number, { presente: number; total: number; nombre: string; cedula: string }>()
            
            ;(historialPlano || []).forEach((asistencia: any) => {
              const estId = asistencia.estudiante_id
              if (!estudiantesPorId.has(estId)) {
                estudiantesPorId.set(estId, {
                  nombre: asistencia.estudiante_nombre,
                  cedula: asistencia.estudiante_cedula,
                  presente: 0,
                  total: 0
                })
              }
              const stats = estudiantesPorId.get(estId)!
              stats.total += 1
              if (asistencia.presente) {
                stats.presente += 1
              }
            })
            
            datos = Array.from(estudiantesPorId.entries())
              .map(([id, stats]) => {
                const porcentaje = stats.total > 0 ? (stats.presente / stats.total) * 100 : 0
                return {
                  id,
                  nombre: stats.nombre,
                  cedula: stats.cedula,
                  porcentaje: Math.round(porcentaje * 100) / 100,
                  presentes: stats.presente,
                  ausentes: stats.total - stats.presente,
                  total_clases: stats.total,
                  estado: 'Aprobado'
                }
              })
              .filter((e: any) => e.porcentaje >= minAsistencia)
          }
          break
          
        case 'reprobados':
          console.log('Mostrando reprobados')
          {
            const minAsistencia = parseInt(porcentajeAsistenciaMinimo) || 75
            const estudiantesPorId = new Map<number, { presente: number; total: number; nombre: string; cedula: string }>()
            
            ;(historialPlano || []).forEach((asistencia: any) => {
              const estId = asistencia.estudiante_id
              if (!estudiantesPorId.has(estId)) {
                estudiantesPorId.set(estId, {
                  nombre: asistencia.estudiante_nombre,
                  cedula: asistencia.estudiante_cedula,
                  presente: 0,
                  total: 0
                })
              }
              const stats = estudiantesPorId.get(estId)!
              stats.total += 1
              if (asistencia.presente) {
                stats.presente += 1
              }
            })
            
            datos = Array.from(estudiantesPorId.entries())
              .map(([id, stats]) => {
                const porcentaje = stats.total > 0 ? (stats.presente / stats.total) * 100 : 0
                return {
                  id,
                  nombre: stats.nombre,
                  cedula: stats.cedula,
                  porcentaje: Math.round(porcentaje * 100) / 100,
                  presentes: stats.presente,
                  ausentes: stats.total - stats.presente,
                  total_clases: stats.total,
                  estado: 'Reprobado'
                }
              })
              .filter((e: any) => e.porcentaje < minAsistencia)
          }
          break
          
        case 'asistencia_promedio':
          console.log('Mostrando asistencia por curso')
          datos = (reportesPorCurso || []).map((c: any) => ({
            id: c.id,
            nombre: c.nombre,
            porcentaje: c.porcentaje || 0,
            presentes: c.presente || 0,
            ausentes: c.ausente || 0,
            total_clases: c.total || 0
          }))
          break
          
        default:
          datos = []
      }
      
      console.log('Datos finales cargados:', datos.length)
      console.log('Estructura de datos cargados:', datos.slice(0, 2))
      console.log('Primer curso tiene estudiantes_inscritos?', datos[0]?.estudiantes_inscritos)
      console.log('Primer curso tiene asistencia_promedio?', datos[0]?.asistencia_promedio)
      setDatosReporteDetallado(datos)
    } catch (error) {
      console.error('Error cargando detalles del reporte:', error)
      Alert.alert('Error', 'No se pudieron cargar los detalles')
    } finally {
      setCargandoReporteDetallado(false)
    }
  }

  const cargarProfesores = async () => {
    setProfesoresLoading(true)
    try {
      if (tieneConexion) {
        const response = await api.get('/listar-profesores')
        setProfesores(response.data)
        await guardarProfesoresLocal(response.data)
        return response.data
      } else {
        const profesoresLocal = await obtenerProfesoresLocal()
        setProfesores(profesoresLocal)
        console.log('Cargados profesores desde caché local')
        return profesoresLocal
      }
    } catch (error) {
      console.error('Error cargando profesores:', error)
      if (!tieneConexion) {
        try {
          const profesoresLocal = await obtenerProfesoresLocal()
          setProfesores(profesoresLocal)
          return profesoresLocal
        } catch (cacheError) {
          console.log('No hay profesores en caché')
          return []
        }
      }
      return []
    } finally {
      setProfesoresLoading(false)
    }
  }
  const cargarEstudiantes = async () => {
    setEstudiantesLoading(true)
    try {
      if (tieneConexion) {
        const response = await api.get('/listar-estudiantes')
        setEstudiantes(response.data)
        await guardarEstudiantesLocal(response.data)
        return response.data
      } else {
        console.log('Cargando estudiantes desde caché local')
        const estudiantesLocal = await obtenerTodosEstudiantesLocal()
        setEstudiantes(estudiantesLocal)
        return estudiantesLocal
      }
    } catch (error) {
      console.error('Error cargando estudiantes:', error)
      if (!tieneConexion) {
        try {
          const estudiantesLocal = await obtenerTodosEstudiantesLocal()
          setEstudiantes(estudiantesLocal)
          return estudiantesLocal
        } catch (cacheError) {
          console.log('No hay estudiantes en caché')
          return []
        }
      }
      return []
    } finally {
      setEstudiantesLoading(false)
    }
  }

  const cargarHistorialAsistenciasCompleto = async (cursosParam?: any[]) => {
    try {
      const cursosACargar = cursosParam || cursos
      console.log('Cargando historial completo de asistencias...')
      console.log('Cursos disponibles:', cursosACargar.length)
      
      if (cursosACargar.length === 0) {
        console.log('No hay cursos cargados aún')
        setHistorialAsistencias([])
        return []
      }

      let historialCompleto: any[] = []
      
      try {
        console.log('Usando endpoint optimizado para historial...')
        const response = await api.get('/asistencias/historial-todos-cursos')
        
        if (response.data && response.data.data) {
          const historialPorCurso = response.data.data
          
          historialPorCurso.forEach((cursosData: any) => {
            const historialDelCurso = cursosData.historial || []
            historialDelCurso.forEach((registro: any) => {
              registro.estudiantes.forEach((est: any) => {
                historialCompleto.push({
                  curso_id: cursosData.curso_id,
                  curso_nombre: cursosData.curso_nombre,
                  estudiante_id: est.estudiante_id || est.id,
                  estudiante_nombre: est.nombre,
                  estudiante_cedula: est.cedula,
                  presente: est.presente === true || est.presente === 1,
                  fecha: registro.fecha,
                  nota: est.nota || ''
                })
              })
            })
          })
          
          console.log('Historial cargado con nuevo endpoint:', historialCompleto.length, 'registros')
        }
      } catch (endpointError) {
        console.warn('Endpoint optimizado no disponible, usando método antiguo...')
        
        const promesasHistorial = cursosACargar.map(async (curso: any) => {
          try {
            const response = await api.get(`/cursos/${curso.id}/asistencias/historial`)
            const historialBruto = Array.isArray(response.data) ? response.data : Object.values(response.data)
            const historialTransformado = historialBruto.flatMap((registro: any) => {
              if (registro.estudiantes && Array.isArray(registro.estudiantes)) {
                return registro.estudiantes.map((est: any) => ({
                  curso_id: curso.id,
                  curso_nombre: curso.nombre,
                  estudiante_id: est.estudiante_id || est.id,
                  estudiante_nombre: est.nombre,
                  estudiante_cedula: est.cedula,
                  presente: est.presente === true || est.presente === 1,
                  fecha: registro.fecha,
                  nota: est.nota || ''
                }))
              } else {
                return {
                  curso_id: curso.id,
                  curso_nombre: curso.nombre,
                  estudiante_id: registro.estudiante_id,
                  estudiante_nombre: registro.nombre,
                  estudiante_cedula: registro.cedula,
                  presente: registro.presente === true || registro.presente === 1,
                  fecha: registro.fecha,
                  nota: registro.nota || ''
                }
              }
            })
            
            console.log(`Cargadas asistencias del curso ${curso.nombre}:`, historialTransformado.length)
            return historialTransformado
          } catch (error) {
            console.warn(`Error cargando asistencias del curso ${curso.id}:`, error)
            return []
          }
        })
        
        const resultados = await Promise.all(promesasHistorial)
        historialCompleto = resultados.flat()
      }
      
      console.log('Total de registros de asistencia cargados:', historialCompleto.length)
      console.log('Historial cacheado en memoria')
      
      setHistorialAsistencias(historialCompleto)
      return historialCompleto
    } catch (error) {
      console.error('Error cargando historial completo de asistencias:', error)
      setHistorialAsistencias([])
      return []
    }
  }

  const cargarCursos = useCallback(async () => {
    setCursosLoading(true)
    try {
      if (tieneConexion) {
        const response = await api.get('/cursos/listar-todos')
        setCursos(response.data)
        await guardarCursosLocal(response.data)
        return response.data
      } else {
        const cursosLocal = await obtenerCursosLocal()
        setCursos(cursosLocal)
        console.log('Cargados cursos desde caché local')
        return cursosLocal
      }
    } catch (error: any) {
      console.error('Error cargando cursos:', error)
      if (!tieneConexion) {
        try {
          const cursosLocal = await obtenerCursosLocal()
          setCursos(cursosLocal)
          return cursosLocal
        } catch (cacheError) {
          Alert.alert('Error', 'No se pudo cargar los cursos')
          return []
        }
      }
      return []
    } finally {
      setCursosLoading(false)
    }
  }, [tieneConexion])

  const cursosFiltrados = cursos.filter((curso: any) => {
    const coincideBusqueda = !busquedaCursos || 
      (curso.nombre?.toLowerCase().includes(busquedaCursos.toLowerCase()) || false) ||
      (curso.descripcion?.toLowerCase().includes(busquedaCursos.toLowerCase()) || false) ||
      (curso.profesor?.name?.toLowerCase().includes(busquedaCursos.toLowerCase()) || false)

    let coincideEstado = true
    if (filtroAvanzadoCursos.estado === 'todos' || !filtroAvanzadoCursos.estado) {
      coincideEstado = true
    } else if (filtroAvanzadoCursos.estado === 'activo') {
      coincideEstado = curso.estado === 'activo'
    } else if (filtroAvanzadoCursos.estado === 'terminado') {
      coincideEstado = curso.estado === 'terminado'
    } else if (filtroAvanzadoCursos.estado === 'archivado') {
      coincideEstado = curso.estado === 'archivado'
    }

    const coincideProfesor = !filtroAvanzadoCursos.profesor ||
      curso.profesor?.name?.toLowerCase().includes(filtroAvanzadoCursos.profesor.toLowerCase())

    let coincideDia = true
    if (filtroAvanzadoCursos.dia && filtroAvanzadoCursos.dia.trim()) {
      coincideDia = curso.horarios?.some((h: any) => h.dia === filtroAvanzadoCursos.dia) || false
    }

    let coincideDuracion = true
    if (filtroAvanzadoCursos.duracion_min && filtroAvanzadoCursos.duracion_min.trim()) {
      const minVal = parseInt(filtroAvanzadoCursos.duracion_min)
      if (!isNaN(minVal) && curso.duracion_horas < minVal) {
        coincideDuracion = false
      }
    }
    if (filtroAvanzadoCursos.duracion_max && filtroAvanzadoCursos.duracion_max.trim()) {
      const maxVal = parseInt(filtroAvanzadoCursos.duracion_max)
      if (!isNaN(maxVal) && curso.duracion_horas > maxVal) {
        coincideDuracion = false
      }
    }

    const resultado = coincideBusqueda && coincideEstado && coincideProfesor && coincideDia && coincideDuracion
    
    return resultado
  })

  if (busquedaCursos || filtroAvanzadoCursos.profesor || filtroAvanzadoCursos.dia || filtroAvanzadoCursos.duracion_min || filtroAvanzadoCursos.duracion_max) {
    console.log('Filtros aplicados:', {
      busqueda: busquedaCursos,
      estado: filtroAvanzadoCursos.estado,
      profesor: filtroAvanzadoCursos.profesor,
      dia: filtroAvanzadoCursos.dia,
      duracion_min: filtroAvanzadoCursos.duracion_min,
      duracion_max: filtroAvanzadoCursos.duracion_max,
      cursosTotal: cursos.length,
      cursosFiltrados: cursosFiltrados.length
    })
  }

  // Procesar historial - si viene como registros planos, agruparlos; si viene agrupado, usarlos como está
  const historialProcesado = React.useMemo(() => {
    const historial = historialAsistencias || []
    if (historial.length === 0) return []
    
    // Detectar estructura: si el primer elemento tiene 'estudiantes' array, ya está agrupado
    if (historial[0]?.estudiantes && Array.isArray(historial[0].estudiantes)) {
      // Ya está agrupado por el servidor, retornar como está
      return historial
    }
    
    // Si viene plano (un registro por estudiante), agrupar por fecha
    const agrupado: { [key: string]: any } = {}
    historial.forEach((registro: any) => {
      const fecha = registro.fecha
      if (!agrupado[fecha]) {
        agrupado[fecha] = {
          fecha: fecha,
          presentes: 0,
          ausentes: 0,
          total: 0,
          registros: []
        }
      }
      agrupado[fecha].registros.push(registro)
      agrupado[fecha].presentes += registro.presente ? 1 : 0
      agrupado[fecha].ausentes += !registro.presente ? 1 : 0
      agrupado[fecha].total += 1
    })
    
    return Object.values(agrupado)
  }, [historialAsistencias])

  // Crear array plano de registros para compatibilidad con funciones que esperan estructura flat
  const historialPlano = React.useMemo(() => {
    // Si historialAsistencias ya es plano (viene de cargarHistorialAsistenciasCompleto), devolverlo como está
    const historial = historialAsistencias || []
    if (historial.length === 0) return []
    
    // Si ya es plano (tiene curso_id, estudiante_id, estudiante_nombre en el primer registro)
    if (historial[0]?.estudiante_id !== undefined && historial[0]?.curso_id !== undefined) {
      // Ya es plano, devolverlo como está
      return historial
    }
    
    // Si viene agrupado, aplanarlo
    const registros: any[] = []
    historialProcesado.forEach((registro: any) => {
      if (registro.estudiantes && Array.isArray(registro.estudiantes)) {
        // Si viene agrupado, convertir a plano
        registro.estudiantes.forEach((est: any) => {
          registros.push({
            fecha: registro.fecha,
            estudiante_id: est.estudiante_id,
            estudiante_nombre: est.nombre,
            estudiante_cedula: est.cedula,
            presente: est.presente,
            nota: est.nota,
            curso_id: registro.curso_id,
            curso_nombre: registro.curso_nombre
          })
        })
      } else if (registro.registros && Array.isArray(registro.registros)) {
        // Si viene con registros, ya debería ser plano
        registros.push(...registro.registros)
      }
    })
    return registros
  }, [historialAsistencias, historialProcesado])

  const historialFiltrado = (historialProcesado || []).filter((registro: any) => {
    // Búsqueda: puede ser por nombre de estudiante
    const coincideBusqueda = !filtrosHistorial.busqueda ||
      (registro.estudiantes && registro.estudiantes.some((est: any) =>
        est.nombre?.toLowerCase().includes(filtrosHistorial.busqueda.toLowerCase())
      )) ||
      (registro.registros && registro.registros.some((reg: any) =>
        reg.estudiante_nombre?.toLowerCase().includes(filtrosHistorial.busqueda.toLowerCase())
      ))

    let coincideFechas = true
    if (filtrosHistorial.fechaInicio || filtrosHistorial.fechaFin) {
      const fecha = new Date(registro.fecha)
      if (filtrosHistorial.fechaInicio) {
        const fechaInicio = new Date(filtrosHistorial.fechaInicio)
        if (fecha < fechaInicio) coincideFechas = false
      }
      if (filtrosHistorial.fechaFin) {
        const fechaFin = new Date(filtrosHistorial.fechaFin)
        if (fecha > fechaFin) coincideFechas = false
      }
    }

    const coincideAsistencia = 
      (!filtrosHistorial.presentes && !filtrosHistorial.ausentes) ||
      (filtrosHistorial.presentes && registro.presentes > 0) ||
      (filtrosHistorial.ausentes && registro.ausentes > 0)

    return coincideBusqueda && coincideFechas && coincideAsistencia
  })

  const historialAgrupado = historialFiltrado

  const abrirDetallesCurso = async (curso: any) => {
    setCursoSeleccionadoDetalles(curso)
    setCursoDetallesVisible(true)
    await cargarEstudiantesCursoDetalles(curso.id)
  }

  const cargarEstudiantesCursoDetalles = async (cursoId: number) => {
    setCargandoEstudiantesDetalles(true)
    try {
      if (tieneConexion) {
        const response = await api.get(`/cursos/${cursoId}/estudiantes`)
        const estudiantesData = Array.isArray(response.data) ? response.data : []
        setEstudiantesCursoDetalles(estudiantesData)
        // Guardar en caché
        await guardarEstudiantesDelCursoLocal(cursoId, estudiantesData)
      } else {
        // Cargar desde caché
        const estudiantesLocal = await obtenerEstudiantesLocal(cursoId)
        setEstudiantesCursoDetalles(estudiantesLocal)
        console.log('Estudiantes cargados desde caché local:', estudiantesLocal.length)
      }
    } catch (error) {
      console.error('Error cargando estudiantes:', error)
      if (!tieneConexion) {
        try {
          const estudiantesLocal = await obtenerEstudiantesLocal(cursoId)
          setEstudiantesCursoDetalles(estudiantesLocal)
        } catch (cacheError) {
          console.log('No hay estudiantes en caché para este curso')
          setEstudiantesCursoDetalles([])
        }
      } else {
        setEstudiantesCursoDetalles([])
      }
    } finally {
      setCargandoEstudiantesDetalles(false)
    }
  }

  // Sincronizar cambios pendientes cuando vuelve la conexión
  const sincronizarCambiosPendientes = async () => {
    try {
      console.log('Iniciando sincronización de cambios pendientes...')
      
      // Sincronizar ediciones de estudiantes
      const edicionesPendientes = await obtenerEdicionesPendientesEstudiantes()
      for (const edicion of edicionesPendientes) {
        try {
          const datosEditados = JSON.parse(edicion.datos_editados)
          await api.put(`/estudiante/${edicion.estudiante_id}`, datosEditados)
          await marcarEdicionComoSincronizada(edicion.id)
          console.log(`Edición de estudiante ${edicion.estudiante_id} sincronizada`)
        } catch (error: any) {
          console.error(`Error sincronizando edición de estudiante ${edicion.estudiante_id}:`, error)
        }
      }
      
      // Sincronizar cambios pendientes (inscripciones, ediciones profesor, importar excel)
      const cambiosPendientes = await obtenerCambiosPendientes()
      for (const cambio of cambiosPendientes) {
        try {
          const datos = typeof cambio.datos === 'string' ? JSON.parse(cambio.datos) : cambio.datos
          
          if (cambio.tipo === 'inscribir_estudiante') {
            // Inscripción manual - ahora con campos snake_case
            console.log('Sincronizando inscripción:', datos)
            
            // El estudiante ya debe estar guardado localmente
            // Solo necesitamos inscribirlo si el ID existe en el backend
            if (datos.curso_id && datos.estudiante_id) {
              // Primero verificar si el estudiante existe en el backend
              const estudiantesLocal = await obtenerTodosEstudiantesLocal()
              const estudianteLocal = estudiantesLocal.find((e: any) => e.id === datos.estudiante_id)
              
              if (estudianteLocal) {
                // Crear estudiante en el backend si es necesario
                try {
                  console.log('Datos del estudiante local para crear en backend:', estudianteLocal)
                  const crearRes = await api.post('/estudiantes', {
                    nombre: estudianteLocal.nombre,
                    apellidos: estudianteLocal.apellidos,
                    cedula: estudianteLocal.cedula,
                    correo: estudianteLocal.correo || estudianteLocal.email,
                    password: estudianteLocal.cedula?.slice(-6) || '123456',
                    telefono: estudianteLocal.telefono,
                    fecha_nacimiento: estudianteLocal.fecha_nacimiento,
                    sexo: estudianteLocal.sexo,
                    nacionalidad: estudianteLocal.nacionalidad,
                    tipo_documento: estudianteLocal.tipo_documento,
                    canton: estudianteLocal.canton,
                    parroquia: estudianteLocal.parroquia,
                    barrio: estudianteLocal.barrio,
                    direccion: estudianteLocal.direccion,
                  })
                  
                  console.log('Respuesta de creación:', crearRes.data)
                  const nuevoEstudianteId = crearRes.data?.data?.id
                  if (nuevoEstudianteId) {
                    // Inscribir con el nuevo ID
                    await api.post(`/cursos/${datos.curso_id}/inscribir`, {
                      estudiante_id: nuevoEstudianteId,
                    })
                    console.log(`Inscripción del estudiante sincronizada`)
                  }
                } catch (createError: any) {
                  console.error('Error creando estudiante:', createError.response?.data || createError.message)
                }
              }
            }
          } else if (cambio.tipo === 'editar_profesor') {
            // Editar profesor
            await api.put(`/profesor/${datos.profesor_id}`, {
              name: datos.name,
              email: datos.email,
              telefono: datos.telefono,
              especialidad: datos.especialidad,
              biografia: datos.biografia,
              url_foto: datos.url_foto
            })
            
            console.log(`Profesor ${datos.profesor_id} sincronizado`)
          } else if (cambio.tipo === 'importar_excel') {
            // Importar excel
            const importRes = await api.post(`/cursos/${datos.curso_id}/importar-excel`, {
              estudiantes: datos.estudiantes,
            })
            
            console.log(`Importación de ${importRes.data.inscritos} estudiantes sincronizada`)
          }
          
          // Eliminar cambio pendiente si fue exitoso
          await eliminarCambioPendiente(cambio.id)
        } catch (error: any) {
          console.error(`Error sincronizando cambio ${cambio.tipo}:`, error.response?.data || error.message)
        }
      }
      
      // Recargar datos
      await cargarEstudiantes()
      await cargarCursos()
      await cargarProfesores()
      
      console.log('Sincronización completada')
    } catch (error: any) {
      console.error('Error en sincronización:', error)
    }
  }

  const inscribirEstudianteManualAdmin = async () => {
    if (!datosNuevoEstudianteAdmin.nombre || !datosNuevoEstudianteAdmin.apellidos) {
      Alert.alert('Error', 'El nombre y apellidos son requeridos')
      return
    }

    if (!datosNuevoEstudianteAdmin.correo || !datosNuevoEstudianteAdmin.correo.includes('@')) {
      Alert.alert('Error', 'El correo es requerido y debe ser válido')
      return
    }

    const cedulaLimpia = datosNuevoEstudianteAdmin.cedula.replace(/\D/g, '')
    if (cedulaLimpia.length < 9 || cedulaLimpia.length > 13) {
      Alert.alert('Error', 'El documento debe tener entre 9 y 13 dígitos')
      return
    }

    const telefonoLimpio = datosNuevoEstudianteAdmin.telefono.replace(/\D/g, '')
    if (telefonoLimpio.length !== 10) {
      Alert.alert('Error', 'El teléfono debe ser exactamente 10 dígitos (ej: 0912345678)')
      return
    }

    if (!telefonoLimpio.startsWith('0')) {
      Alert.alert('Error', 'El teléfono debe comenzar con 0')
      return
    }

    setInscribiendoAdmin(true)
    try {
      // Convertir fecha de DD/MM/YYYY a YYYY-MM-DD
      const convertirFecha = (fechaDDMMYYYY: string): string => {
        if (!fechaDDMMYYYY || fechaDDMMYYYY.length !== 10) return ''
        const [dia, mes, anio] = fechaDDMMYYYY.split('/')
        return `${anio}-${mes}-${dia}`
      }

      const datosEstudiante = {
        nombre: datosNuevoEstudianteAdmin.nombre,
        apellidos: datosNuevoEstudianteAdmin.apellidos,
        cedula: cedulaLimpia,
        correo: datosNuevoEstudianteAdmin.correo,
        telefono: telefonoLimpio,
        fecha_nacimiento: convertirFecha(datosNuevoEstudianteAdmin.fecha_nacimiento),
        sexo: datosNuevoEstudianteAdmin.sexo,
        nacionalidad: datosNuevoEstudianteAdmin.nacionalidad,
        tipo_documento: datosNuevoEstudianteAdmin.tipo_documento,
        canton: datosNuevoEstudianteAdmin.canton,
        parroquia: datosNuevoEstudianteAdmin.parroquia,
        barrio: datosNuevoEstudianteAdmin.barrio,
        direccion: datosNuevoEstudianteAdmin.direccion,
      }

      if (tieneConexion) {
        try {
          const crearEstudianteRes = await api.post('/estudiantes', datosEstudiante)
          const estudianteId = crearEstudianteRes.data.data.id

          await api.post(`/cursos/${cursoSeleccionadoDetalles.id}/inscribir`, {
            estudiante_id: estudianteId,
          })

          // Guardar en caché
          await guardarEstudiantesLocal([{...datosEstudiante, id: estudianteId}])
          await inscribirEstudianteLocal(cursoSeleccionadoDetalles.id, estudianteId)
          
          Alert.alert('Éxito', 'Estudiante inscrito correctamente')
        } catch (apiError: any) {
          console.error('Error en API durante inscripción:', apiError.response?.status, apiError.response?.data)
          // Aún así guardar localmente para no perder datos
          const estudianteId = Date.now()
          await guardarEstudianteLocal(datosEstudiante)
          await inscribirEstudianteLocal(cursoSeleccionadoDetalles.id, estudianteId)
          // Guardar como pendiente para sincronizar después
          await guardarCambiosPendientes('inscribir_estudiante', {
            curso_id: cursoSeleccionadoDetalles.id,
            estudiante_id: estudianteId,
            timestamp: Date.now(),
          })
          Alert.alert('Advertencia', 'Estudiante guardado localmente. Se sincronizará cuando se recupere la conexión.')
        }
      } else {
        // Modo sin conexión - guardar localmente como pendiente
        const estudianteId = Date.now()
        await guardarInscripcionPendiente(cursoSeleccionadoDetalles.id, {
          id: estudianteId,
          ...datosEstudiante
        })
        Alert.alert('Éxito', 'Estudiante guardado localmente. Se sincronizará cuando tenga conexión.')
      }

      setDatosNuevoEstudianteAdmin({
        nombre: '',
        apellidos: '',
        correo: '',
        telefono: '',
        fecha_nacimiento: '',
        sexo: '',
        nacionalidad: '',
        tipo_documento: '',
        cedula: '',
        canton: '',
        parroquia: '',
        barrio: '',
        direccion: '',
      })
      setMostrarInscripcionManualAdmin(false)
      
      // Recargar datos sin bloquear si hay error
      try {
        await cargarEstudiantesCursoDetalles(cursoSeleccionadoDetalles.id)
      } catch (loadError) {
        console.warn('Error recargando estudiantes del curso:', loadError)
      }
      
      try {
        await cargarEstadisticas()
      } catch (statsError) {
        console.warn('Error recargando estadísticas:', statsError)
      }
    } catch (error: any) {
      console.log('Error inscribiendo estudiante:', error)
      Alert.alert('Error', error.response?.data?.message || 'No se pudo inscribir al estudiante')
    } finally {
      setInscribiendoAdmin(false)
    }
  }

  const subirArchivoExcelAdmin = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'],
      })

      if (result.assets && result.assets.length > 0) {
        setCargandoExcelAdmin(true)
        
        const file = result.assets[0]
        const fileUri = file.uri
        
        const response = await fetch(fileUri)
        const arrayBuffer = await response.arrayBuffer()
        
        const workbook = XLSX.read(arrayBuffer, { type: 'array' })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        let data = XLSX.utils.sheet_to_json(worksheet)

        // Normalizar nombres de columnas (eliminar espacios)
        data = data.map((row: any) => {
          const normalizedRow: any = {}
          for (const [key, value] of Object.entries(row)) {
            const normalizedKey = (key as string).trim().toLowerCase()
            normalizedRow[normalizedKey] = value
          }
          return normalizedRow
        })

        if (data.length === 0) {
          Alert.alert('Error', 'El archivo Excel está vacío')
          setCargandoExcelAdmin(false)
          return
        }

        const estudiantesData: any[] = []
        const errores: string[] = []

        data.forEach((row: any, index: number) => {
          const nombre = String(row.nombre || '').trim()
          const apellidos = String(row.apellidos || '').trim()
          let cedula = String(row.cedula || '').trim()
          const email = String(row.correo || row.email || '').trim()
          let telefono = String(row.telefono || '').trim()
          let fecha_nacimiento = String(row.fecha_nacimiento || '').trim()
          let sexo = String(row.sexo || '').trim().toLowerCase()
          const nacionalidad = String(row.nacionalidad || '').trim()
          let tipo_documento = String(row.tipo_documento || '').trim().toLowerCase()
          const canton = String(row.canton || '').trim()
          const parroquia = String(row.parroquia || '').trim()
          const barrio = String(row.barrio || '').trim()
          const direccion = String(row.direccion || '').trim()

          cedula = cedula.replace(/\D/g, '')
          telefono = telefono.replace(/\D/g, '')

          if (telefono.length === 9) {
            telefono = '0' + telefono
          }

          if (!cedula || cedula.length !== 10) {
            errores.push(`Fila ${index + 2}: Cédula debe ser exactamente 10 dígitos (${nombre})`)
            return
          }

          if (!telefono || telefono.length !== 10) {
            errores.push(`Fila ${index + 2}: Teléfono debe ser exactamente 10 dígitos (${nombre})`)
            return
          }

          if (!nombre) {
            errores.push(`Fila ${index + 2}: Nombre es requerido`)
            return
          }

          if (!apellidos) {
            errores.push(`Fila ${index + 2}: Apellidos son requeridos (${nombre})`)
            return
          }

          if (!email) {
            errores.push(`Fila ${index + 2}: Email es requerido (${nombre})`)
            return
          }

          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
          if (!emailRegex.test(email)) {
            errores.push(`Fila ${index + 2}: Email inválido (${email})`)
            return
          }

          if (!nacionalidad) {
            errores.push(`Fila ${index + 2}: Nacionalidad es requerida (${nombre})`)
            return
          }

          if (!sexo) {
            errores.push(`Fila ${index + 2}: Sexo es requerido (${nombre})`)
            return
          }

          if (!['masculino', 'femenino', 'otro'].includes(sexo)) {
            errores.push(`Fila ${index + 2}: Sexo debe ser 'masculino', 'femenino' u 'otro' (${nombre})`)
            return
          }

          const sexoFormato = sexo === 'masculino' ? 'Masculino' : sexo === 'femenino' ? 'Femenino' : 'Otro'

          if (!tipo_documento) {
            errores.push(`Fila ${index + 2}: Tipo de documento es requerido (${nombre})`)
            return
          }

          if (!['cedula', 'ruc'].includes(tipo_documento)) {
            errores.push(`Fila ${index + 2}: Tipo de documento debe ser 'cedula' o 'ruc' (${nombre})`)
            return
          }

          const tipoDocumentoFormato = tipo_documento === 'cedula' ? 'cédula' : 'RUC'

          if (!canton) {
            errores.push(`Fila ${index + 2}: Cantón es requerido (${nombre})`)
            return
          }

          if (!parroquia) {
            errores.push(`Fila ${index + 2}: Parroquia es requerida (${nombre})`)
            return
          }

          if (!barrio) {
            errores.push(`Fila ${index + 2}: Barrio es requerido (${nombre})`)
            return
          }

          if (!direccion) {
            errores.push(`Fila ${index + 2}: Dirección es requerida (${nombre})`)
            return
          }

          if (!fecha_nacimiento) {
            errores.push(`Fila ${index + 2}: Fecha de nacimiento es requerida (${nombre})`)
            return
          }

          if (fecha_nacimiento && !isNaN(Number(fecha_nacimiento))) {
            const excelDate = Number(fecha_nacimiento)
            const date = new Date((excelDate - 25569) * 86400 * 1000)
            fecha_nacimiento = date.toISOString().split('T')[0]
          } else if (fecha_nacimiento) {
            const dateObj = new Date(fecha_nacimiento)
            if (!isNaN(dateObj.getTime())) {
              fecha_nacimiento = dateObj.toISOString().split('T')[0]
            } else {
              fecha_nacimiento = ''
            }
          }

          const password = cedula.slice(-6)

          estudiantesData.push({
            nombre,
            apellidos,
            cedula,
            email,
            password,
            telefono,
            fecha_nacimiento,
            sexo: sexoFormato,
            nacionalidad,
            tipo_documento: tipoDocumentoFormato,
            canton,
            parroquia,
            barrio,
            direccion,
          })
        })

        if (errores.length > 0) {
          const mensajeError = errores.slice(0, 5).join('\n') + (errores.length > 5 ? `\n... y ${errores.length - 5} errores más` : '')
          Alert.alert('Errores de validación', mensajeError)
          setCargandoExcelAdmin(false)
          return
        }

        if (estudiantesData.length === 0) {
          Alert.alert('Error', 'No se encontraron estudiantes válidos en el archivo')
          setCargandoExcelAdmin(false)
          return
        }

        if (tieneConexion) {
          // Con conexión: enviar al API e importar
          try {
            const importResponse = await api.post(`/cursos/${cursoSeleccionadoDetalles.id}/importar-excel`, {
              estudiantes: estudiantesData,
            })

            if (importResponse.data.inscritos === 0 && importResponse.data.ya_inscritos > 0) {
              Alert.alert('Información', 'Estudiantes ya inscriptos en el curso')
              setCargandoExcelAdmin(false)
              return
            }

            let mensajeExito = `${importResponse.data.inscritos} estudiante(s) inscrito(s) correctamente`
            if (importResponse.data.ya_inscritos > 0) {
              mensajeExito += `\n${importResponse.data.ya_inscritos} ya estaban inscritos`
            }
            
            Alert.alert('Éxito', mensajeExito)
            
            await new Promise(resolve => setTimeout(resolve, 1000))
            try {
              await cargarEstudiantesCursoDetalles(cursoSeleccionadoDetalles.id)
            } catch (loadError) {
              console.warn('Error recargando estudiantes:', loadError)
            }
            try {
              await cargarEstadisticas()
            } catch (statsError) {
              console.warn('Error recargando estadísticas:', statsError)
            }
          } catch (apiError: any) {
            console.error('Error en importación Excel:', apiError.response?.status, apiError.response?.data)
            // Fallback: guardar localmente si falla la API
            Alert.alert('Advertencia', 'Error al importar en el servidor. Guardando localmente para sincronizar después...')
            
            for (const estudiante of estudiantesData) {
              try {
                const estudianteData = {
                  ...estudiante,
                  password: estudiante.cedula.slice(-6),
                  correo: estudiante.email
                }
                const idEstudiante = await guardarEstudianteLocal(estudianteData)
                await inscribirEstudianteLocal(cursoSeleccionadoDetalles.id, idEstudiante)
              } catch (localError) {
                console.error('Error guardando estudiante localmente:', localError)
              }
            }
            
            await guardarCambiosPendientes('importar_excel', {
              curso_id: cursoSeleccionadoDetalles.id,
              estudiantes: estudiantesData,
              timestamp: new Date().toISOString()
            })
          }
        } else {
          // Sin conexión: guardar localmente y marcar como pendiente
          for (const estudiante of estudiantesData) {
            try {
              const estudianteData = {
                ...estudiante,
                password: estudiante.cedula.slice(-6),
                correo: estudiante.email
              }
              
              // Guardar estudiante localmente
              const idEstudiante = await guardarEstudianteLocal(estudianteData)
              
              // Inscribir en el curso
              await inscribirEstudianteLocal(cursoSeleccionadoDetalles.id, idEstudiante)
            } catch (localError) {
              console.error('Error guardando estudiante localmente:', localError)
            }
          }

          // Marcar importación como pendiente
          await guardarCambiosPendientes('importar_excel', {
            curso_id: cursoSeleccionadoDetalles.id,
            estudiantes: estudiantesData,
            timestamp: new Date().toISOString()
          })

          Alert.alert('Guardado', `${estudiantesData.length} estudiante(s) guardado(s) localmente. Se sincronizarán cuando haya conexión.`)
          await new Promise(resolve => setTimeout(resolve, 1000))
          try {
            await cargarEstudiantesCursoDetalles(cursoSeleccionadoDetalles.id)
          } catch (loadError) {
            console.warn('Error recargando estudiantes:', loadError)
          }
          try {
            await cargarEstadisticas()
          } catch (statsError) {
            console.warn('Error recargando estadísticas:', statsError)
          }
        }
      }
    } catch (error: any) {
      console.error('Error subiendo Excel:', error)
      console.error('Response data:', error.response?.data)
      
      if (error.response?.data?.errors) {
        // Mostrar errores de validación del backend
        let errorMsg = ''
        const erroresObj = error.response.data.errors
        if (typeof erroresObj === 'object') {
          errorMsg = Object.entries(erroresObj)
            .map(([campo, mensajes]: any) => `${campo}: ${Array.isArray(mensajes) ? mensajes.join(', ') : mensajes}`)
            .join('\n')
        } else {
          errorMsg = Object.values(erroresObj).flat().join('\n')
        }
        Alert.alert('Error de validación', errorMsg.substring(0, 500))
      } else if (error.response?.data?.message) {
        Alert.alert('Error', error.response.data.message)
      } else if (error.message) {
        Alert.alert('Error', error.message)
      } else {
        Alert.alert('Error', 'No se pudo procesar el archivo Excel')
      }
    } finally {
      setCargandoExcelAdmin(false)
    }
  }

  // ASISTENCIA

  
  const verificarAsistenciaDelDiaAdmin = async (cursoId: number): Promise<boolean> => {
    try {
      const hoy = new Date().toISOString().split('T')[0]
      console.log(`🔍 Verificando asistencia para cursoId: ${cursoId}, fecha: ${hoy}`)
      
      if (tieneConexion) {
        const response = await api.get(`/cursos/${cursoId}/asistencias?fecha=${hoy}`)
        const asistencias = response.data.asistencias || []
        const registrosRealesCount = response.data.registros_reales_count || 0
        
        const registrosReales = asistencias.filter((a: any) => a.tiene_registro).length
        
        console.log(`Asistencias del servidor para ${hoy}: ${registrosReales} registros REALES`)
        asistencias.filter((a: any) => a.tiene_registro).forEach((a: any) => {
          console.log(`  - Estudiante ${a.estudiante_id}: ${a.presente ? 'Presente' : 'Ausente'}`)
        })
        
        if (registrosReales > 0) {
          console.log(`Ya existe asistencia registrada para ${hoy}`)
          return true
        }
      } else {
        const asistenciasLocal = await obtenerAsistenciasLocal(cursoId, hoy)
        console.log(`Asistencias locales para ${hoy}: ${asistenciasLocal.length} registros`)
        
        if (asistenciasLocal.length > 0) {
          console.log(`Ya existe asistencia registrada localmente para ${hoy}`)
          return true
        }
      }
      
      console.log(`No hay asistencia registrada para ${hoy}. Puedes registrar.`)
      return false
    } catch (error) {
      console.error('Error verificando asistencia del día:', error)
      return false
    }
  }

  const cargarAsistenciasAdmin = async (cursoId: number, yaLimpioAsistencia: boolean = false) => {
    setCargandoAsistencia(true)
    try {
      const fecha = fechaAsistencia.toISOString().split('T')[0]
      
      
      console.log('Abriendo modal de asistencia - limpiando checkboxes')
      setAsistenciasGuardadas({})
      setNotasAsistencia({})
      
      setAsistenciasData(
        estudiantesCursoDetalles.map((est: any) => ({
          estudiante_id: est.id,
          nombre: est.nombre,
          cedula: est.cedula,
          presente: false,
          nota: ''
        }))
      )
    } catch (error) {
      console.error('Error cargando asistencias:', error)
      Alert.alert('Error', 'No se pudieron cargar las asistencias')
    } finally {
      setCargandoAsistencia(false)
    }
  }

  const guardarAsistenciaAdmin = async () => {
    try {
      setCargandoAsistencia(true)
      const fecha = fechaAsistencia.toISOString().split('T')[0]
      console.log('Guardando asistencia para fecha:', fecha)
      console.log('Asistencias a guardar:', asistenciasData.length, 'estudiantes')
      const asistenciasParaGuardar = asistenciasData.map((a: any) => ({
        estudiante_id: a.estudiante_id,
        presente: asistenciasGuardadas[a.estudiante_id] || false,
        nota: notasAsistencia[a.estudiante_id] || null
      }))

      if (tieneConexion) {
        const response = await api.post(`/cursos/${cursoSeleccionadoDetalles.id}/asistencias`, {
          fecha,
          asistencias: asistenciasParaGuardar
        })
        console.log('Respuesta del servidor al guardar:', response.data)
        Alert.alert('Éxito', 'Asistencia guardada correctamente')
        console.log('Recargando historial...')
        await cargarHistorialAsistenciasAdmin(cursoSeleccionadoDetalles.id)
      } else {
        await guardarAsistenciasLocal(cursoSeleccionadoDetalles.id, fecha, asistenciasParaGuardar)
        Alert.alert('Guardado Localmente', 'Asistencia guardada localmente (se sincronizará cuando hay internet)')
      }
      
      setModalAsistencia(false)
      
      setAsistenciasGuardadas({})
      setNotasAsistencia({})
      setAsistenciasData([])
    } catch (error) {
      console.error('Error guardando asistencia:', error)
      Alert.alert('Error', 'No se pudo guardar la asistencia')
    } finally {
      setCargandoAsistencia(false)
    }
  }

  const cargarHistorialAsistenciasAdmin = async (cursoId: number) => {
    try {
      const response = await api.get(`/cursos/${cursoId}/asistencias/historial`);
      const historial = Array.isArray(response.data) ? response.data : Object.values(response.data);
      console.log('Historial cargado (admin):', historial);
      console.log('Fechas en historial:', historial.map((h: any) => h.fecha));
      setHistorialAsistencias(historial);
    } catch (error: any) {
      console.warn('Error cargando historial del servidor, intentando caché local:', error.message);
      try {
        const historialLocal = await obtenerHistorialAsistenciasLocal(cursoId);
        console.log('Historial cargado desde caché local (admin):', historialLocal);
        setHistorialAsistencias(historialLocal);
      } catch (cacheError) {
        console.error('Error cargando historial desde caché:', cacheError);
      }
    }
  }

  const descargarHistorialCompletoPDFAdmin = async () => {
    try {
      setCargandoAsistencia(true);
      
      const asistenciasPorEstudiante: { [key: number]: { nombre: string; cedula: string; presentes: number; ausentes: number } } = {};
      
      
      (historialProcesado || []).forEach((registro: any) => {
        if (registro.estudiantes && Array.isArray(registro.estudiantes)) {
          registro.estudiantes.forEach((est: any) => {
            if (!asistenciasPorEstudiante[est.estudiante_id]) {
              asistenciasPorEstudiante[est.estudiante_id] = { 
                nombre: est.nombre, 
                cedula: est.cedula,
                presentes: 0, 
                ausentes: 0 
              }
            }
            if (est.presente) {
              asistenciasPorEstudiante[est.estudiante_id].presentes++
            } else {
              asistenciasPorEstudiante[est.estudiante_id].ausentes++
            }
          })
        } else {
          const estudianteId = registro.estudiante_id
          if (!asistenciasPorEstudiante[estudianteId]) {
            asistenciasPorEstudiante[estudianteId] = { 
              nombre: registro.estudiante_nombre, 
              cedula: registro.estudiante_cedula,
              presentes: 0, 
              ausentes: 0 
            }
          }
          if (registro.presente) {
            asistenciasPorEstudiante[estudianteId].presentes++
          } else {
            asistenciasPorEstudiante[estudianteId].ausentes++
          }
        }
      });
      
      const asistenciasData = Object.values(asistenciasPorEstudiante).map((est) => {
        const total = est.presentes + est.ausentes
        const porcentaje = total > 0 ? Math.round((est.presentes / total) * 100) : 0
        
        return {
          nombre: est.nombre,
          cedula: est.cedula,
          presentes: est.presentes,
          ausentes: est.ausentes,
          porcentaje: porcentaje,
        }
      })
      
      const resultado = await generarPDFReal(
        {
          id: cursoSeleccionadoDetalles?.id,
          nombre: cursoSeleccionadoDetalles?.nombre || 'Curso sin nombre',
        },
        asistenciasData,
        filtrosHistorial.fechaInicio || undefined,
        filtrosHistorial.fechaFin || undefined
      )
      
      if (resultado.success && resultado.filePath && resultado.fileName) {
        const downloadResult = await descargarPDFAsistencia(resultado.filePath, resultado.fileName)
        if (downloadResult.success) {
          Alert.alert('Éxito', `Historial listo para guardar: ${resultado.fileName}`)
        } else {
          Alert.alert('Error', 'No se pudo abrir el diálogo de guardado')
        }
      } else {
        Alert.alert('Error', resultado.error || 'No se pudo generar el PDF')
      }
    } catch (error) {
      console.error('Error descargando historial PDF:', error)
      Alert.alert('Error', 'No se pudo descargar el historial en PDF')
    } finally {
      setCargandoAsistencia(false)
    }
  }

  const descargarExcelAsistenciaAdmin = async () => {
    try {
      setCargandoAsistencia(true)

      const asistenciasPorEstudiante: { [key: string]: { nombre: string; cedula: string; presentes: number; ausentes: number } } = {}

      const historialArray = historialAsistencias || []
      historialArray.forEach((registro: any) => {
        if (registro.estudiantes && Array.isArray(registro.estudiantes)) {
          const estudiantes = registro.estudiantes as any[]
          estudiantes.forEach((est: any) => {
            const key = est.estudiante_id.toString()
            if (!asistenciasPorEstudiante[key]) {
              asistenciasPorEstudiante[key] = {
                nombre: est.nombre,
                cedula: est.cedula,
                presentes: 0,
                ausentes: 0
              }
            }
            if (est.presente) {
              asistenciasPorEstudiante[key].presentes++
            } else {
              asistenciasPorEstudiante[key].ausentes++
            }
          })
        } else {
          const key = registro.estudiante_id.toString()
          if (!asistenciasPorEstudiante[key]) {
            asistenciasPorEstudiante[key] = {
              nombre: registro.estudiante_nombre,
              cedula: registro.estudiante_cedula,
              presentes: 0,
              ausentes: 0
            }
          }
          if (registro.presente) {
            asistenciasPorEstudiante[key].presentes++
          } else {
            asistenciasPorEstudiante[key].ausentes++
          }
        }
      })

      const asistenciasData = Object.values(asistenciasPorEstudiante).map((est) => {
        const total = est.presentes + est.ausentes
        const porcentaje = total > 0 ? Math.round((est.presentes / total) * 100) : 0

        return {
          estudiante: est.nombre,
          cedula: est.cedula,
          presentes: est.presentes,
          ausentes: est.ausentes,
          asistencias_totales: total,
          porcentaje_asistencia: `${porcentaje}%`
        }
      })

      const resultado = await generarExcelAsistencia(
        {
          nombre: cursoSeleccionadoDetalles?.nombre || 'Curso sin nombre',
          profesor: cursoSeleccionadoDetalles?.profesor?.name || 'N/A',
          fecha_inicio: cursoSeleccionadoDetalles?.fecha_inicio,
          fecha_fin: cursoSeleccionadoDetalles?.fecha_fin,
          duracion_horas: cursoSeleccionadoDetalles?.duracion_horas
        },
        asistenciasData
      )

      if (resultado.success && resultado.fileName) {
        const compartirResult = await compartirExcelAsistencia(resultado.fileName)
        if (compartirResult) {
          Alert.alert('Éxito', 'Reporte de asistencia generado y listo para descargar')
        } else {
          Alert.alert('Éxito', `Reporte generado: ${resultado.fileName}`)
        }
      } else {
        Alert.alert('Error', resultado.error || 'No se pudo generar el Excel')
      }
    } catch (error: any) {
      console.error('Error descargando Excel de asistencia:', error);
      Alert.alert('Error', 'No se pudo descargar el reporte en Excel');
    } finally {
      setCargandoAsistencia(false);
    }
  }

  const descargarAsistenciaPDFAdmin = async (registro: any) => {
    try {
      setCargandoAsistencia(true);
      
      const asistenciasPorEstudiante: { [key: number]: { presentes: number; ausentes: number; nombre: string; cedula: string } } = {};
      
      
      (historialAsistencias || []).forEach((hist: any) => {
        if (hist.estudiantes && Array.isArray(hist.estudiantes)) {
          hist.estudiantes.forEach((est: any) => {
            if (!asistenciasPorEstudiante[est.estudiante_id]) {
              asistenciasPorEstudiante[est.estudiante_id] = { presentes: 0, ausentes: 0, nombre: est.nombre || '', cedula: est.cedula || '' }
            }
            if (est.presente) {
              asistenciasPorEstudiante[est.estudiante_id].presentes++
            } else {
              asistenciasPorEstudiante[est.estudiante_id].ausentes++
            }
          })
        } else {
          const estudianteId = hist.estudiante_id
          if (!asistenciasPorEstudiante[estudianteId]) {
            asistenciasPorEstudiante[estudianteId] = { presentes: 0, ausentes: 0, nombre: hist.estudiante_nombre || '', cedula: hist.estudiante_cedula || '' }
          }
          if (hist.presente) {
            asistenciasPorEstudiante[estudianteId].presentes++
          } else {
            asistenciasPorEstudiante[estudianteId].ausentes++
          }
        }
      });
      
      // Si el registro tiene estudiantes, usarlos; si no, construirlos desde el historial
      let asistenciasData: any[] = []
      
      if (registro.estudiantes && Array.isArray(registro.estudiantes) && registro.estudiantes.length > 0) {
        // El registro tiene la información de estudiantes
        asistenciasData = registro.estudiantes.map((est: any) => {
          const totales = asistenciasPorEstudiante[est.estudiante_id] || { presentes: 0, ausentes: 0, nombre: est.nombre, cedula: est.cedula }
          const total = totales.presentes + totales.ausentes;
          const porcentaje = total > 0 ? Math.round((totales.presentes / total) * 100) : 0;
          
          return {
            estudiante_id: est.estudiante_id,
            nombre: est.nombre || totales.nombre,
            cedula: est.cedula || totales.cedula,
            presentes: totales.presentes,
            ausentes: totales.ausentes,
            porcentaje: porcentaje,
          };
        })
      } else if (estudiantesCursoDetalles && estudiantesCursoDetalles.length > 0) {
        // Construir desde los estudiantes del curso
        asistenciasData = estudiantesCursoDetalles.map((est: any) => {
          const totales = asistenciasPorEstudiante[est.id] || { presentes: 0, ausentes: 0, nombre: est.nombre, cedula: est.cedula }
          const total = totales.presentes + totales.ausentes;
          const porcentaje = total > 0 ? Math.round((totales.presentes / total) * 100) : 0;
          
          return {
            estudiante_id: est.id,
            nombre: est.nombre,
            cedula: est.cedula,
            presentes: totales.presentes,
            ausentes: totales.ausentes,
            porcentaje: porcentaje,
          };
        })
      }
      
      if (asistenciasData.length === 0) {
        Alert.alert('Error', 'No hay datos de estudiantes para generar el PDF')
        return
      }
      
      const resultado = await generarPDFReal(
        {
          id: cursoSeleccionadoDetalles?.id,
          nombre: cursoSeleccionadoDetalles?.nombre || 'Curso sin nombre',
        },
        asistenciasData
      );
      
      if (resultado.success && resultado.filePath && resultado.fileName) {
        const downloadResult = await descargarPDFAsistencia(resultado.filePath, resultado.fileName)
        if (!downloadResult.success) {
          Alert.alert('Error', 'No se pudo guardar el PDF')
        }
      } else {
        Alert.alert('Error', resultado.error || 'No se pudo generar el PDF')
      }
    } catch (error) {
      console.error('Error descargando PDF:', error)
      Alert.alert('Error', 'No se pudo descargar el archivo PDF')
    } finally {
      setCargandoAsistencia(false)
    }
  }

  const generarPDFHistorialAdmin = async (registro: any) => {
    try {
      let csv = `Asistencia del ${registro.fecha_formateada}\n`
      csv += `Presentes: ${registro.presentes}, Ausentes: ${registro.ausentes}, Total: ${registro.total}\n\n`
      csv += 'Nombre,Cédula,Estado,Nota\n'
      
      registro.estudiantes.forEach((est: any) => {
        csv += `${est.nombre},${est.cedula},${est.presente ? 'Presente' : 'Ausente'},${est.nota || ''}\n`
      })

      console.log('Reporte generado:')
      console.log(csv)
      Alert.alert('Éxito', 'Reporte generado. Puedes copiar del console o enviar por email.')
    } catch (error) {
      console.error('Error generando reporte:', error)
      Alert.alert('Error', 'No se pudo generar el reporte')
    }
  }

  const descargarAsistenciaExcelAdmin = async (registro: any) => {
    try {
      setCargandoAsistencia(true)
      
      const asistenciasPorEstudiante: { [key: number]: { presentes: number; ausentes: number; nombre: string; cedula: string } } = {}
      
      const historialArray = historialProcesado || []
      historialArray.forEach((hist: any) => {
        if (hist.estudiantes && Array.isArray(hist.estudiantes)) {
          const estudiantes = hist.estudiantes as any[]
          estudiantes.forEach((est: any) => {
            if (!asistenciasPorEstudiante[est.estudiante_id]) {
              asistenciasPorEstudiante[est.estudiante_id] = { presentes: 0, ausentes: 0, nombre: est.nombre || '', cedula: est.cedula || '' }
            }
            if (est.presente) {
              asistenciasPorEstudiante[est.estudiante_id].presentes++
            } else {
              asistenciasPorEstudiante[est.estudiante_id].ausentes++
            }
          })
        } else {
          const estudianteId = hist.estudiante_id
          if (!asistenciasPorEstudiante[estudianteId]) {
            asistenciasPorEstudiante[estudianteId] = { presentes: 0, ausentes: 0, nombre: hist.estudiante_nombre || '', cedula: hist.estudiante_cedula || '' }
          }
          if (hist.presente) {
            asistenciasPorEstudiante[estudianteId].presentes++
          } else {
            asistenciasPorEstudiante[estudianteId].ausentes++
          }
        }
      })
      
      // Si el registro tiene estudiantes, usarlos; si no, construirlos desde el historial
      let asistenciasData: any[] = []
      
      if (registro.estudiantes && Array.isArray(registro.estudiantes) && registro.estudiantes.length > 0) {
        // El registro tiene la información de estudiantes
        asistenciasData = registro.estudiantes.map((est: any) => {
          const totales = asistenciasPorEstudiante[est.estudiante_id] || { presentes: 0, ausentes: 0, nombre: est.nombre, cedula: est.cedula }
          const total = totales.presentes + totales.ausentes
          const porcentaje = total > 0 ? `${Math.round((totales.presentes / total) * 100)}%` : '0%'
          
          return {
            estudiante: est.nombre || totales.nombre,
            cedula: est.cedula || totales.cedula,
            presentes: totales.presentes,
            ausentes: totales.ausentes,
            asistencias_totales: total,
            porcentaje_asistencia: porcentaje
          }
        })
      } else if (estudiantesCursoDetalles && estudiantesCursoDetalles.length > 0) {
        // Construir desde los estudiantes del curso
        asistenciasData = estudiantesCursoDetalles.map((est: any) => {
          const totales = asistenciasPorEstudiante[est.id] || { presentes: 0, ausentes: 0, nombre: est.nombre, cedula: est.cedula }
          const total = totales.presentes + totales.ausentes
          const porcentaje = total > 0 ? `${Math.round((totales.presentes / total) * 100)}%` : '0%'
          
          return {
            estudiante: est.nombre,
            cedula: est.cedula,
            presentes: totales.presentes,
            ausentes: totales.ausentes,
            asistencias_totales: total,
            porcentaje_asistencia: porcentaje
          }
        })
      }
      
      if (asistenciasData.length === 0) {
        Alert.alert('Error', 'No hay datos de estudiantes para generar el Excel')
        return
      }

      const resultado = await generarExcelAsistencia(
        {
          nombre: cursoSeleccionadoDetalles?.nombre || 'Reporte de Asistencia',
          profesor: cursoSeleccionadoDetalles?.profesor?.name || 'N/A',
          fecha_inicio: cursoSeleccionadoDetalles?.fecha_inicio || '',
          fecha_fin: cursoSeleccionadoDetalles?.fecha_fin || '',
          duracion_horas: cursoSeleccionadoDetalles?.duracion_horas || 0
        },
        asistenciasData
      )

      if (resultado.success && resultado.fileName) {
        Alert.alert('Éxito', 'Excel generado. ¿Deseas compartirlo?', [
          { text: 'Cancelar', onPress: () => {} },
          {
            text: 'Compartir',
            onPress: async () => {
              const compartido = await compartirExcelAsistencia(resultado.fileName!)
              if (!compartido) {
                Alert.alert('Información', 'No se pudo compartir el archivo')
              }
            }
          }
        ])
      } else {
        Alert.alert('Error', resultado.error || 'No se pudo generar el Excel')
      }
    } catch (error) {
      console.error('Error descargando Excel:', error)
      Alert.alert('Error', 'No se pudo descargar el Excel')
    } finally {
      setCargandoAsistencia(false)
    }
  }

  const handleLogout = () => {
    Alert.alert('Cerrar Sesión', '¿Estás seguro de que deseas cerrar sesión?', [
      { text: 'Cancelar', onPress: () => {} },
      {
        text: 'Cerrar Sesión',
        onPress: () => router.replace('/'),
      },
    ])
  }

  const handleCreateProfessor = async () => {
    if (!professorData.name || !professorData.email || !professorData.password) {
      Alert.alert('Error', 'Todos los campos son requeridos')
      return
    }
    
    if (professorData.password.length < 6) {
      Alert.alert('Error', 'La contraseña debe tener al menos 6 caracteres')
      return
    }

    setLoading(true)
    try {
      const response = await api.post('/crear-profesor', professorData)
      Alert.alert('Éxito', 'Profesor creado correctamente')
      setCreateProfessorVisible(false)
      setProfessorData({ name: '', email: '', password: '' })
      cargarProfesores() 
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.email?.[0] ||
                          error.message ||
                          'No se pudo crear el profesor'
      Alert.alert('Error', errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateCourse = async () => {
    if (!courseData.nombre || !courseData.duracion_horas || !selectedProfessor) {
      Alert.alert('Error', 'Por favor completa todos los campos requeridos')
      return
    }

    setLoadingCourse(true)
    try {
      const payload = {
        nombre: courseData.nombre,
        descripcion: courseData.descripcion,
        duracion_horas: parseInt(courseData.duracion_horas),
        profesor_nombre: selectedProfessor.name,
        horarios: courseData.horarios,
      }

      const response = await api.post('/cursos/crear', payload)
      Alert.alert('Éxito', 'Curso creado correctamente')
      setCreateCourseVisible(false)
      setShowProfessorMenu(false)
      setCourseData({
        nombre: '',
        descripcion: '',
        duracion_horas: '',
        horarios: [] as Array<{ dia: string; hora_inicio: string; hora_fin: string }>,
      })
      setSelectedProfessor(null)
      setSearchProfessor('')
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'No se pudo crear el curso'
      Alert.alert('Error', errorMessage)
    } finally {
      setLoadingCourse(false)
    }
  }

  const handleEditarCurso = async () => {
    if (!datosEditarCurso.nombre || !datosEditarCurso.duracion_horas || !datosEditarCurso.profesor_id) {
      Alert.alert('Error', 'Por favor completa todos los campos requeridos')
      return
    }

    setLoadingCourse(true)
    try {
      const payload = {
        nombre: datosEditarCurso.nombre,
        descripcion: datosEditarCurso.descripcion,
        duracion_horas: parseInt(datosEditarCurso.duracion_horas),
        horarios: datosEditarCurso.horarios,
        profesor_id: datosEditarCurso.profesor_id,
      }

      await api.put(`/cursos/actualizar/${cursoSeleccionadoDetalles.id}`, payload)
      Alert.alert('Éxito', 'Curso actualizado correctamente')
      setEditandoCurso(false)
      cargarCursos()
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'No se pudo actualizar el curso'
      Alert.alert('Error', errorMessage)
    } finally {
      setLoadingCourse(false)
    }
  }

  const filteredProfesores = profesores.filter((p: any) =>
    (p.name?.toLowerCase().includes(searchProfessor.toLowerCase()) || false) && p.activo !== false
  )

  const profesoresListaFiltrada = profesores.filter((p: any) =>
    (p.name?.toLowerCase().includes(searchProfesores.toLowerCase()) || false) ||
    (p.especialidad && p.especialidad.toLowerCase().includes(searchProfesores.toLowerCase()))
  )

  const agregarHorario = () => {
    setCourseData({
      ...courseData,
      horarios: [...courseData.horarios, { dia: 'Martes', hora_inicio: '14:00', hora_fin: '16:00' }],
    })
  }

  const eliminarHorario = (index: number) => {
    setCourseData({
      ...courseData,
      horarios: courseData.horarios.filter((_: any, i: number) => i !== index),
    })
  }

  const updateHorario = (index: number, field: string, value: string) => {
    const newHorarios = [...courseData.horarios]
    newHorarios[index] = { ...newHorarios[index], [field]: value }
    setCourseData({ ...courseData, horarios: newHorarios })
  }

  const agregarHorarioEdicion = () => {
    setDatosEditarCurso({
      ...datosEditarCurso,
      horarios: [...datosEditarCurso.horarios, { dia: 'Martes', hora_inicio: '14:00', hora_fin: '16:00' }],
    })
  }

  const eliminarHorarioEdicion = (index: number) => {
    setDatosEditarCurso({
      ...datosEditarCurso,
      horarios: datosEditarCurso.horarios.filter((_: any, i: number) => i !== index),
    })
  }

  const updateHorarioEdicion = (index: number, field: string, value: string) => {
    const newHorarios = [...datosEditarCurso.horarios]
    newHorarios[index] = { ...newHorarios[index], [field]: value }
    setDatosEditarCurso({ ...datosEditarCurso, horarios: newHorarios })
  }

  const verDetallesProfesor = async (profesor: any) => {
    setProfesorSeleccionado(profesor)
    setDatosEditarProfesor({ 
      name: profesor.name, 
      email: profesor.email, 
      telefono: profesor.telefono || '', 
      especialidad: profesor.especialidad || '', 
      biografia: profesor.biografia || '', 
      url_foto: profesor.url_foto || '' 
    })
    try {
      const response = await api.get(`/profesor/${profesor.id}/cursos`)
      setCursosProfesor(response.data)
    } catch (error) {
      console.error('Error cargando cursos del profesor:', error)
      setCursosProfesor([])
    }
    setEditandoProfesor(false)
    setProfesorDetallesVisible(true)
  }

  const editarProfesor = async () => {
    if (!datosEditarProfesor.name || !datosEditarProfesor.email) {
      Alert.alert('Error', 'El nombre y email son requeridos')
      return
    }

    setEditandoProfesor(true)
    try {
      if (tieneConexion) {
        // Con conexión: actualizar en API y guardar localmente
        try {
          const response = await api.put(`/profesor/${profesorSeleccionado.id}`, datosEditarProfesor)
          console.log('Respuesta de actualización:', response)
        } catch (apiError: any) {
          console.error('Error en PUT:', apiError.response?.status, apiError.response?.data)
        }
        
        // Guardar localmente independientemente del resultado de la API
        await actualizarProfesorLocal(profesorSeleccionado.id, datosEditarProfesor)
        
        // Actualizar en memoria la lista de profesores
        const profesoresActualizados = profesores.map((p: any) => 
          p.id === profesorSeleccionado.id 
            ? { ...p, ...datosEditarProfesor }
            : p
        )
        setProfesores(profesoresActualizados)
        
        Alert.alert('Éxito', 'Profesor actualizado correctamente')
      } else {
        // Sin conexión: actualizar solo localmente y marcar como pendiente
        await actualizarProfesorLocal(profesorSeleccionado.id, datosEditarProfesor)
        
        // Actualizar en memoria
        const profesoresActualizados = profesores.map((p: any) => 
          p.id === profesorSeleccionado.id 
            ? { ...p, ...datosEditarProfesor }
            : p
        )
        setProfesores(profesoresActualizados)
        
        await guardarCambiosPendientes('editar_profesor', {
          profesor_id: profesorSeleccionado.id,
          name: datosEditarProfesor.name,
          email: datosEditarProfesor.email,
          telefono: datosEditarProfesor.telefono,
          especialidad: datosEditarProfesor.especialidad,
          biografia: datosEditarProfesor.biografia,
          url_foto: datosEditarProfesor.url_foto,
          timestamp: new Date().toISOString()
        })
        Alert.alert('Guardado', 'Cambios guardados localmente. Se sincronizarán cuando haya conexión.')
      }
      
      setProfesorDetallesVisible(false)
    } catch (error: any) {
      console.error('Error en editarProfesor:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Error al actualizar profesor'
      Alert.alert('Error', errorMessage)
    } finally {
      setEditandoProfesor(false)
    }
  }

  const eliminarProfesor = (profesor: any) => {
    Alert.alert(
      'Confirmar eliminación',
      `¿Está seguro que desea eliminar al profesor ${profesor.name}? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/profesor/${profesor.id}`)
              Alert.alert('Éxito', 'Profesor eliminado correctamente')
              cargarProfesores()
            } catch (error: any) {
              const errorMessage = error.response?.data?.message || 'Error al eliminar profesor'
              Alert.alert('Error', errorMessage)
            }
          },
        },
      ]
    )
  }

  const toggleActivarProfesor = async (profesor: any) => {
    const accion = profesor.activo === false ? 'activar' : 'desactivar'
    Alert.alert(
      `Confirmar ${accion}`,
      `¿Deseas ${accion} al profesor ${profesor.name}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: accion.charAt(0).toUpperCase() + accion.slice(1),
          onPress: async () => {
            try {
              const nuevoEstado = profesor.activo === false ? true : false
              await api.put(`/profesor/${profesor.id}`, { 
                name: profesor.name,
                email: profesor.email,
                activo: nuevoEstado
              })
              Alert.alert('Éxito', `Profesor ${accion}do correctamente`)
              setProfesorSeleccionado({ ...profesor, activo: nuevoEstado })
              cargarProfesores()
            } catch (error: any) {
              const errorMessage = error.response?.data?.message || `Error al ${accion} profesor`
              Alert.alert('Error', errorMessage)
            }
          },
        },
      ]
    )
  }

  // FUNCIONES DE ESTUDIANTES
  
  const extraerFecha = (fechaString: string) => {
    if (!fechaString) return ''
    // Extraer solo YYYY-MM-DD de formatos como "2003-05-06T00:00:00.0000000Z"
    const match = fechaString.match(/^\d{4}-\d{2}-\d{2}/)
    return match ? match[0] : fechaString
  }

  const verDetallesEstudiante = async (estudiante: any) => {
    setEstudianteSeleccionado(estudiante)
    setCargandoCursosEstudiante(true)
    setCursosDelEstudianteActual([])
    
    setDatosEditarEstudiante({
      nombre: estudiante.nombre || '',
      apellidos: estudiante.apellidos || '',
      cedula: estudiante.cedula || '',
      correo: estudiante.correo || '',
      telefono: estudiante.telefono || '',
      fecha_nacimiento: extraerFecha(estudiante.fecha_nacimiento || ''),
      sexo: estudiante.sexo || '',
      nacionalidad: estudiante.nacionalidad || '',
      tipo_documento: estudiante.tipo_documento || '',
      canton: estudiante.canton || '',
      parroquia: estudiante.parroquia || '',
      barrio: estudiante.barrio || '',
      direccion: estudiante.direccion || ''
    })
    setEditandoEstudiante(false)
    setEstudianteDetallesVisible(true)
    
    try {
      let cursosABuscar = cursos
      
      // Si no hay cursos en memoria, cargar desde API o caché
      if (!cursosABuscar || cursosABuscar.length === 0) {
        console.log(`Cursos no disponibles en memoria, cargando...`)
        try {
          if (tieneConexion) {
            const respCursos = await api.get('/cursos/listar-todos')
            cursosABuscar = Array.isArray(respCursos.data) ? respCursos.data : []
            setCursos(cursosABuscar)
            console.log(`Se cargaron ${cursosABuscar.length} cursos desde API`)
          } else {
            cursosABuscar = await obtenerCursosLocal()
            setCursos(cursosABuscar)
            console.log(`Se cargaron ${cursosABuscar.length} cursos desde caché`)
          }
        } catch (error) {
          console.error('Error cargando cursos:', error)
          cursosABuscar = []
        }
      }
      
      // Filtrar cursos por inscripciones
      const cursosDelEstudiante = cursosABuscar.filter((curso: any) => {
        // Primero intentar por inscripciones
        if (curso.inscripciones && Array.isArray(curso.inscripciones)) {
          const tieneInscripcion = curso.inscripciones.some((insc: any) => insc.estudiante_id === estudiante.id)
          if (tieneInscripcion) return true
        }
        
        // Si no encuentra por inscripciones, buscar en el historial de asistencias
        if (historialAsistencias && historialAsistencias.length > 0) {
          const tieneAsistencia = historialAsistencias.some((h: any) => 
            h.curso_id === curso.id && h.estudiante_id === estudiante.id
          )
          if (tieneAsistencia) return true
        }
        
        return false
      })
      
      console.log(`Encontrados ${cursosDelEstudiante.length} cursos para el estudiante ${estudiante.id}`)
      setCursosDelEstudianteActual(cursosDelEstudiante)
    } catch (error) {
      console.error('Error cargando detalles del estudiante:', error)
      setCursosDelEstudianteActual([])
    } finally {
      setCargandoCursosEstudiante(false)
    }
  }

  const obtenerCursosEstudiante = (estudianteId: number) => {
    console.log(`Buscando cursos para estudiante ID: ${estudianteId}`)
    console.log(`Datos disponibles: ${cursos.length} cursos, ${historialAsistencias?.length || 0} registros de asistencia`)
    
    const cursosDirectos = cursos.filter((curso: any) => 
      curso.inscripciones?.some((insc: any) => insc.estudiante_id === estudianteId)
    )
    
    console.log(`Cursos por inscripciones directas: ${cursosDirectos.length}`)
    
    if (cursosDirectos.length > 0) {
      return cursosDirectos
    }
    
    const cursosConAsistencia = new Set<number>()
    historialAsistencias?.forEach((h: any) => {
      if (h.estudiante_id === estudianteId) {
        cursosConAsistencia.add(h.curso_id)
        console.log(`  └─ Encontrado registro en curso: ${h.curso_nombre} (${h.curso_id})`)
      }
    })
    
    const cursosDelEstudiante = cursos.filter((curso: any) => cursosConAsistencia.has(curso.id))
    console.log(`Cursos por historial de asistencias: ${cursosDelEstudiante.length}`)
    
    return cursosDelEstudiante
  }


  const editarEstudiante = async () => {
    if (!datosEditarEstudiante.nombre || !datosEditarEstudiante.cedula) {
      Alert.alert('Error', 'El nombre y cédula son requeridos')
      return
    }

    setEditandoEstudiante(false)
    try {
      if (tieneConexion) {
        await api.put(`/estudiante/${estudianteSeleccionado.id}`, datosEditarEstudiante)
        // Guardar cambios en caché
        await actualizarEstudianteLocal(estudianteSeleccionado.id, datosEditarEstudiante)
        Alert.alert('Éxito', 'Estudiante actualizado correctamente')
      } else {
        // Modo sin conexión - guardar localmente y marcar como pendiente
        await actualizarEstudianteLocal(estudianteSeleccionado.id, datosEditarEstudiante)
        Alert.alert('Éxito', 'Cambios guardados localmente. Se sincronizarán cuando tenga conexión.')
      }
      
      // Actualizar el estudiante seleccionado con los nuevos datos
      const estudianteActualizado = {
        ...estudianteSeleccionado,
        ...datosEditarEstudiante
      }
      setEstudianteSeleccionado(estudianteActualizado)
      
      cargarEstudiantes()
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Error al actualizar estudiante'
      Alert.alert('Error', errorMessage)
      setEditandoEstudiante(true)
    }
  }

  const eliminarEstudiante = (estudiante: any) => {
    Alert.alert(
      'Confirmar eliminación',
      `¿Está seguro que desea eliminar al estudiante ${estudiante.nombre}? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/estudiante/${estudiante.id}`)
              Alert.alert('Éxito', 'Estudiante eliminado correctamente')
              cargarEstudiantes()
              setEstudianteDetallesVisible(false)
              cargarEstadisticas()
            } catch (error: any) {
              const errorMessage = error.response?.data?.message || 'Error al eliminar estudiante'
              Alert.alert('Error', errorMessage)
            }
          },
        },
      ]
    )
  }

  const eliminadoEstudianteDelCurso = (estudiante: any) => {
    Alert.alert(
      'Desmatricular del curso',
      `¿Deseas desmatricular a ${estudiante.nombre} de este curso?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Desmatricular',
          style: 'destructive',
          onPress: async () => {
            try {
              
              Alert.alert('Info', 'Función de desmatricular desde cursos')
            } catch (error: any) {
              const errorMessage = error.response?.data?.message || 'Error al desmatricular'
              Alert.alert('Error', errorMessage)
            }
          },
        },
      ]
    )
  }

  const estudiantesListaFiltrada = estudiantes.filter((e: any) =>
    e.nombre.toLowerCase().includes(searchEstudiantes.toLowerCase()) ||
    e.cedula.includes(searchEstudiantes) ||
    (e.correo && e.correo.toLowerCase().includes(searchEstudiantes.toLowerCase()))
  )

  const eliminarCurso = (curso: any) => {
    Alert.alert(
      'Confirmar eliminación',
      `¿Está seguro que desea eliminar el curso "${curso.nombre}"? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/cursos/${curso.id}`)
              Alert.alert('Éxito', 'Curso eliminado correctamente')
              cargarCursos()
            } catch (error: any) {
              const errorMessage = error.response?.data?.message || 'Error al eliminar curso'
              Alert.alert('Error', errorMessage)
            }
          },
        },
      ]
    )
  }

  const cerrarCursoManualmente = (curso: any) => {
    Alert.alert(
      'Cerrar Curso',
      `¿Deseas cerrar el curso "${curso.nombre}"? Esta acción no puede ser reversible.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar Curso',
          onPress: async () => {
            try {
              await api.put(`/cursos/cambiar-estado/${curso.id}`, { 
                estado: 'terminado' 
              })
              Alert.alert('Éxito', 'Curso cerrado correctamente')
              if (cursoSeleccionadoDetalles?.id === curso.id) {
                setCursoSeleccionadoDetalles({ ...curso, estado: 'terminado' })
              }
              cargarCursos()
            } catch (error: any) {
              const errorMessage = error.response?.data?.message || 'Error al cerrar curso'
              Alert.alert('Error', errorMessage)
            }
          },
          style: 'destructive'
        },
      ]
    )
  }

  const toggleArchivarCurso = (curso: any) => {
    const accion = curso.estado === 'archivado' ? 'restaurar' : 'archivar'
    Alert.alert(
      `Confirmar ${accion}`,
      `¿Deseas ${accion} el curso "${curso.nombre}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: accion.charAt(0).toUpperCase() + accion.slice(1),
          onPress: async () => {
            try {
              const nuevoEstado = curso.estado === 'archivado' ? 'activo' : 'archivado'
              await api.put(`/cursos/cambiar-estado/${curso.id}`, { 
                estado: nuevoEstado 
              })
              Alert.alert('Éxito', `Curso ${accion}do correctamente`)
              if (cursoSeleccionadoDetalles?.id === curso.id) {
                setCursoSeleccionadoDetalles({ ...curso, estado: nuevoEstado })
              }
              cargarCursos()
            } catch (error: any) {
              const errorMessage = error.response?.data?.message || `Error al ${accion} curso`
              Alert.alert('Error', errorMessage)
            }
          },
        },
      ]
    )
  }

  const cambiarProfesorCurso = async (nuevoProfesorId: number) => {
    try {
      setCambiandoProfesor(true)
      const nuevoProfesor = profesores.find(p => p.id === nuevoProfesorId)
      
      const response = await api.put(`/cursos/cambiar-profesor/${cursoSeleccionadoDetalles.id}`, {
        profesor_id: nuevoProfesorId
      })

      Alert.alert('Éxito', `El profesor del curso cambió a: ${nuevoProfesor?.name}`)
      setCursoSeleccionadoDetalles(response.data.data)
      setMostrarCambiarProfesor(false)
      cargarCursos()
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Error al cambiar profesor'
      Alert.alert('Error', errorMessage)
    } finally {
      setCambiandoProfesor(false)
    }
  }

  useEffect(() => {
    if (mostrarDetalleReporte && reporteSeleccionado?.tipo) {
      console.log('Modal abierto, recargando detalles para:', reporteSeleccionado?.tipo)
      console.log('Historial disponible:', historialAsistencias.length, 'registros')
      console.log('Cursos disponibles:', cursos.length, 'cursos')
      cargarDetallesReporte(reporteSeleccionado.tipo)
    }
  }, [mostrarDetalleReporte, reporteSeleccionado?.tipo])

  const formatearFecha = (fechaString: string) => {
    if (!fechaString) return 'No especificado'
    try {
      const fecha = new Date(fechaString)
      const opciones: Intl.DateTimeFormatOptions = { year: 'numeric', month: '2-digit', day: '2-digit' }
      return fecha.toLocaleDateString('es-ES', opciones)
    } catch (error) {
      return fechaString
    }
  }

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top, paddingBottom: 12, backgroundColor: tieneConexion ? '#155BB4' : '#ff6f00' }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>Administrador</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Text style={styles.logoutText} numberOfLines={1}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </View>

      {!tieneConexion && (
        <View style={{ backgroundColor: '#fff3cd', paddingVertical: 8, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#ffc107' }}>
          <Text style={{ color: '#856404', fontSize: 12, fontWeight: '600' }} numberOfLines={1}>🔴 Sin conexión</Text>
        </View>
      )}

      <ScrollView 
        style={styles.content}
        scrollEnabled={true}
        showsVerticalScrollIndicator={true}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {activeTab === 'dashboard' && (
          <View style={styles.section}>
            {/* Header Professional */}
            <View style={styles.dashboardHeader}>
              <View>
                <Text style={styles.dashboardTitle}>Panel de Control</Text>
                <Text style={styles.dashboardSubtitle}>{new Date().toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</Text>
              </View>
              <View style={styles.dashboardIcon}>
              </View>
            </View>

            {/* Welcome Section */}
            <View style={styles.welcomeSection}>
              <Text style={styles.welcomeTitle}>Bienvenido al Sistema de Gestión de Cursos</Text>
              <Text style={styles.welcomeDescription}>Administra tus cursos, profesores y estudiantes</Text>
            </View>


            {/* Cursos de Hoy */}
            <View style={styles.cursosHoySection}>
              <Text style={styles.sectionSubtitle}> Cursos de Hoy</Text>
              {cursosLoading ? (
                <View style={styles.loadingContainer}>
                  <Text style={styles.placeholderText}>Cargando cursos...</Text>
                </View>
              ) : cursos.filter((c: any) => {
                const hoy = new Date().toLocaleDateString('es-ES', { weekday: 'long' }).toLowerCase()
                return c.estado === 'activo' && c.horarios && c.horarios.some((h: any) => h.dia?.toLowerCase() === hoy)
              }).length > 0 ? (
                <FlatList
                  scrollEnabled={false}
                  data={cursos.filter((c: any) => {
                    const hoy = new Date().toLocaleDateString('es-ES', { weekday: 'long' }).toLowerCase()
                    return c.estado === 'activo' && c.horarios && c.horarios.some((h: any) => h.dia?.toLowerCase() === hoy)
                  })}
                  renderItem={({ item }: any) => (
                    <View style={styles.cursoHoyCard}>
                      <View style={styles.cursoHoyContent}>
                        <Text style={styles.cursoHoyNombre}>{item.nombre}</Text>
                        <View style={styles.cursoHoyInfoRow}>
                          <Text style={styles.cursoHoyInfo}>{item.profesor_nombre || 'Sin asignar'}</Text>
                          <Text style={styles.cursoHoyInfo}>{item.estudiantes_count || 0}</Text>
                        </View>
                        <View style={styles.horariosContainer}>
                          {item.horarios?.map((h: any, idx: number) => (
                            h.dia?.toLowerCase() === new Date().toLocaleDateString('es-ES', { weekday: 'long' }).toLowerCase() && (
                              <View key={idx} style={styles.horarioBadge}>
                                <Text style={styles.horarioText}>{h.hora_inicio} - {h.hora_fin}</Text>
                              </View>
                            )
                          ))}
                        </View>
                      </View>
                      <View style={styles.cursoHoyStatus}>
                        <View style={[styles.statusCircle, {backgroundColor: '#4CAF50'}]} />
                        <Text style={styles.statusText}>Hoy</Text>
                      </View>
                    </View>
                  )}
                  keyExtractor={(item) => item.id.toString()}
                />
              ) : (
                <View style={styles.loadingContainer}>
                  <Text style={styles.placeholderText}>No hay cursos programados para hoy</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {activeTab === 'profesores' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Gestionar Profesores</Text>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => {
                setCreateProfessorVisible(true)
              }}
            >
              <Text style={styles.primaryButtonText}>+ Crear Profesor</Text>
            </TouchableOpacity>

            <TextInput
              style={styles.input}
              placeholder="Buscar por nombre o especialidad..."
              value={searchProfesores}
              onChangeText={setSearchProfesores}
              placeholderTextColor="#999"
            />
            
            {profesoresLoading ? (
              <View style={styles.listPlaceholder}>
                <Text style={styles.placeholderText}>Cargando profesores...</Text>
              </View>
            ) : profesores.length === 0 ? (
              <View style={styles.listPlaceholder}>
                <Text style={styles.placeholderText}>No hay profesores registrados</Text>
              </View>
            ) : profesoresListaFiltrada.length === 0 ? (
              <View style={styles.listPlaceholder}>
                <Text style={styles.placeholderText}>No se encontraron profesores</Text>
              </View>
            ) : (
              <View style={styles.profesoresList}>
                {profesoresListaFiltrada.map((profesor: any) => (
                  <TouchableOpacity
                    key={profesor.id} 
                    style={styles.profesorCard}
                    onPress={() => verDetallesProfesor(profesor)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.profesorName}>{profesor.name}</Text>
                      <Text style={styles.profesorEmail}>{profesor.email}</Text>
                      {profesor.activo === false && (
                        <Text style={{ color: '#e74c3c', fontSize: 12, marginTop: 4 }}>● Desactivado</Text>
                      )}
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        {activeTab === 'estudiantes' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Gestionar Estudiantes</Text>

            <TextInput
              style={styles.input}
              placeholder="Buscar por nombre, cédula o correo..."
              value={searchEstudiantes}
              onChangeText={setSearchEstudiantes}
              placeholderTextColor="#999"
            />
            
            {estudiantesLoading ? (
              <View style={styles.listPlaceholder}>
                <Text style={styles.placeholderText}>Cargando estudiantes...</Text>
              </View>
            ) : estudiantes.length === 0 ? (
              <View style={styles.listPlaceholder}>
                <Text style={styles.placeholderText}>No hay estudiantes registrados</Text>
              </View>
            ) : estudiantesListaFiltrada.length === 0 ? (
              <View style={styles.listPlaceholder}>
                <Text style={styles.placeholderText}>No se encontraron estudiantes</Text>
              </View>
            ) : (
              <View style={styles.profesoresList}>
                {estudiantesListaFiltrada.map((estudiante: any) => {
                  
                  const cursosInscritos = cursos.filter((curso: any) => {
                    if (curso.inscripciones && Array.isArray(curso.inscripciones)) {
                      return curso.inscripciones.some((insc: any) => insc.estudiante_id === estudiante.id)
                    }
                    
                    const tieneAsistenciasEnCurso = historialAsistencias?.some((h: any) => 
                      h.curso_id === curso.id && h.estudiante_id === estudiante.id
                    )
                    
                    return tieneAsistenciasEnCurso
                  })
                  
                  return (
                    <TouchableOpacity
                      key={estudiante.id} 
                      style={styles.profesorCard}
                      onPress={() => verDetallesEstudiante(estudiante)}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.profesorName}>{estudiante.nombre}</Text>
                        <Text style={styles.profesorEmail}>{estudiante.cedula}</Text>
                        {estudiante.correo && (
                          <Text style={{ color: '#7f8c8d', fontSize: 12, marginTop: 4 }}>📧 {estudiante.correo}</Text>
                        )}
                        {estudiante.telefono && (
                          <Text style={{ color: '#7f8c8d', fontSize: 12, marginTop: 2 }}>{estudiante.telefono}</Text>
                        )}
                      </View>
                    </TouchableOpacity>
                  )
                })}
              </View>
            )}
          </View>
        )}

        {activeTab === 'cursos' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Gestionar Cursos</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
              <TouchableOpacity
                style={[styles.primaryButton, { flex: 1 }]}
                onPress={() => {
                  setCreateCourseVisible(true)
                  if (profesores.length === 0) {
                    cargarProfesores()
                  }
                }}
              >
                <Text style={styles.primaryButtonText}>+ Crear Curso</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.primaryButton, { flex: 1 }]}
                onPress={() => setMostrarBuscadorAvanzado(true)}
              >
                <Text style={styles.primaryButtonText}> Buscar</Text>
              </TouchableOpacity>
            </View>

            {/* Barra de Búsqueda Simple */}
            <View style={{ marginBottom: 16 }}>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: '#ddd',
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontSize: 14,
                  backgroundColor: '#f9f9f9',
                  color: '#333',
                }}
                placeholder="Buscar por nombre o profesor..."
                placeholderTextColor="#999"
                value={busquedaCursos}
                onChangeText={setBusquedaCursos}
              />
            </View>

            {/* Filtro de Estado */}
            <View style={styles.filtroContainer}>
              <TouchableOpacity
                style={[styles.filtroButton, filtroAvanzadoCursos.estado === 'activo' && styles.filtroButtonActive]}
                onPress={() => setFiltroAvanzadoCursos({ ...filtroAvanzadoCursos, estado: 'activo' })}
              >
                <Text style={[styles.filtroButtonText, filtroAvanzadoCursos.estado === 'activo' && styles.filtroButtonTextActive]}>
                  Activos
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filtroButton, filtroAvanzadoCursos.estado === 'terminado' && styles.filtroButtonActive]}
                onPress={() => setFiltroAvanzadoCursos({ ...filtroAvanzadoCursos, estado: 'terminado' })}
              >
                <Text style={[styles.filtroButtonText, filtroAvanzadoCursos.estado === 'terminado' && styles.filtroButtonTextActive]}>
                  Terminados
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filtroButton, filtroAvanzadoCursos.estado === 'archivado' && styles.filtroButtonActive]}
                onPress={() => setFiltroAvanzadoCursos({ ...filtroAvanzadoCursos, estado: 'archivado' })}
              >
                <Text style={[styles.filtroButtonText, filtroAvanzadoCursos.estado === 'archivado' && styles.filtroButtonTextActive]}>
                  Archivados
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filtroButton, filtroAvanzadoCursos.estado === 'todos' && styles.filtroButtonActive]}
                onPress={() => setFiltroAvanzadoCursos({ ...filtroAvanzadoCursos, estado: 'todos' })}
              >
                <Text style={[styles.filtroButtonText, filtroAvanzadoCursos.estado === 'todos' && styles.filtroButtonTextActive]}>
                  Todos
                </Text>
              </TouchableOpacity>
            </View>

            {(busquedaCursos || filtroAvanzadoCursos.profesor || filtroAvanzadoCursos.dia || filtroAvanzadoCursos.duracion_min || filtroAvanzadoCursos.duracion_max) && (
              <TouchableOpacity
                style={[styles.primaryButton, { marginBottom: 16, backgroundColor: '#e74c3c' }]}
                onPress={() => {
                  setBusquedaCursos('')
                  setFiltroAvanzadoCursos({
                    profesor: '',
                    estado: 'todos',
                    dia: '',
                    duracion_min: '',
                    duracion_max: '',
                  })
                }}
              >
                <Text style={styles.primaryButtonText}>✕ Limpiar Filtros</Text>
              </TouchableOpacity>
            )}

            {/* Lista de Cursos */}
            {cursosLoading ? (
              <View style={styles.listPlaceholder}>
                <Text style={styles.placeholderText}>Cargando cursos...</Text>
              </View>
            ) : cursosFiltrados.length === 0 ? (
              <View style={styles.listPlaceholder}>
                <Text style={styles.placeholderText}>No hay cursos que coincidan con los filtros</Text>
              </View>
            ) : (
              <View style={styles.cursosList}>
                {cursosFiltrados.map((curso: any, index: number) => (
                  <TouchableOpacity
                    key={curso.id}
                    style={[
                      styles.cursoCard,
                      index === cursosFiltrados.length - 1 && { marginBottom: 150 }
                    ]}
                    onPress={() => abrirDetallesCurso(curso)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.cursoHeader}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cursoNombre}>{curso.nombre}</Text>
                        <Text style={styles.cursoProfesor}>
                          Prof. {curso.profesor?.name}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.estadoBadge,
                          curso.estado === 'activo'
                            ? styles.estadoActivo
                            : curso.estado === 'terminado'
                            ? styles.estadoTerminado
                            : styles.estadoArchivado,
                        ]}
                      >
                        <Text style={styles.estadoText}>
                          {curso.estado === 'activo'
                            ? '● Activo'
                            : curso.estado === 'terminado'
                            ? '✓ Terminado'
                            : ' Archivado'}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.cursoDesc}>{curso.descripcion}</Text>

                    <View style={styles.cursoDetalles}>
                      <Text style={styles.detalleText}>
                        Duración: {curso.duracion_horas} horas
                      </Text>
                      <Text style={styles.detalleText}>
                         {curso.horarios?.length || 0} horarios
                      </Text>
                    </View>

                    {/* Horarios */}
                    {curso.horarios && curso.horarios.length > 0 && (
                      <View style={styles.horariosContainer}>
                        {curso.horarios.map((h: any, idx: number) => (
                          <Text key={idx} style={styles.horarioText}>
                            {h.dia}: {h.hora_inicio} - {h.hora_fin}
                          </Text>
                        ))}
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        {activeTab === 'reportes' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Reportes Administrativos</Text>
            
            <View style={{backgroundColor: '#f0f8ff', padding: 12, borderRadius: 8, marginBottom: 16, borderLeftWidth: 4, borderLeftColor: '#155BB4'}}>
              <Text style={{fontSize: 14, fontWeight: '600', color: '#155BB4', marginBottom: 8}}>Porcentaje Mínimo de Asistencia</Text>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                <TextInput
                  style={{flex: 1, borderWidth: 1, borderColor: '#ddd', padding: 10, borderRadius: 6, fontSize: 14}}
                  value={porcentajeAsistenciaMinimo}
                  onChangeText={actualizarPorcentajeAsistencia}
                  keyboardType="numeric"
                  placeholder="75"
                  placeholderTextColor="#999"
                />
                <Text style={{fontSize: 14, fontWeight: '600', color: '#155BB4'}}>%</Text>
              </View>
              <Text style={{fontSize: 12, color: '#7f8c8d', marginTop: 8}}>Los estudiantes con asistencia menor a este porcentaje se marcan como "Reprobados"</Text>
            </View>

            <Text style={{fontSize: 16, fontWeight: '700', color: '#2c3e50', marginTop: 16, marginBottom: 12}}>Resumen General</Text>
            <View style={styles.statsGrid}>
              <TouchableOpacity 
                style={[styles.statCard, {backgroundColor: '#e3f2fd', borderLeftWidth: 4, borderLeftColor: '#1976d2'}]}
                onPress={() => {
                  setReporteSeleccionado({ titulo: 'Cursos Totales', valor: reportesData.totalCursos, tipo: 'cursos_totales' })
                  cargarDetallesReporte('cursos_totales')
                  setMostrarDetalleReporte(true)
                }}
              >
                <View style={{backgroundColor: '#e3f2fd', width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginBottom: 8}}>
                </View>
                <Text style={{fontSize: 26, fontWeight: '700', color: '#1976d2'}}>{reportesData.totalCursos}</Text>
                <Text style={{fontSize: 12, color: '#1976d2', fontWeight: '600', marginTop: 4}}>Cursos Totales</Text>
                <Text style={{fontSize: 10, color: '#1976d2', marginTop: 6}}>Ver detalles</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.statCard, {backgroundColor: '#e8f5e9', borderLeftWidth: 4, borderLeftColor: '#388e3c'}]}
                onPress={() => {
                  setReporteSeleccionado({ titulo: 'Cursos Activos', valor: reportesData.cursosActivos, tipo: 'cursos_activos' })
                  cargarDetallesReporte('cursos_activos')
                  setMostrarDetalleReporte(true)
                }}
              >
                <View style={{backgroundColor: '#e8f5e9', width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginBottom: 8}}>
                </View>
                <Text style={{fontSize: 26, fontWeight: '700', color: '#388e3c'}}>{reportesData.cursosActivos}</Text>
                <Text style={{fontSize: 12, color: '#388e3c', fontWeight: '600', marginTop: 4}}>Cursos Activos</Text>
                <Text style={{fontSize: 10, color: '#388e3c', marginTop: 6}}>Ver detalles</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.statCard, {backgroundColor: '#fff3e0', borderLeftWidth: 4, borderLeftColor: '#f57c00'}]}
                onPress={() => {
                  setReporteSeleccionado({ titulo: 'Cursos Terminados', valor: reportesData.cursosTerminados, tipo: 'cursos_terminados' })
                  cargarDetallesReporte('cursos_terminados')
                  setMostrarDetalleReporte(true)
                }}
              >
                <View style={{backgroundColor: '#fff3e0', width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginBottom: 8}}>
                  <Text style={{fontSize: 28, fontWeight: '700', color: '#f57c00'}}>✕</Text>
                </View>
                <Text style={{fontSize: 26, fontWeight: '700', color: '#f57c00'}}>{reportesData.cursosTerminados}</Text>
                <Text style={{fontSize: 12, color: '#f57c00', fontWeight: '600', marginTop: 4}}>Cursos Terminados</Text>
                <Text style={{fontSize: 10, color: '#f57c00', marginTop: 6}}>Ver detalles</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.statsGrid}>
              <TouchableOpacity 
                style={[styles.statCard, {backgroundColor: '#fce4ec', borderLeftWidth: 4, borderLeftColor: '#c2185b'}]}
                onPress={() => {
                  setReporteSeleccionado({ titulo: 'Total Estudiantes', valor: reportesData.totalEstudiantes, tipo: 'total_estudiantes' })
                  cargarDetallesReporte('total_estudiantes')
                  setMostrarDetalleReporte(true)
                }}
              >
                <View style={{backgroundColor: '#fce4ec', width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginBottom: 8}}>
                </View>
                <Text style={{fontSize: 26, fontWeight: '700', color: '#c2185b'}}>{reportesData.totalEstudiantes}</Text>
                <Text style={{fontSize: 12, color: '#c2185b', fontWeight: '600', marginTop: 4}}>Total Estudiantes</Text>
                <Text style={{fontSize: 10, color: '#c2185b', marginTop: 6}}>Ver detalles</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.statCard, {backgroundColor: '#f3e5f5', borderLeftWidth: 4, borderLeftColor: '#7b1fa2'}]}
                onPress={() => {
                  cargarDetallesReporte('total_profesores')
                  setTimeout(() => {
                    setMostrarListaProfesoresReporte(true)
                  }, 100)
                }}
              >
                <View style={{backgroundColor: '#f3e5f5', width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginBottom: 8}}>
                </View>
                <Text style={{fontSize: 26, fontWeight: '700', color: '#7b1fa2'}}>{reportesData.totalProfesores}</Text>
                <Text style={{fontSize: 12, color: '#7b1fa2', fontWeight: '600', marginTop: 4}}>Total Profesores</Text>
                <Text style={{fontSize: 10, color: '#7b1fa2', marginTop: 6}}>Ver detalles</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.statCard, {backgroundColor: '#ede7f6', borderLeftWidth: 4, borderLeftColor: '#512da8'}]}
                onPress={() => {
                  setCursosDisponiblesAsistencia(cursos)
                  setMostrarListaCursos(true)
                }}
              >
                <View style={{backgroundColor: '#ede7f6', width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginBottom: 8}}>
                </View>
                <Text style={{fontSize: 26, fontWeight: '700', color: '#512da8'}}>Asistencia</Text>
                <Text style={{fontSize: 12, color: '#512da8', fontWeight: '600', marginTop: 4}}>Por Curso</Text>
                <Text style={{fontSize: 10, color: '#512da8', marginTop: 6}}>Ver detalles</Text>
              </TouchableOpacity>
            </View>

            <Text style={{fontSize: 16, fontWeight: '700', color: '#2c3e50', marginTop: 20, marginBottom: 12}}>Estado de Estudiantes</Text>
            <View style={styles.statsGrid}>
              <TouchableOpacity 
                style={[styles.statCard, {backgroundColor: '#c8e6c9', borderLeftWidth: 4, borderLeftColor: '#4caf50'}]}
                onPress={() => {
                  setReporteSeleccionado({ titulo: 'Estudiantes Aprobados', valor: reportesData.estudiantesAprobados, tipo: 'aprobados' })
                  cargarDetallesReporte('aprobados')
                  setMostrarDetalleReporte(true)
                }}
              >
                <View style={{backgroundColor: '#c8e6c9', width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginBottom: 8}}>
                </View>
                <Text style={{fontSize: 26, fontWeight: '700', color: '#2e7d32'}}>{reportesData.estudiantesAprobados}</Text>
                <Text style={{fontSize: 12, color: '#2e7d32', fontWeight: '600', marginTop: 4}}>Aprobados</Text>
                <Text style={{fontSize: 11, color: '#558b2f', marginTop: 6}}>Asistencia ≥ {porcentajeAsistenciaMinimo}%</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.statCard, {backgroundColor: '#ffcccc', borderLeftWidth: 4, borderLeftColor: '#f44336'}]}
                onPress={() => {
                  setReporteSeleccionado({ titulo: 'Estudiantes Reprobados', valor: reportesData.estudiantesReprobados, tipo: 'reprobados' })
                  cargarDetallesReporte('reprobados')
                  setMostrarDetalleReporte(true)
                }}
              >
                <View style={{backgroundColor: '#ffcccc', width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginBottom: 8}}>
                  <Text style={{fontSize: 28, fontWeight: '700', color: '#c62828'}}>✕</Text>
                </View>
                <Text style={{fontSize: 26, fontWeight: '700', color: '#c62828'}}>{reportesData.estudiantesReprobados}</Text>
                <Text style={{fontSize: 12, color: '#c62828', fontWeight: '600', marginTop: 4}}>Reprobados</Text>
                <Text style={{fontSize: 11, color: '#b71c1c', marginTop: 6}}>Asistencia &lt; {porcentajeAsistenciaMinimo}%</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      <Modal visible={mostrarDetalleReporte} transparent={true} animationType="slide" onRequestClose={() => setMostrarDetalleReporte(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ maxHeight: '95%', backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, flex: 1, paddingTop: 16, flexDirection: 'column' }}>
            <View style={{ paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: '#e0e0e0' }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <Text style={[styles.modalTitle, { color: '#155BB4', flex: 1 }]}>
                  {reporteSeleccionado?.titulo || 'Reporte'}
                </Text>
                <TouchableOpacity onPress={() => setMostrarDetalleReporte(false)}>
                  <Text style={{ fontSize: 28, color: '#bbb', fontWeight: '300' }}>×</Text>
                </TouchableOpacity>
              </View>
              <View style={{ flexDirection: 'row', gap: 20, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                <View>
                  <Text style={{ fontSize: 12, color: '#888' }}>Total de registros</Text>
                  <Text style={{ fontSize: 20, fontWeight: '700', color: '#155BB4' }}>{datosReporteDetallado.length}</Text>
                </View>
                <TouchableOpacity 
                  style={{
                    backgroundColor: '#155BB4',
                    paddingVertical: 10,
                    paddingHorizontal: 16,
                    borderRadius: 8,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    opacity: cargandoReportes ? 0.6 : 1
                  }}
                  onPress={() => {
                    if (reporteSeleccionado?.tipo === 'cursos_totales') {
                      descargarReporteCursosPDF('totales')
                    } else if (reporteSeleccionado?.tipo === 'cursos_activos') {
                      descargarReporteCursosPDF('activos')
                    } else if (reporteSeleccionado?.tipo === 'cursos_terminados') {
                      descargarReporteCursosPDF('terminados')
                    } else if (reporteSeleccionado?.tipo === 'total_estudiantes') {
                      descargarReporteEstudiantesPDF()
                    } else if (reporteSeleccionado?.tipo === 'total_profesores') {
                      descargarPDFProfesores()
                    } else if (reporteSeleccionado?.tipo === 'aprobados' || reporteSeleccionado?.tipo === 'reprobados' || reporteSeleccionado?.tipo === 'asistencia_promedio') {
                      descargarReporteAsistenciaCursoPDF()
                    }
                  }}
                  disabled={cargandoReportes || datosReporteDetallado.length === 0}
                >
                  <Text style={{ fontSize: 18 }}></Text>
                  <Text style={{ color: '#fff', fontWeight: '600', fontSize: 12 }}>
                    {cargandoReportes ? 'Descargando...' : 'Descargar'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {cargandoReporteDetallado ? (
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color="#155BB4" />
                <Text style={{ color: '#666', marginTop: 12, fontSize: 14 }}>Cargando...</Text>
              </View>
            ) : datosReporteDetallado.length === 0 ? (
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Text style={{ color: '#999', fontSize: 16 }}>Sin datos disponibles</Text>
              </View>
            ) : reporteSeleccionado?.tipo === 'total_profesores' ? (
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 }}>
                <View style={{ backgroundColor: '#f0f5ff', paddingVertical: 30, paddingHorizontal: 20, borderRadius: 12, alignItems: 'center' }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#155BB4', marginBottom: 8 }}>Total de Profesores</Text>
                  <Text style={{ fontSize: 48, fontWeight: '800', color: '#155BB4', marginBottom: 20 }}>{datosReporteDetallado.length}</Text>
                  <TouchableOpacity
                    style={{
                      backgroundColor: '#155BB4',
                      paddingVertical: 12,
                      paddingHorizontal: 24,
                      borderRadius: 8,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                      marginBottom: 12
                    }}
                    onPress={() => {
                      setMostrarListaProfesoresReporte(true)
                    }}
                  >
                    <Text style={{ fontSize: 18 }}>👥</Text>
                    <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>Ver Lista de Profesores</Text>
                  </TouchableOpacity>
                  <Text style={{ fontSize: 12, color: '#666', marginTop: 16, textAlign: 'center', fontStyle: 'italic' }}>
                    Haz clic en un profesor para ver sus cursos asignados
                  </Text>
                </View>
              </View>
            ) : (
              <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={true} contentContainerStyle={{ paddingBottom: 20 }}>
                {(reporteSeleccionado?.tipo === 'cursos_totales' || reporteSeleccionado?.tipo === 'cursos_activos' || reporteSeleccionado?.tipo === 'cursos_terminados' || reporteSeleccionado?.tipo === 'total_estudiantes' || reporteSeleccionado?.tipo === 'total_profesores' || reporteSeleccionado?.tipo === 'asistencia_promedio' || reporteSeleccionado?.tipo === 'aprobados' || reporteSeleccionado?.tipo === 'reprobados') && (
                  <View style={{ backgroundColor: '#f9f9f9', padding: 12, marginHorizontal: 12, borderRadius: 8, marginBottom: 12, borderWidth: 1, borderColor: '#e0e0e0' }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#155BB4', marginBottom: 10 }}>FILTROS</Text>
                    <View style={{ gap: 8 }}>
                      <TextInput
                        style={{
                          borderWidth: 1,
                          borderColor: '#ddd',
                          borderRadius: 6,
                          paddingHorizontal: 10,
                          paddingVertical: 8,
                          fontSize: 12,
                          backgroundColor: '#fff'
                        }}
                        placeholder={
                          (reporteSeleccionado?.tipo === 'asistencia_promedio' || reporteSeleccionado?.tipo === 'aprobados' || reporteSeleccionado?.tipo === 'reprobados') 
                            ? 'Buscar curso por nombre...' 
                            : reporteSeleccionado?.tipo === 'cursos_totales'
                            ? 'Buscar curso por nombre...'
                            : 'Buscar nombre de curso...'
                        }
                        placeholderTextColor="#aaa"
                        value={filtrosReporte.busqueda}
                        onChangeText={(text) => setFiltrosReporte({ ...filtrosReporte, busqueda: text })}
                      />
                      
                      {reporteSeleccionado?.tipo === 'total_estudiantes' && (
                        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                          <TouchableOpacity
                            style={{
                              paddingVertical: 6,
                              paddingHorizontal: 12,
                              borderRadius: 6,
                              backgroundColor: filtrosReporte.sexo === '' ? '#155BB4' : '#e8e8e8',
                              flex: 1,
                              minWidth: '30%'
                            }}
                            onPress={() => setFiltrosReporte({ ...filtrosReporte, sexo: '' })}
                          >
                            <Text style={{ fontSize: 11, color: filtrosReporte.sexo === '' ? '#fff' : '#333', fontWeight: '600', textAlign: 'center' }}>Todos</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={{
                              paddingVertical: 6,
                              paddingHorizontal: 12,
                              borderRadius: 6,
                              backgroundColor: filtrosReporte.sexo === 'M' ? '#155BB4' : '#e8e8e8',
                              flex: 1,
                              minWidth: '30%'
                            }}
                            onPress={() => setFiltrosReporte({ ...filtrosReporte, sexo: 'M' })}
                          >
                            <Text style={{ fontSize: 11, color: filtrosReporte.sexo === 'M' ? '#fff' : '#333', fontWeight: '600', textAlign: 'center' }}>Hombre</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={{
                              paddingVertical: 6,
                              paddingHorizontal: 12,
                              borderRadius: 6,
                              backgroundColor: filtrosReporte.sexo === 'F' ? '#155BB4' : '#e8e8e8',
                              flex: 1,
                              minWidth: '30%'
                            }}
                            onPress={() => setFiltrosReporte({ ...filtrosReporte, sexo: 'F' })}
                          >
                            <Text style={{ fontSize: 11, color: filtrosReporte.sexo === 'F' ? '#fff' : '#333', fontWeight: '600', textAlign: 'center' }}>Mujer</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                      
                      {(reporteSeleccionado?.tipo !== 'cursos_totales' && reporteSeleccionado?.tipo !== 'cursos_activos' && reporteSeleccionado?.tipo !== 'cursos_terminados') && (
                        <TextInput
                          style={{
                            borderWidth: 1,
                            borderColor: '#ddd',
                            borderRadius: 6,
                            paddingHorizontal: 10,
                            paddingVertical: 8,
                            fontSize: 12,
                            backgroundColor: '#fff'
                          }}
                          placeholder={reporteSeleccionado?.tipo === 'total_estudiantes' ? 'Filtrar por nacionalidad...' : 'Filtrar por especialidad...'}
                          placeholderTextColor="#aaa"
                          value={filtrosReporte.nacionalidad}
                          onChangeText={(text) => setFiltrosReporte({ ...filtrosReporte, nacionalidad: text })}
                        />
                      )}
                      
                      {(reporteSeleccionado?.tipo === 'cursos_totales' || reporteSeleccionado?.tipo === 'cursos_activos' || reporteSeleccionado?.tipo === 'cursos_terminados') && (
                        <TextInput
                          style={{
                            borderWidth: 1,
                            borderColor: '#ddd',
                            borderRadius: 6,
                            paddingHorizontal: 10,
                            paddingVertical: 8,
                            fontSize: 12,
                            backgroundColor: '#fff'
                          }}
                          placeholder="Filtrar por profesor..."
                          placeholderTextColor="#aaa"
                          value={filtrosReporte.especialidad}
                          onChangeText={(text) => setFiltrosReporte({ ...filtrosReporte, especialidad: text })}
                        />
                      )}
                      
                      {(reporteSeleccionado?.tipo === 'cursos_totales' || reporteSeleccionado?.tipo === 'cursos_activos' || reporteSeleccionado?.tipo === 'cursos_terminados') && (
                        <View>
                          <Text style={{ fontSize: 11, fontWeight: '600', color: '#666', marginBottom: 8, marginTop: 8 }}>FILTRAR POR DÍA</Text>
                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                            {['Todos', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((dia) => (
                              <TouchableOpacity
                                key={dia}
                                onPress={() => setFiltrosReporte({ ...filtrosReporte, diaSemana: dia === 'Todos' ? '' : dia })}
                                style={{
                                  paddingVertical: 8,
                                  paddingHorizontal: 12,
                                  borderRadius: 6,
                                  borderWidth: 1,
                                  borderColor: filtrosReporte.diaSemana === dia || (dia === 'Todos' && !filtrosReporte.diaSemana) ? '#155BB4' : '#ddd',
                                  backgroundColor: filtrosReporte.diaSemana === dia || (dia === 'Todos' && !filtrosReporte.diaSemana) ? '#155BB4' : '#fff'
                                }}
                              >
                                <Text style={{
                                  fontSize: 11,
                                  fontWeight: '600',
                                  color: filtrosReporte.diaSemana === dia || (dia === 'Todos' && !filtrosReporte.diaSemana) ? '#fff' : '#666'
                                }}>
                                  {dia}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </View>
                      )}
                      
                      {reporteSeleccionado?.tipo === 'total_estudiantes' && (
                        <TextInput
                          style={{
                            borderWidth: 1,
                            borderColor: '#ddd',
                            borderRadius: 6,
                            paddingHorizontal: 10,
                            paddingVertical: 8,
                            fontSize: 12,
                            backgroundColor: '#fff'
                          }}
                          placeholder="Filtrar por canton/parroquia..."
                          placeholderTextColor="#aaa"
                          value={filtrosReporte.ubicacion}
                          onChangeText={(text) => setFiltrosReporte({ ...filtrosReporte, ubicacion: text })}
                        />
                      )}
                    </View>
                  </View>
                )}
                
                {datosReporteDetallado.filter((item: any) => {
                  if (filtrosReporte.busqueda && !(item.nombre?.toLowerCase().includes(filtrosReporte.busqueda.toLowerCase()) || item.name?.toLowerCase().includes(filtrosReporte.busqueda.toLowerCase()))) {
                    return false
                  }
                  if (filtrosReporte.sexo && item.sexo !== filtrosReporte.sexo) {
                    return false
                  }
                  if ((reporteSeleccionado?.tipo === 'cursos_totales' || reporteSeleccionado?.tipo === 'cursos_activos' || reporteSeleccionado?.tipo === 'cursos_terminados') && filtrosReporte.especialidad && !item.profesor?.toLowerCase().includes(filtrosReporte.especialidad.toLowerCase())) {
                    return false
                  }
                  if ((reporteSeleccionado?.tipo === 'cursos_totales' || reporteSeleccionado?.tipo === 'cursos_activos' || reporteSeleccionado?.tipo === 'cursos_terminados') && filtrosReporte.diaSemana) {
                    const horariosTieneDia = item.horario?.toLowerCase().includes(filtrosReporte.diaSemana.toLowerCase())
                    if (!horariosTieneDia) {
                      return false
                    }
                  }
                  if ((reporteSeleccionado?.tipo !== 'cursos_totales' && reporteSeleccionado?.tipo !== 'cursos_activos' && reporteSeleccionado?.tipo !== 'cursos_terminados') && filtrosReporte.nacionalidad && !item.nacionalidad?.toLowerCase().includes(filtrosReporte.nacionalidad.toLowerCase()) && !item.especialidad?.toLowerCase().includes(filtrosReporte.nacionalidad.toLowerCase())) {
                    return false
                  }
                  if (filtrosReporte.ubicacion && !(item.canton?.toLowerCase().includes(filtrosReporte.ubicacion.toLowerCase()) || item.parroquia?.toLowerCase().includes(filtrosReporte.ubicacion.toLowerCase()))) {
                    return false
                  }
                  return true
                }).map((item: any, index: number) => {
                  let borderColor = '#155BB4'
                  let backgroundColor = '#f8f9ff'
                  let statusColor = '#155BB4'
                  
                  if (item.estado) {
                    if (item.estado === 'activo' || item.estado === 'Aprobado') {
                      borderColor = '#4caf50'
                      backgroundColor = '#f1f8f4'
                      statusColor = '#2e7d32'
                    } else if (item.estado === 'terminado' || item.estado === 'Reprobado') {
                      borderColor = '#ff9800'
                      backgroundColor = '#fff8f1'
                      statusColor = '#e65100'
                    }
                  }
                  
                  if (typeof item.porcentaje === 'number') {
                    borderColor = item.porcentaje >= 75 ? '#4caf50' : '#ff9800'
                    backgroundColor = item.porcentaje >= 75 ? '#f1f8f4' : '#fff8f1'
                    statusColor = item.porcentaje >= 75 ? '#2e7d32' : '#e65100'
                  }
                  
                  return (
                    <TouchableOpacity 
                      key={item.id || index} 
                      style={{ marginBottom: 12, marginHorizontal: 12 }}
                      onPress={() => {
                        if (reporteSeleccionado?.tipo === 'total_estudiantes') {
                          descargarPDFEstudiante(item)
                        }
                      }}
                      disabled={reporteSeleccionado?.tipo !== 'total_estudiantes'}
                      activeOpacity={reporteSeleccionado?.tipo === 'total_estudiantes' ? 0.7 : 1}
                    >
                      <View style={{
                        backgroundColor: backgroundColor,
                        borderLeftWidth: 5,
                        borderLeftColor: borderColor,
                        borderRadius: 10,
                        padding: 14,
                        borderWidth: 1,
                        borderColor: borderColor + '25',
                        shadowColor: reporteSeleccionado?.tipo === 'total_estudiantes' ? '#000' : 'transparent',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: reporteSeleccionado?.tipo === 'total_estudiantes' ? 0.1 : 0,
                        shadowRadius: 3,
                        elevation: reporteSeleccionado?.tipo === 'total_estudiantes' ? 3 : 0
                      }}>
                        <View style={{ marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Text style={{ fontSize: 12, color: '#999', fontWeight: '700' }}>REGISTRO {index + 1}</Text>
                          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                            {(item.estado || typeof item.porcentaje === 'number') && (
                              <View style={{ 
                                paddingVertical: 4, 
                                paddingHorizontal: 10, 
                                borderRadius: 16,
                                backgroundColor: borderColor + '15'
                              }}>
                                <Text style={{ 
                                  fontSize: 11, 
                                  fontWeight: '700',
                                  color: statusColor,
                                  textTransform: 'uppercase'
                                }}>
                                  {item.estado || (typeof item.porcentaje === 'number' ? (item.porcentaje >= 75 ? 'Aprobado' : 'Reprobado') : '')}
                                </Text>
                              </View>
                            )}
                            {reporteSeleccionado?.tipo === 'total_estudiantes' && (
                              <View style={{ 
                                paddingVertical: 4, 
                                paddingHorizontal: 10, 
                                borderRadius: 16,
                                backgroundColor: '#155BB415'
                              }}>
                                <Text style={{ 
                                  fontSize: 10, 
                                  fontWeight: '700',
                                  color: '#155BB4',
                                  textTransform: 'uppercase'
                                }}>
                                  Ver PDF
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>
                        
                        {(item.nombre || item.name) && (
                          <View style={{ marginBottom: 14, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: borderColor + '20' }}>
                            <Text style={{ fontSize: 16, fontWeight: '700', color: '#2c3e50' }}>
                              {item.nombre || item.name}
                            </Text>
                          </View>
                        )}
                        
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                          {Object.entries(item).map(([key, value]) => {
                            if (key === 'id' || key === 'nombre' || key === 'name' || key === 'estado' || key === 'descripcion' || !value) return null
                            
                            let label = key
                              .replace(/_/g, ' ')
                              .replace(/([A-Z])/g, ' $1')
                              .toLowerCase()
                              .trim()
                            label = label.charAt(0).toUpperCase() + label.slice(1)
                            
                            let displayValue = String(value)
                            if (key === 'porcentaje' || key.includes('porcentaje') || key === 'asistencia_promedio') {
                              const numValue = parseFloat(String(value))
                              displayValue = isNaN(numValue) ? 'N/A' : numValue.toFixed(2) + '%'
                            }
                            
                            const fullWidth = key === 'correo' || key === 'email' || key === 'telefono' || key === 'cedula' || key === 'especialidad' || key === 'horario' || key === 'descripcion'
                            
                            return (
                              <View key={key} style={{ 
                                minWidth: fullWidth ? '100%' : '48%',
                                backgroundColor: '#fff',
                                padding: 11,
                                borderRadius: 8,
                                borderWidth: 1,
                                borderColor: '#e8e8e8'
                              }}>
                                <Text style={{ fontSize: 10, color: '#888', marginBottom: 5, fontWeight: '600', textTransform: 'uppercase' }}>
                                  {label}
                                </Text>
                                <Text style={{ 
                                  fontSize: 13, 
                                  color: '#2c3e50', 
                                  fontWeight: '600'
                                }}>
                                  {displayValue}
                                </Text>
                              </View>
                            )
                          })}
                        </View>
                        
                        {typeof item.porcentaje === 'number' && (
                          <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: borderColor + '20' }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                              <Text style={{ fontSize: 11, color: '#666', fontWeight: '600' }}>Rendimiento</Text>
                              <View style={{
                                width: 80,
                                height: 35,
                                borderRadius: 8,
                                backgroundColor: borderColor + '15',
                                justifyContent: 'center',
                                alignItems: 'center',
                                borderWidth: 2,
                                borderColor: borderColor
                              }}>
                                <Text style={{ 
                                  fontSize: 18, 
                                  fontWeight: '800', 
                                  color: statusColor 
                                }}>
                                  {item.porcentaje}%
                                </Text>
                              </View>
                            </View>
                          </View>
                        )}
                      </View>
                    </TouchableOpacity>
                  )
                })}
                <View style={{ height: 20 }} />
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <View style={[styles.bottomNav, { paddingBottom: insets.bottom }]}>
        <TouchableOpacity
          style={[styles.navItem, activeTab === 'dashboard' && styles.navItemActive]}
          onPress={() => setActiveTab('dashboard')}
          activeOpacity={0.7}
        >
          <View style={[styles.navIconContainer, activeTab === 'dashboard' && styles.navIconContainerActive]}>
            <View style={{ flexDirection: 'row', gap: 3, alignItems: 'flex-end' }}>
              <View style={{ width: 3, height: 8, backgroundColor: '#155BB4', borderRadius: 2 }} />
              <View style={{ width: 3, height: 14, backgroundColor: '#155BB4', borderRadius: 2 }} />
              <View style={{ width: 3, height: 10, backgroundColor: '#155BB4', borderRadius: 2 }} />
              <View style={{ width: 3, height: 16, backgroundColor: '#155BB4', borderRadius: 2 }} />
            </View>
          </View>
          <Text style={[styles.navText, activeTab === 'dashboard' && styles.navTextActive]}>
            Dashboard
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.navItem, activeTab === 'profesores' && styles.navItemActive]}
          onPress={() => setActiveTab('profesores')}
          activeOpacity={0.7}
        >
          <View style={[styles.navIconContainer, activeTab === 'profesores' && styles.navIconContainerActive]}>
            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#155BB4', marginBottom: 2 }} />
              <View style={{ width: 14, height: 8, borderRadius: 4, backgroundColor: '#155BB4' }} />
            </View>
          </View>
          <Text style={[styles.navText, activeTab === 'profesores' && styles.navTextActive]}>
            Profesores
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.navItem, activeTab === 'estudiantes' && styles.navItemActive]}
          onPress={() => setActiveTab('estudiantes')}
          activeOpacity={0.7}
        >
          <View style={[styles.navIconContainer, activeTab === 'estudiantes' && styles.navIconContainerActive]}>
            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#155BB4', marginBottom: 1 }} />
              <View style={{ flexDirection: 'row', gap: 2 }}>
                <View style={{ width: 5, height: 7, borderRadius: 1, backgroundColor: '#155BB4' }} />
                <View style={{ width: 5, height: 7, borderRadius: 1, backgroundColor: '#155BB4' }} />
              </View>
            </View>
          </View>
          <Text style={[styles.navText, activeTab === 'estudiantes' && styles.navTextActive]}>
            Estudiantes
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.navItem, activeTab === 'cursos' && styles.navItemActive]}
          onPress={() => setActiveTab('cursos')}
          activeOpacity={0.7}
        >
          <View style={[styles.navIconContainer, activeTab === 'cursos' && styles.navIconContainerActive]}>
            <View style={{ position: 'relative' }}>
              <View style={{ width: 16, height: 14, borderWidth: 2, borderColor: '#155BB4', borderRadius: 2 }} />
              <View style={{ position: 'absolute', left: 7.5, top: 0, bottom: 0, width: 1, backgroundColor: '#155BB4' }} />
            </View>
          </View>
          <Text style={[styles.navText, activeTab === 'cursos' && styles.navTextActive]}>
            Cursos
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.navItem, activeTab === 'reportes' && styles.navItemActive]}
          onPress={() => setActiveTab('reportes')}
          activeOpacity={0.7}
        >
          <View style={[styles.navIconContainer, activeTab === 'reportes' && styles.navIconContainerActive]}>
            <View style={{ position: 'relative' }}>
              <View style={{ width: 3, height: 14, backgroundColor: '#155BB4' }} />
              <View style={{ position: 'absolute', left: 4, bottom: 0, width: 3, height: 10, backgroundColor: '#155BB4' }} />
              <View style={{ position: 'absolute', left: 8, bottom: 0, width: 3, height: 6, backgroundColor: '#155BB4' }} />
              <View style={{ position: 'absolute', left: 12, bottom: 0, width: 3, height: 12, backgroundColor: '#155BB4' }} />
            </View>
          </View>
          <Text style={[styles.navText, activeTab === 'reportes' && styles.navTextActive]}>
            Reportes
          </Text>
        </TouchableOpacity>
      </View>

      <Modal visible={createProfessorVisible} transparent animationType="slide" onRequestClose={() => setCreateProfessorVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Crear Nuevo Profesor</Text>
            <TextInput
              style={styles.input}
              placeholder="Nombre completo"
              value={professorData.name}
              onChangeText={(text) => setProfessorData({ ...professorData, name: text })}
              placeholderTextColor="#999"
            />
            <TextInput
              style={styles.input}
              placeholder="Correo electrónico"
              value={professorData.email}
              onChangeText={(text) => setProfessorData({ ...professorData, email: text })}
              keyboardType="email-address"
              placeholderTextColor="#999"
            />
            <TextInput
              style={styles.input}
              placeholder="Contraseña"
              value={professorData.password}
              onChangeText={(text) => setProfessorData({ ...professorData, password: text })}
              secureTextEntry
              placeholderTextColor="#999"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setCreateProfessorVisible(false)}
                disabled={loading}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.saveButton, loading && styles.saveButtonDisabled]} 
                onPress={handleCreateProfessor}
                disabled={loading}
              >
                <Text style={styles.saveButtonText}>{loading ? 'Guardando...' : 'Guardar'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={createCourseVisible} transparent animationType="slide" onRequestClose={() => setCreateCourseVisible(false)}>
        <View style={styles.modalOverlay}>
          <ScrollView style={[styles.modalContent, { paddingBottom: insets.bottom + 40 }]} contentContainerStyle={{ paddingBottom: 20 }}>
            <Text style={styles.modalTitle}>Crear Nuevo Curso</Text>

            <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 6, marginTop: 12 }}>Nombre del Curso *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: Programación Avanzada"
              value={courseData.nombre}
              onChangeText={(text) => setCourseData({ ...courseData, nombre: text })}
              placeholderTextColor="#999"
            />

            <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 6, marginTop: 12 }}>Descripción</Text>
            <TextInput
              style={[styles.input, { height: 80 }]}
              placeholder="Describe el contenido y objetivos del curso..."
              value={courseData.descripcion}
              onChangeText={(text) => setCourseData({ ...courseData, descripcion: text })}
              placeholderTextColor="#999"
              multiline
              textAlignVertical="top"
            />

            <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 6, marginTop: 12 }}>Duración (horas) *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: 40"
              value={courseData.duracion_horas}
              onChangeText={(text) => setCourseData({ ...courseData, duracion_horas: text })}
              keyboardType="numeric"
              placeholderTextColor="#999"
            />

            <Text style={styles.subTitle}>Profesor *</Text>
            
            {selectedProfessor ? (
              <View style={styles.selectedProfessorBox}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.selectedProfessorName}>{selectedProfessor.name}</Text>
                  <Text style={styles.selectedProfessorEmail}>{selectedProfessor.email}</Text>
                </View>
                <TouchableOpacity onPress={() => setSelectedProfessor(null)}>
                  <Text style={styles.removeButton}>✕</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Buscar profesor por nombre..."
                  value={searchProfessor}
                  onChangeText={setSearchProfessor}
                  onFocus={() => setShowProfessorMenu(true)}
                  placeholderTextColor="#999"
                />
                {showProfessorMenu && (
                  <View style={styles.profesorSearchResults}>
                    {filteredProfesores.length === 0 ? (
                      <View style={styles.noResults}>
                        <Text style={styles.noResultsText}>No hay profesores disponibles</Text>
                      </View>
                    ) : (
                      <ScrollView 
                        scrollEnabled={true} 
                        nestedScrollEnabled={true}
                        style={styles.profesorListScroll}
                      >
                        {filteredProfesores.map((item) => (
                          <TouchableOpacity
                            key={item.id.toString()}
                            style={styles.profesorSearchItem}
                            onPress={() => {
                              setSelectedProfessor(item)
                              setSearchProfessor('')
                              setShowProfessorMenu(false)
                            }}
                          >
                            <View>
                              <Text style={styles.searchItemName}>{item.name}</Text>
                              <Text style={styles.searchItemEmail}>{item.email}</Text>
                            </View>
                            <Text style={styles.checkmark}></Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    )}
                  </View>
                )}
              </>
            )}

            <View style={{ marginTop: 16 }}>
              <Text style={styles.subTitle}>Horarios *</Text>
              {courseData.horarios.map((horario, index) => (
                <View key={index} style={styles.horarioCard}>
                  <View style={styles.diaContainer}>
                    <Text style={styles.smallLabel}>Día</Text>
                    <DayPicker
                      selectedDay={horario.dia}
                      onSelectDay={(dia) => updateHorario(index, 'dia', dia)}
                    />
                  </View>
                  <View style={styles.horaContainer}>
                    <View style={styles.diaContainer}>
                      <Text style={styles.smallLabel}>Inicio</Text>
                      <TextInput
                        style={styles.smallInput}
                        value={horario.hora_inicio}
                        onChangeText={(text) => updateHorario(index, 'hora_inicio', text)}
                        placeholder="14:00"
                      />
                    </View>
                    <View style={styles.diaContainer}>
                      <Text style={styles.smallLabel}>Fin</Text>
                      <TextInput
                        style={styles.smallInput}
                        value={horario.hora_fin}
                        onChangeText={(text) => updateHorario(index, 'hora_fin', text)}
                        placeholder="16:00"
                      />
                    </View>
                  </View>
                  {courseData.horarios.length > 1 && (
                    <TouchableOpacity
                      style={styles.removeHorarioBtn}
                      onPress={() => eliminarHorario(index)}
                    >
                      <Text style={styles.removeHorarioText}>✕ Eliminar</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))}
              <TouchableOpacity style={styles.addHorarioBtn} onPress={agregarHorario}>
                <Text style={styles.addHorarioText}>+ Agregar Horario</Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.modalButtons, { marginTop: 20, marginBottom: 20 }]}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setCreateCourseVisible(false)
                  setShowProfessorMenu(false)
                  setSelectedProfessor(null)
                  setSearchProfessor('')
                }}
                disabled={loadingCourse}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.saveButton, loadingCourse && styles.saveButtonDisabled]} 
                onPress={handleCreateCourse}
                disabled={loadingCourse}
              >
                <Text style={styles.saveButtonText}>{loadingCourse ? 'Guardando...' : 'Crear Curso'}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={profesorDetallesVisible} transparent animationType="slide" onRequestClose={() => setProfesorDetallesVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 20 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.modalTitle}>
                {editandoProfesor ? 'Editar Profesor' : 'Detalles del Profesor'}
              </Text>
              <TouchableOpacity onPress={() => setProfesorDetallesVisible(false)}>
                <Text style={{ fontSize: 24, color: '#7f8c8d' }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {editandoProfesor ? (
                <View>
                  <Text style={styles.inputLabel}>Nombre</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Nombre del profesor"
                    value={datosEditarProfesor.name}
                    onChangeText={(text) =>
                      setDatosEditarProfesor({ ...datosEditarProfesor, name: text })
                    }
                    placeholderTextColor="#95a5a6"
                  />

                  <Text style={styles.inputLabel}>Email</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Correo electrónico"
                    value={datosEditarProfesor.email}
                    onChangeText={(text) =>
                      setDatosEditarProfesor({ ...datosEditarProfesor, email: text })
                    }
                    placeholderTextColor="#95a5a6"
                    keyboardType="email-address"
                  />

                  <Text style={styles.inputLabel}>Teléfono</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Teléfono"
                    value={datosEditarProfesor.telefono}
                    onChangeText={(text) =>
                      setDatosEditarProfesor({ ...datosEditarProfesor, telefono: text })
                    }
                    placeholderTextColor="#95a5a6"
                    keyboardType="phone-pad"
                  />

                  <Text style={styles.inputLabel}>Especialidad</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Especialidad"
                    value={datosEditarProfesor.especialidad}
                    onChangeText={(text) =>
                      setDatosEditarProfesor({ ...datosEditarProfesor, especialidad: text })
                    }
                    placeholderTextColor="#95a5a6"
                  />

                  <Text style={styles.inputLabel}>Biografía</Text>
                  <TextInput
                    style={[styles.input, { height: 80 }]}
                    placeholder="Biografía"
                    value={datosEditarProfesor.biografia}
                    onChangeText={(text) =>
                      setDatosEditarProfesor({ ...datosEditarProfesor, biografia: text })
                    }
                    placeholderTextColor="#95a5a6"
                    multiline
                    textAlignVertical="top"
                  />

                  
                </View>
              ) : (
                <View>
                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Nombre</Text>
                    <Text style={styles.infoValue}>{profesorSeleccionado?.name}</Text>
                  </View>

                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Email</Text>
                    <Text style={styles.infoValue}>{profesorSeleccionado?.email}</Text>
                  </View>

                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Teléfono</Text>
                    <Text style={styles.infoValue}>{profesorSeleccionado?.telefono || 'No especificado'}</Text>
                  </View>

                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Especialidad</Text>
                    <Text style={styles.infoValue}>{profesorSeleccionado?.especialidad || 'No especificado'}</Text>
                  </View>

                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Biografía</Text>
                    <Text style={styles.infoValue}>{profesorSeleccionado?.biografia || 'No especificado'}</Text>
                  </View>

                  

                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Cursos Asignados ({cursosProfesor.length})</Text>
                    {cursosProfesor.length === 0 ? (
                      <Text style={styles.infoNoData}>No tiene cursos asignados</Text>
                    ) : (
                      cursosProfesor.map((curso: any) => (
                        <View key={curso.id} style={styles.cursoItem}>
                          <Text style={styles.cursoItemTitle}>{curso.nombre}</Text>
                          <Text style={styles.cursoItemSubtitle}>{curso.duracion_horas} horas</Text>
                          <View
                            style={[
                              styles.estadoBadgeSmall,
                              curso.estado === 'activo'
                                ? styles.estadoActivoSmall
                                : curso.estado === 'terminado'
                                ? styles.estadoTerminadoSmall
                                : styles.estadoArchivadoSmall,
                            ]}
                          >
                            <Text style={styles.estadoTextSmall}>
                              {curso.estado === 'activo'
                                ? '● Activo'
                                : curso.estado === 'terminado'
                                ? '✓ Terminado'
                                : '📦 Archivado'}
                            </Text>
                          </View>
                        </View>
                      ))
                    )}
                  </View>
                </View>
              )}
            </ScrollView>

            <View style={[styles.modalButtons, { marginTop: 20, flexDirection: 'column', gap: 10 }]}>
              {editandoProfesor ? (
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <TouchableOpacity
                    style={[styles.cancelButton, { flex: 1 }]}
                    onPress={() => {
                      setEditandoProfesor(false)
                      setDatosEditarProfesor({ 
                        name: profesorSeleccionado.name, 
                        email: profesorSeleccionado.email, 
                        telefono: profesorSeleccionado.telefono || '', 
                        especialidad: profesorSeleccionado.especialidad || '', 
                        biografia: profesorSeleccionado.biografia || '', 
                        url_foto: profesorSeleccionado.url_foto || '' 
                      })
                    }}
                  >
                    <Text style={styles.cancelButtonText}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.saveButton, { flex: 1 }]}
                    onPress={editarProfesor}
                  >
                    <Text style={styles.saveButtonText}>Guardar Cambios</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <TouchableOpacity
                      style={[styles.cancelButton, { flex: 1 }]}
                      onPress={() => setProfesorDetallesVisible(false)}
                    >
                      <Text style={styles.cancelButtonText}>Cerrar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.saveButton, { flex: 1 }]}
                      onPress={() => setEditandoProfesor(true)}
                    >
                      <Text style={styles.saveButtonText}>Editar</Text>
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity
                    style={[styles.botonPrimario, { backgroundColor: profesorSeleccionado?.activo === false ? '#f39c12' : '#155BB4', width: '100%', marginTop: 10 }]}
                    onPress={() => toggleActivarProfesor(profesorSeleccionado)}
                  >
                    <Text style={styles.botonPrimarioTexto}>
                      {profesorSeleccionado?.activo === false ? 'Activar profesor' : 'Desactivar profesor'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.deleteButton, { width: '100%' }]}
                    onPress={() => {
                      Alert.alert(
                        'Confirmar eliminación',
                        `¿Está seguro que desea eliminar al profesor ${profesorSeleccionado?.name}? Esta acción no se puede deshacer.`,
                        [
                          { text: 'No', style: 'cancel' },
                          {
                            text: 'Sí, eliminar',
                            style: 'destructive',
                            onPress: async () => {
                              try {
                                await api.delete(`/profesor/${profesorSeleccionado.id}`)
                                Alert.alert('Éxito', 'Profesor eliminado correctamente')
                                cargarProfesores()
                                setProfesorDetallesVisible(false)
                              } catch (error: any) {
                                const errorMessage = error.response?.data?.message || 'Error al eliminar profesor'
                                Alert.alert('Error', errorMessage)
                              }
                            },
                          },
                        ]
                      )
                    }}
                  >
                    <Text style={styles.deleteButtonText}>Eliminar</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={estudianteDetallesVisible} transparent animationType="slide" onRequestClose={() => setEstudianteDetallesVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 20 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.modalTitle}>
                {editandoEstudiante ? 'Editar Estudiante' : 'Detalles del Estudiante'}
              </Text>
              <TouchableOpacity onPress={() => setEstudianteDetallesVisible(false)}>
                <Text style={{ fontSize: 24, color: '#7f8c8d' }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {editandoEstudiante ? (
                <View>
                  <Text style={styles.inputLabel}>Nombre</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Nombre del estudiante"
                    value={datosEditarEstudiante.nombre}
                    onChangeText={(text) =>
                      setDatosEditarEstudiante({ ...datosEditarEstudiante, nombre: text })
                    }
                    placeholderTextColor="#95a5a6"
                  />

                  <Text style={styles.inputLabel}>Apellidos</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Apellidos"
                    value={datosEditarEstudiante.apellidos}
                    onChangeText={(text) =>
                      setDatosEditarEstudiante({ ...datosEditarEstudiante, apellidos: text })
                    }
                    placeholderTextColor="#95a5a6"
                  />

                  <Text style={styles.inputLabel}>Cédula</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Cédula"
                    value={datosEditarEstudiante.cedula}
                    onChangeText={(text) =>
                      setDatosEditarEstudiante({ ...datosEditarEstudiante, cedula: text })
                    }
                    placeholderTextColor="#95a5a6"
                    keyboardType="numeric"
                  />

                  <Text style={styles.inputLabel}>Tipo de Documento</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="cédula / RUC"
                    value={datosEditarEstudiante.tipo_documento}
                    onChangeText={(text) =>
                      setDatosEditarEstudiante({ ...datosEditarEstudiante, tipo_documento: text })
                    }
                    placeholderTextColor="#95a5a6"
                  />

                  <Text style={styles.inputLabel}>Correo</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Correo electrónico"
                    value={datosEditarEstudiante.correo}
                    onChangeText={(text) =>
                      setDatosEditarEstudiante({ ...datosEditarEstudiante, correo: text })
                    }
                    placeholderTextColor="#95a5a6"
                    keyboardType="email-address"
                  />

                  <Text style={styles.inputLabel}>Teléfono</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Teléfono"
                    value={datosEditarEstudiante.telefono}
                    onChangeText={(text) =>
                      setDatosEditarEstudiante({ ...datosEditarEstudiante, telefono: text })
                    }
                    placeholderTextColor="#95a5a6"
                    keyboardType="phone-pad"
                  />

                  <Text style={styles.inputLabel}>Fecha de Nacimiento</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="YYYY-MM-DD"
                    value={datosEditarEstudiante.fecha_nacimiento}
                    onChangeText={(text) => {
                      setDatosEditarEstudiante({ ...datosEditarEstudiante, fecha_nacimiento: text })
                    }}
                    placeholderTextColor="#95a5a6"
                    keyboardType="number-pad"
                  />

                  <Text style={styles.inputLabel}>Sexo</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Masculino / Femenino / Otro"
                    value={datosEditarEstudiante.sexo}
                    onChangeText={(text) =>
                      setDatosEditarEstudiante({ ...datosEditarEstudiante, sexo: text })
                    }
                    placeholderTextColor="#95a5a6"
                  />

                  <Text style={styles.inputLabel}>Nacionalidad</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Nacionalidad"
                    value={datosEditarEstudiante.nacionalidad}
                    onChangeText={(text) =>
                      setDatosEditarEstudiante({ ...datosEditarEstudiante, nacionalidad: text })
                    }
                    placeholderTextColor="#95a5a6"
                  />

                  <Text style={styles.inputLabel}>Cantón</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Cantón"
                    value={datosEditarEstudiante.canton}
                    onChangeText={(text) =>
                      setDatosEditarEstudiante({ ...datosEditarEstudiante, canton: text })
                    }
                    placeholderTextColor="#95a5a6"
                  />

                  <Text style={styles.inputLabel}>Parroquia</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Parroquia"
                    value={datosEditarEstudiante.parroquia}
                    onChangeText={(text) =>
                      setDatosEditarEstudiante({ ...datosEditarEstudiante, parroquia: text })
                    }
                    placeholderTextColor="#95a5a6"
                  />

                  <Text style={styles.inputLabel}>Barrio</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Barrio"
                    value={datosEditarEstudiante.barrio}
                    onChangeText={(text) =>
                      setDatosEditarEstudiante({ ...datosEditarEstudiante, barrio: text })
                    }
                    placeholderTextColor="#95a5a6"
                  />

                  <Text style={styles.inputLabel}>Dirección</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Dirección"
                    value={datosEditarEstudiante.direccion}
                    onChangeText={(text) =>
                      setDatosEditarEstudiante({ ...datosEditarEstudiante, direccion: text })
                    }
                    placeholderTextColor="#95a5a6"
                  />
                </View>
              ) : (
                <View>
                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Nombre</Text>
                    <Text style={styles.infoValue}>{estudianteSeleccionado?.nombre}</Text>
                  </View>

                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Apellidos</Text>
                    <Text style={styles.infoValue}>{estudianteSeleccionado?.apellidos || 'No especificado'}</Text>
                  </View>

                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Cédula</Text>
                    <Text style={styles.infoValue}>{estudianteSeleccionado?.cedula}</Text>
                  </View>

                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Tipo de Documento</Text>
                    <Text style={styles.infoValue}>{estudianteSeleccionado?.tipo_documento || 'No especificado'}</Text>
                  </View>

                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Correo</Text>
                    <Text style={styles.infoValue}>{estudianteSeleccionado?.correo || 'No especificado'}</Text>
                  </View>

                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Teléfono</Text>
                    <Text style={styles.infoValue}>{estudianteSeleccionado?.telefono || 'No especificado'}</Text>
                  </View>

                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Fecha de Nacimiento</Text>
                    <Text style={styles.infoValue}>{formatearFecha(estudianteSeleccionado?.fecha_nacimiento)}</Text>
                  </View>

                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Sexo</Text>
                    <Text style={styles.infoValue}>{estudianteSeleccionado?.sexo || 'No especificado'}</Text>
                  </View>

                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Nacionalidad</Text>
                    <Text style={styles.infoValue}>{estudianteSeleccionado?.nacionalidad || 'No especificado'}</Text>
                  </View>

                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Cantón</Text>
                    <Text style={styles.infoValue}>{estudianteSeleccionado?.canton || 'No especificado'}</Text>
                  </View>

                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Parroquia</Text>
                    <Text style={styles.infoValue}>{estudianteSeleccionado?.parroquia || 'No especificado'}</Text>
                  </View>

                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Barrio</Text>
                    <Text style={styles.infoValue}>{estudianteSeleccionado?.barrio || 'No especificado'}</Text>
                  </View>

                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Dirección</Text>
                    <Text style={styles.infoValue}>{estudianteSeleccionado?.direccion || 'No especificado'}</Text>
                  </View>

                  <View style={[styles.infoCard, {borderLeftWidth: 4, borderLeftColor: '#155BB4', backgroundColor: '#f0f8ff'}]}>
                    <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12}}>
                      <Text style={{fontSize: 14, fontWeight: '700', color: '#155BB4'}}> Cursos Inscritos</Text>
                      {cargandoCursosEstudiante && <ActivityIndicator size="small" color="#155BB4" />}
                    </View>
                    {cursosDelEstudianteActual.length === 0 ? (
                      <Text style={{fontSize: 12, color: '#666', fontStyle: 'italic'}}>
                        {cargandoCursosEstudiante ? 'Cargando cursos...' : 'Este estudiante no está inscrito en ningún curso'}
                      </Text>
                    ) : (
                      <View>
                        {cursosDelEstudianteActual.map((curso: any, index: number) => (
                          <View key={curso.id || index} style={{marginBottom: index === cursosDelEstudianteActual.length - 1 ? 0 : 16, paddingBottom: 12, borderBottomWidth: index === cursosDelEstudianteActual.length - 1 ? 0 : 1, borderBottomColor: '#ddd'}}>
                            <View style={{marginBottom: 8}}>
                              <Text style={styles.infoLabel}>Nombre del Curso</Text>
                              <Text style={styles.infoValue}>{curso.nombre}</Text>
                            </View>
                            <View style={{marginBottom: 8}}>
                              <Text style={styles.infoLabel}>Profesor</Text>
                              <Text style={styles.infoValue}>{curso.profesor?.name || curso.profesor || 'Sin asignar'}</Text>
                            </View>
                            <View style={{marginBottom: 8}}>
                              <Text style={styles.infoLabel}>Estado</Text>
                              <Text style={[styles.infoValue, {color: curso.estado === 'activo' ? '#4caf50' : curso.estado === 'terminado' ? '#ff9800' : '#999'}]}>
                                {curso.estado === 'activo' ? '● Activo' : curso.estado === 'terminado' ? '✓ Terminado' : '○ Archivado'}
                              </Text>
                            </View>
                            <View>
                              <Text style={styles.infoLabel}>Duración</Text>
                              <Text style={styles.infoValue}>{curso.duracion_horas} horas</Text>
                            </View>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                </View>
              )}
            </ScrollView>

            <View style={[styles.modalButtons, { marginTop: 20, flexDirection: 'column', gap: 10 }]}>
              {editandoEstudiante ? (
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <TouchableOpacity
                    style={[styles.cancelButton, { flex: 1 }]}
                    onPress={() => {
                      setEditandoEstudiante(false)
                      setDatosEditarEstudiante({
                        nombre: estudianteSeleccionado.nombre || '',
                        apellidos: estudianteSeleccionado.apellidos || '',
                        cedula: estudianteSeleccionado.cedula || '',
                        correo: estudianteSeleccionado.correo || '',
                        telefono: estudianteSeleccionado.telefono || '',
                        fecha_nacimiento: estudianteSeleccionado.fecha_nacimiento || '',
                        sexo: estudianteSeleccionado.sexo || '',
                        nacionalidad: estudianteSeleccionado.nacionalidad || '',
                        tipo_documento: estudianteSeleccionado.tipo_documento || '',
                        canton: estudianteSeleccionado.canton || '',
                        parroquia: estudianteSeleccionado.parroquia || '',
                        barrio: estudianteSeleccionado.barrio || '',
                        direccion: estudianteSeleccionado.direccion || ''
                      })
                    }}
                  >
                    <Text style={styles.cancelButtonText}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.saveButton, { flex: 1 }]}
                    onPress={editarEstudiante}
                  >
                    <Text style={styles.saveButtonText}>Guardar Cambios</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <TouchableOpacity
                      style={[styles.cancelButton, { flex: 1 }]}
                      onPress={() => setEstudianteDetallesVisible(false)}
                    >
                      <Text style={styles.cancelButtonText}>Cerrar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.saveButton, { flex: 1 }]}
                      onPress={() => setEditandoEstudiante(true)}
                    >
                      <Text style={styles.saveButtonText}>Editar</Text>
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity
                    style={[styles.deleteButton, { width: '100%' }]}
                    onPress={() => eliminarEstudiante(estudianteSeleccionado)}
                  >
                    <Text style={styles.deleteButtonText}>Eliminar</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={cursoDetallesVisible} transparent animationType="slide" onRequestClose={() => setCursoDetallesVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20, maxHeight: '95%' }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.modalTitulo}>{cursoSeleccionadoDetalles?.nombre}</Text>
              <TouchableOpacity onPress={() => setCursoDetallesVisible(false)}>
                <Text style={{ fontSize: 24, color: '#7f8c8d' }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.botonesGridCompleta}>
                <TouchableOpacity 
                  style={styles.botonGridTransparente}
                  onPress={() => {
                    cargarProfesores()
                    setEditandoCurso(true)
                    setDatosEditarCurso({
                      nombre: cursoSeleccionadoDetalles.nombre,
                      descripcion: cursoSeleccionadoDetalles.descripcion,
                      duracion_horas: cursoSeleccionadoDetalles.duracion_horas.toString(),
                      horarios: cursoSeleccionadoDetalles.horarios || [],
                      capacidad_maxima: cursoSeleccionadoDetalles.capacidad_maxima || 0,
                      profesor_id: cursoSeleccionadoDetalles.profesor_id,
                    })
                  }}
                  disabled={editandoCurso}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center', width: '100%' }}>
                    <View style={{ width: 14, height: 14, position: 'relative' }}>
                      <View style={{ position: 'absolute', width: 10, height: 10, borderWidth: 1.5, borderColor: '#155BB4', borderRadius: 2 }} />
                      <View style={{ position: 'absolute', right: 0, bottom: 0, width: 6, height: 6, borderWidth: 1.5, borderColor: '#155BB4', borderRadius: 1 }} />
                    </View>
                    <Text style={styles.botonGridTexto}>Editar Curso</Text>
                  </View>
                </TouchableOpacity>
                
                {cursoSeleccionadoDetalles?.estado === 'activo' && (
                  <TouchableOpacity 
                    style={styles.botonGridTransparente}
                    onPress={() => cerrarCursoManualmente(cursoSeleccionadoDetalles)}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center', width: '100%' }}>
                      <View style={{ width: 14, height: 16, borderWidth: 1.5, borderColor: '#155BB4', borderRadius: 2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                        <View style={{ width: 6, height: 8, borderWidth: 1, borderColor: '#155BB4', borderRadius: 1 }} />
                      </View>
                    <Text style={[styles.botonGridTexto, { textAlign: 'center', flex: 1 }]}>Cerrar Curso</Text>
                    </View>
                  </TouchableOpacity>
                )}
                <TouchableOpacity 
                  style={styles.botonGridTransparente}
                  onPress={() => toggleArchivarCurso(cursoSeleccionadoDetalles)}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center', width: '100%' }}>
                    <View style={{ width: 14, height: 16, borderWidth: 1.5, borderColor: '#155BB4', borderRadius: 2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
                      <View style={{ width: 6, height: 8, borderWidth: 1, borderColor: '#155BB4', borderRadius: 1 }} />
                    </View>
                    <Text style={styles.botonGridTexto}>
                      {cursoSeleccionadoDetalles?.estado === 'archivado' ? 'Restaurar Curso' : 'Archivar Curso'}
                    </Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.botonGridTransparente}
                  onPress={() => setMostrarInscripcionManualAdmin(true)}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center', width: '100%' }}>
                    <View style={{ position: 'relative', width: 18, height: 18, alignItems: 'center', flexShrink: 0 }}>
                      <View style={{ width: 7, height: 7, borderRadius: 3.5, borderWidth: 1.5, borderColor: '#155BB4', marginBottom: 2 }} />
                      <View style={{ width: 10, height: 6, borderWidth: 1.5, borderColor: '#155BB4', borderRadius: 1, marginBottom: 1 }} />
                      <View style={{ position: 'absolute', right: -2, bottom: 2, width: 6, height: 6, borderWidth: 1.5, borderColor: '#155BB4', borderRadius: 1, alignItems: 'center', justifyContent: 'center' }}>
                        <View style={{ width: 3, height: 1, backgroundColor: '#155BB4' }} />
                      </View>
                    </View>
                    <Text style={[styles.botonGridTexto, { textAlign: 'center', flex: 1 }]}>Inscribir Estudiante</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.botonGridTransparente}
                  onPress={subirArchivoExcelAdmin}
                  disabled={cargandoExcelAdmin}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center', width: '100%' }}>
                    <View style={{ width: 18, height: 20, borderWidth: 1.5, borderColor: '#155BB4', borderRadius: 2, paddingHorizontal: 2, flexShrink: 0 }}>
                      <View style={{ flex: 1, borderBottomWidth: 1, borderColor: '#155BB4', justifyContent: 'center', gap: 1, paddingHorizontal: 2 }}>
                        <View style={{ height: 1.5, backgroundColor: '#155BB4', borderRadius: 1 }} />
                        <View style={{ height: 1.5, backgroundColor: '#155BB4', borderRadius: 1 }} />
                      </View>
                      <View style={{ flex: 1, borderBottomWidth: 1, borderColor: '#155BB4', justifyContent: 'center', gap: 1, paddingHorizontal: 2 }}>
                        <View style={{ height: 1.5, backgroundColor: '#155BB4', borderRadius: 1 }} />
                        <View style={{ height: 1.5, backgroundColor: '#155BB4', borderRadius: 1 }} />
                      </View>
                      <View style={{ flex: 1, justifyContent: 'center', gap: 1, paddingHorizontal: 2 }}>
                        <View style={{ height: 1.5, backgroundColor: '#155BB4', borderRadius: 1 }} />
                      </View>
                    </View>
                    <Text style={[styles.botonGridTexto, { textAlign: 'center', flex: 1 }]}>
                      {cargandoExcelAdmin ? 'Cargando...' : 'Inscribir por Excel '}
                    </Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.botonGridTransparente}
                  disabled={cursoSeleccionadoDetalles?.estado === 'terminado'}
                  onPress={() => {
                    if (cursoSeleccionadoDetalles?.estado === 'terminado') {
                      Alert.alert('No permitido', 'No se puede registrar asistencia en cursos terminados')
                      return
                    }
                    setAsistenciasGuardadas({})
                    setNotasAsistencia({})
                    setFechaAsistenciaTexto(new Date().toISOString().split('T')[0])
                    setFechaAsistencia(new Date())
                    if (estudiantesCursoDetalles.length === 0) {
                      cargarEstudiantesCursoDetalles(cursoSeleccionadoDetalles.id)
                    }
                    cargarAsistenciasAdmin(cursoSeleccionadoDetalles.id)
                    setModalAsistencia(true)
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center', width: '100%', opacity: cursoSeleccionadoDetalles?.estado === 'terminado' ? 0.5 : 1 }}>
                    <View style={{ width: 14, height: 16, borderWidth: 1.5, borderColor: '#155BB4', borderRadius: 2, paddingHorizontal: 2, justifyContent: 'space-around', paddingVertical: 2 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                        <View style={{ width: 3, height: 3, borderWidth: 1, borderColor: '#155BB4', borderRadius: 1 }} />
                        <View style={{ flex: 1, height: 1, backgroundColor: '#155BB4' }} />
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                        <View style={{ width: 3, height: 3, borderWidth: 1, borderColor: '#155BB4', borderRadius: 1 }} />
                        <View style={{ flex: 1, height: 1, backgroundColor: '#155BB4' }} />
                      </View>
                    </View>
                    <Text style={styles.botonGridTexto}>Asistencia</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.botonGridTransparente}
                  onPress={() => {
                    cargarHistorialAsistenciasAdmin(cursoSeleccionadoDetalles.id)
                    setModalHistorialAsistencia(true)
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center', width: '100%' }}>
                    <View style={{ width: 14, height: 16, borderWidth: 1.5, borderColor: '#155BB4', borderRadius: 2, flexShrink: 0 }}>
                      <View style={{ height: 3, borderBottomWidth: 1.5, borderColor: '#155BB4', paddingHorizontal: 1 }}>
                        <View style={{ position: 'absolute', left: 1, top: -3, width: 2, height: 3, borderWidth: 1, borderColor: '#155BB4', borderRadius: 1 }} />
                        <View style={{ position: 'absolute', right: 1, top: -3, width: 2, height: 3, borderWidth: 1, borderColor: '#155BB4', borderRadius: 1 }} />
                      </View>
                      <View style={{ flex: 1, justifyContent: 'space-around', paddingHorizontal: 2, paddingVertical: 1 }}>
                        <View style={{ height: 1, backgroundColor: '#155BB4', borderRadius: 1 }} />
                        <View style={{ height: 1, backgroundColor: '#155BB4', borderRadius: 1 }} />
                      </View>
                    </View>
                    <Text style={[styles.botonGridTexto, { textAlign: 'center', flex: 1 }]}>Historial de Asistencia</Text>
                  </View>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.botonGridTransparente}
                  onPress={() => eliminarCurso(cursoSeleccionadoDetalles)}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center', width: '100%' }}>
                    <View style={{ width: 12, height: 14, borderWidth: 1.5, borderColor: '#155BB4', borderRadius: 2, alignItems: 'center' }}>
                      <View style={{ width: 8, height: 1, backgroundColor: '#155BB4', marginTop: 1 }} />
                      <View style={{ flex: 1, width: '100%', borderTopWidth: 1.5, borderColor: '#155BB4' }} />
                    </View>
                    <Text style={styles.botonGridTexto}>Eliminar Curso</Text>
                  </View>
                </TouchableOpacity>
              </View>

              <View style={styles.infoCard}>
                <Text style={styles.label}>Descripción</Text>
                <Text style={styles.valor}>{cursoSeleccionadoDetalles?.descripcion}</Text>
              </View>

              <View style={styles.infoCard}>
                <Text style={styles.label}>Profesor</Text>
                <Text style={styles.valor}>{cursoSeleccionadoDetalles?.profesor?.name}</Text>
              </View>

              <View style={styles.infoCard}>
                <Text style={styles.label}>Duración</Text>
                <Text style={styles.valor}>{cursoSeleccionadoDetalles?.duracion_horas} horas</Text>
              </View>

              {cursoSeleccionadoDetalles?.horarios && cursoSeleccionadoDetalles.horarios.length > 0 && (
                <View style={styles.infoCard}>
                  <Text style={styles.label}>Horarios</Text>
                  {cursoSeleccionadoDetalles.horarios.map((h: any, idx: number) => (
                    <Text key={idx} style={styles.valor}>
                      {h.dia}: {h.hora_inicio} - {h.hora_fin}
                    </Text>
                  ))}
                </View>
              )}

              <View style={{ marginTop: 20 }}>
                <Text style={[styles.modalTitulo, { fontSize: 16 }]}>
                  Estudiantes Inscritos ({estudiantesCursoDetalles.length})
                </Text>

                {cargandoEstudiantesDetalles ? (
                  <ActivityIndicator size="large" color="#155BB4" style={{ marginTop: 20 }} />
                ) : estudiantesCursoDetalles.length === 0 ? (
                  <View style={styles.listPlaceholder}>
                    <Text style={styles.placeholderText}>No hay estudiantes inscritos</Text>
                  </View>
                ) : (
                  <View style={{ marginTop: 12 }}>
                    {estudiantesCursoDetalles.map((estudiante: any) => (
                      <View key={estudiante.id} style={styles.estudianteCard}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.estudianteName}>{estudiante.nombre}</Text>
                          <Text style={styles.estudianteDetail}>Cédula: {estudiante.cedula}</Text>
                          {estudiante.correo && (
                            <Text style={styles.estudianteDetail}>📧 {estudiante.correo}</Text>
                          )}
                          {estudiante.telefono && (
                            <Text style={styles.estudianteDetail}>📱 {estudiante.telefono}</Text>
                          )}
                        </View>
                        <TouchableOpacity
                          onPress={() => {
                            Alert.alert(
                              'Eliminar inscripción',
                              `¿Eliminar a ${estudiante.nombre} del curso?`,
                              [
                                { text: 'Cancelar', style: 'cancel' },
                                {
                                  text: 'Eliminar',
                                  style: 'destructive',
                                  onPress: async () => {
                                    try {
                                      await api.post(`/cursos/${cursoSeleccionadoDetalles.id}/desincribir`, {
                                        estudiante_id: estudiante.id,
                                      })
                                      Alert.alert('Éxito', 'Estudiante removido del curso')
                                      cargarEstudiantesCursoDetalles(cursoSeleccionadoDetalles.id)
                                    } catch (error) {
                                      Alert.alert('Error', 'No se pudo eliminar la inscripción')
                                    }
                                  },
                                },
                              ]
                            )
                          }}
                        >
                          <Text style={{ color: '#e74c3c', fontWeight: '600' }}>✕</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={editandoCurso} transparent animationType="slide" onRequestClose={() => setEditandoCurso(false)}>
        <View style={styles.modalOverlay}>
          <ScrollView style={[styles.modalContent, { paddingBottom: insets.bottom + 40 }]} contentContainerStyle={{ paddingBottom: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.modalTitulo}>Editar Curso</Text>
              <TouchableOpacity onPress={() => setEditandoCurso(false)}>
                <Text style={{ fontSize: 24, color: '#7f8c8d' }}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.subTitle}>Información General</Text>

            <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 6, marginTop: 12 }}>Nombre del Curso *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: Programación Avanzada"
              value={datosEditarCurso?.nombre}
              onChangeText={(text) => setDatosEditarCurso({ ...datosEditarCurso, nombre: text })}
              placeholderTextColor="#999"
            />

            <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 6, marginTop: 12 }}>Descripción</Text>
            <TextInput
              style={[styles.input, { height: 80 }]}
              placeholder="Describe el contenido y objetivos del curso..."
              value={datosEditarCurso?.descripcion}
              onChangeText={(text) => setDatosEditarCurso({ ...datosEditarCurso, descripcion: text })}
              placeholderTextColor="#999"
              multiline
              textAlignVertical="top"
            />

            <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 6, marginTop: 12 }}>Duración (horas) *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: 40"
              value={datosEditarCurso?.duracion_horas}
              onChangeText={(text) => setDatosEditarCurso({ ...datosEditarCurso, duracion_horas: text })}
              keyboardType="numeric"
              placeholderTextColor="#999"
            />

            <View style={{ marginTop: 16, marginBottom: 12 }}>
              <Text style={styles.subTitle}>Profesor *</Text>
              <TouchableOpacity
                style={[styles.input, { paddingVertical: 12, justifyContent: 'center', backgroundColor: '#f5f5f5' }]}
                onPress={() => setMostrarSelectorProfesor(true)}
              >
                <Text style={{ color: datosEditarCurso?.profesor_id ? '#1a1a1a' : '#999' }}>
                  {datosEditarCurso?.profesor_id 
                    ? profesores.find(p => p.id === datosEditarCurso?.profesor_id)?.name 
                    : 'Seleccionar profesor'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={{ marginTop: 16 }}>
              <Text style={styles.subTitle}>Horarios *</Text>
              {datosEditarCurso?.horarios?.map((horario: any, index: number) => (
                <View key={index} style={styles.horarioCard}>
                  <View style={styles.diaContainer}>
                    <Text style={styles.smallLabel}>Día</Text>
                    <DayPicker
                      selectedDay={horario.dia}
                      onSelectDay={(dia) => updateHorarioEdicion(index, 'dia', dia)}
                    />
                  </View>
                  <View style={styles.horaContainer}>
                    <View style={styles.diaContainer}>
                      <Text style={styles.smallLabel}>Inicio</Text>
                      <TextInput
                        style={styles.smallInput}
                        value={horario.hora_inicio}
                        onChangeText={(text) => updateHorarioEdicion(index, 'hora_inicio', text)}
                        placeholder="14:00"
                      />
                    </View>
                    <View style={styles.diaContainer}>
                      <Text style={styles.smallLabel}>Fin</Text>
                      <TextInput
                        style={styles.smallInput}
                        value={horario.hora_fin}
                        onChangeText={(text) => updateHorarioEdicion(index, 'hora_fin', text)}
                        placeholder="16:00"
                      />
                    </View>
                  </View>
                  {datosEditarCurso.horarios.length > 1 && (
                    <TouchableOpacity
                      style={styles.removeHorarioBtn}
                      onPress={() => eliminarHorarioEdicion(index)}
                    >
                      <Text style={styles.removeHorarioText}>✕ Eliminar</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))}
              <TouchableOpacity style={styles.addHorarioBtn} onPress={agregarHorarioEdicion}>
                <Text style={styles.addHorarioText}>+ Agregar Horario</Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.modalButtons, { marginTop: 20, marginBottom: 20 }]}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setEditandoCurso(false)}
                disabled={loadingCourse}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveButton, loadingCourse && { opacity: 0.6 }]}
                onPress={handleEditarCurso}
                disabled={loadingCourse}
              >
                <Text style={styles.saveButtonText}>
                  {loadingCourse ? 'Guardando...' : 'Guardar Cambios'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={mostrarInscripcionManualAdmin} transparent animationType="fade" onRequestClose={() => setMostrarInscripcionManualAdmin(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
          <View style={[styles.modalContent, { marginTop: 0, maxHeight: '95%', paddingBottom: insets.bottom + 20 }]}>
            <TouchableOpacity
              style={{ alignSelf: 'flex-end', padding: 10 }}
              onPress={() => {
                setMostrarInscripcionManualAdmin(false)
                setDatosNuevoEstudianteAdmin({
                  nombre: '',
                  apellidos: '',
                  email: '',
                  telefono: '',
                  fecha_nacimiento: '',
                  sexo: '',
                  nacionalidad: '',
                  tipo_documento: '',
                  cedula: '',
                  canton: '',
                  parroquia: '',
                  barrio: '',
                  direccion: '',
                  correo: '',
                })
              }}
            >
              <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#155BB4' }}>✕</Text>
            </TouchableOpacity>

            <ScrollView style={{ flex: 1, maxHeight: '85%' }} showsVerticalScrollIndicator={true}>
              <Text style={styles.modalTitle}>Inscribir Nuevo Estudiante</Text>

              <Text style={{ fontSize: 14, fontWeight: '600', marginTop: 16, marginBottom: 12, color: '#155BB4' }}> Información Personal</Text>

              <View style={{ marginBottom: 12 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 6 }}>Nombre *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ej: Juan"
                  value={datosNuevoEstudianteAdmin.nombre}
                  onChangeText={(text) => setDatosNuevoEstudianteAdmin({ ...datosNuevoEstudianteAdmin, nombre: text })}
                  placeholderTextColor="#95a5a6"
                />
              </View>

              <View style={{ marginBottom: 12 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 6 }}>Apellidos *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ej: Pérez García"
                  value={datosNuevoEstudianteAdmin.apellidos}
                  onChangeText={(text) => setDatosNuevoEstudianteAdmin({ ...datosNuevoEstudianteAdmin, apellidos: text })}
                  placeholderTextColor="#95a5a6"
                />
              </View>

              <View style={{ marginBottom: 12 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 6 }}>Fecha de Nacimiento *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="DD/MM/YYYY (Ej: 15/05/1990)"
                  value={datosNuevoEstudianteAdmin.fecha_nacimiento}
                  onChangeText={(text) => {
                    let formatted = text.replace(/\D/g, '')
                    if (formatted.length >= 2) {
                      formatted = formatted.slice(0, 2) + '/' + formatted.slice(2)
                    }
                    if (formatted.length >= 5) {
                      formatted = formatted.slice(0, 5) + '/' + formatted.slice(5, 9)
                    }
                    if (formatted.length > 10) {
                      formatted = formatted.slice(0, 10)
                    }
                    setDatosNuevoEstudianteAdmin({ ...datosNuevoEstudianteAdmin, fecha_nacimiento: formatted })
                  }}
                  placeholderTextColor="#95a5a6"
                  keyboardType="numeric"
                  maxLength={10}
                />
              </View>

              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 6 }}>Sexo *</Text>
                  <TouchableOpacity
                    style={[styles.input, { paddingVertical: 12, justifyContent: 'center', backgroundColor: '#f9fbfc' }]}
                    onPress={() => setMostrarSelectorSexo(true)}
                  >
                    <Text style={{ color: datosNuevoEstudianteAdmin.sexo ? '#155BB4' : '#95a5a6', fontSize: 14 }}>
                      {datosNuevoEstudianteAdmin.sexo || 'Seleccionar sexo'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, color: '#155BB4', marginBottom: 4 }}>Nacionalidad *</Text>
                  <TextInput
                    style={[styles.input, { marginBottom: 0 }]}
                    placeholder="Ecuatoriana"
                    value={datosNuevoEstudianteAdmin.nacionalidad}
                    onChangeText={(text) => setDatosNuevoEstudianteAdmin({ ...datosNuevoEstudianteAdmin, nacionalidad: text })}
                    placeholderTextColor="#95a5a6"
                  />
                </View>
              </View>

              <Text style={{ fontSize: 14, fontWeight: '600', marginTop: 16, marginBottom: 8, color: '#155BB4' }}>Documentación</Text>

              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 6 }}>Tipo de Documento *</Text>
                  <TouchableOpacity
                    style={[styles.input, { paddingVertical: 12, justifyContent: 'center', marginBottom: 0, backgroundColor: '#f9fbfc' }]}
                    onPress={() => setMostrarSelectorTipoDoc(true)}
                  >
                    <Text style={{ color: datosNuevoEstudianteAdmin.tipo_documento ? '#155BB4' : '#95a5a6', fontSize: 14 }}>
                      {datosNuevoEstudianteAdmin.tipo_documento || 'Seleccionar tipo de documento'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 6 }}>Documento *</Text>
                  <TextInput
                    style={[styles.input, { marginBottom: 0 }]}
                    placeholder={datosNuevoEstudianteAdmin.tipo_documento === 'cedula' ? '10 digitos' : '13 digitos'}
                    value={datosNuevoEstudianteAdmin.cedula}
                    onChangeText={(text) => {
                      const soloDigitos = text.replace(/\D/g, '')
                      const maxLongitud = datosNuevoEstudianteAdmin.tipo_documento === 'cedula' ? 10 : 13
                      setDatosNuevoEstudianteAdmin({ ...datosNuevoEstudianteAdmin, cedula: soloDigitos.slice(0, maxLongitud) })
                    }}
                    placeholderTextColor="#95a5a6"
                    keyboardType="numeric"
                    maxLength={datosNuevoEstudianteAdmin.tipo_documento === 'cedula' ? 10 : 13}
                  />
                </View>
              </View>

              <Text style={{ fontSize: 14, fontWeight: '600', marginTop: 16, marginBottom: 12, color: '#155BB4' }}> Contacto</Text>

              <View style={{ marginBottom: 12 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 6 }}>Correo *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ej: juan@example.com"
                  value={datosNuevoEstudianteAdmin.correo}
                  onChangeText={(text) => setDatosNuevoEstudianteAdmin({ ...datosNuevoEstudianteAdmin, correo: text })}
                  placeholderTextColor="#95a5a6"
                  keyboardType="email-address"
                />
              </View>

              <View style={{ marginBottom: 12 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 6 }}>Teléfono *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ej: 0912345678"
                  value={datosNuevoEstudianteAdmin.telefono}
                  onChangeText={(text) => {
                    const soloDigitos = text.replace(/\D/g, '')
                    setDatosNuevoEstudianteAdmin({ ...datosNuevoEstudianteAdmin, telefono: soloDigitos.slice(0, 10) })
                  }}
                  placeholderTextColor="#95a5a6"
                  keyboardType="phone-pad"
                  maxLength={10}
                />
              </View>

              {/* Sección: Ubicación */}
              <Text style={{ fontSize: 14, fontWeight: '600', marginTop: 16, marginBottom: 12, color: '#155BB4' }}> Ubicación</Text>

              <View style={{ marginBottom: 12 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 6 }}>Cantón *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ej: Pichincha"
                  value={datosNuevoEstudianteAdmin.canton}
                  onChangeText={(text) => setDatosNuevoEstudianteAdmin({ ...datosNuevoEstudianteAdmin, canton: text })}
                  placeholderTextColor="#95a5a6"
                />
              </View>

              <View style={{ marginBottom: 12 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 6 }}>Parroquia *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ej: Cumbayá"
                  value={datosNuevoEstudianteAdmin.parroquia}
                  onChangeText={(text) => setDatosNuevoEstudianteAdmin({ ...datosNuevoEstudianteAdmin, parroquia: text })}
                  placeholderTextColor="#95a5a6"
                />
              </View>

              <View style={{ marginBottom: 12 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 6 }}>Barrio *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ej: Centro"
                  value={datosNuevoEstudianteAdmin.barrio}
                  onChangeText={(text) => setDatosNuevoEstudianteAdmin({ ...datosNuevoEstudianteAdmin, barrio: text })}
                  placeholderTextColor="#95a5a6"
                />
              </View>

              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 6 }}>Dirección Completa *</Text>
                <TextInput
                  style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                  placeholder="Ej: Calle Principal 123, Apto 4B"
                  value={datosNuevoEstudianteAdmin.direccion}
                  onChangeText={(text) => setDatosNuevoEstudianteAdmin({ ...datosNuevoEstudianteAdmin, direccion: text })}
                  placeholderTextColor="#95a5a6"
                  multiline
                />
              </View>

            </ScrollView>

            <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
              <TouchableOpacity
                style={[styles.botonCancelar, { flex: 1 }]}
                onPress={() => {
                  setMostrarInscripcionManualAdmin(false)
                  setDatosNuevoEstudianteAdmin({
                    nombre: '',
                    apellidos: '',
                    correo: '',
                    telefono: '',
                    fecha_nacimiento: '',
                    sexo: '',
                    nacionalidad: '',
                    tipo_documento: '',
                    cedula: '',
                    canton: '',
                    parroquia: '',
                    barrio: '',
                    direccion: '',
                  })
                }}
                disabled={inscribiendoAdmin}
              >
                <Text style={styles.botonCancelarTexto}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.botonGuardar, inscribiendoAdmin && styles.botonGuardarDeshabilitado, { flex: 1 }]}
                onPress={inscribirEstudianteManualAdmin}
                disabled={inscribiendoAdmin}
              >
                <Text style={styles.botonGuardarTexto}>
                  {inscribiendoAdmin ? 'Inscribiendo...' : 'Inscribir'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Registrar Asistencia - Admin */}
      <Modal visible={modalAsistencia} transparent animationType="fade" onRequestClose={() => setModalAsistencia(false)}>
        <View style={[styles.modalOverlay, { backgroundColor: 'rgba(0, 0, 0, 0.5)' }]}>
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20, maxHeight: '90%' }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <View>
                <Text style={styles.modalTitulo}>Registrar Asistencia</Text>
                <Text style={{ fontSize: 12, color: '#7f8c8d', marginTop: 4 }}>
                  {fechaAsistencia.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setModalAsistencia(false)}>
                <Text style={{ fontSize: 24, color: '#7f8c8d' }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {asistenciasData.length > 0 && (
                <View style={[styles.infoCard, { backgroundColor: '#e8f5e9', borderLeftColor: '#4caf50' }]}>
                  <Text style={[styles.label, { color: '#2e7d32' }]}>Resumen del Día</Text>
                  <Text style={[styles.valor, { color: '#2e7d32', marginTop: 8 }]}>
                    ✓ Presentes: {Object.values(asistenciasGuardadas).filter(Boolean).length}
                  </Text>
                  <Text style={[styles.valor, { color: '#c62828' }]}>
                    ✕ Ausentes: {asistenciasData.length - Object.values(asistenciasGuardadas).filter(Boolean).length}
                  </Text>
                  <Text style={[styles.valor, { color: '#1976d2', marginTop: 8 }]}>
                    Total: {asistenciasData.length}
                  </Text>
                </View>
              )}

              {cargandoAsistencia ? (
                <ActivityIndicator size="large" color="#155BB4" style={{ marginTop: 20 }} />
              ) : asistenciasData.length === 0 ? (
                <View style={styles.listPlaceholder}>
                  <Text style={styles.placeholderText}>No hay estudiantes inscritos</Text>
                </View>
              ) : (
                <View style={{ marginTop: 12 }}>
                  {asistenciasData.map((estudiante: any) => (
                    <View key={estudiante.estudiante_id} style={[styles.estudianteCard, { flexDirection: 'column', alignItems: 'flex-start' }]}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.estudianteName}>{estudiante.nombre}</Text>
                          <Text style={styles.estudianteDetail}>Cédula: {estudiante.cedula}</Text>
                        </View>
                        <TouchableOpacity
                          style={[
                            styles.checkbox,
                            asistenciasGuardadas[estudiante.estudiante_id] && styles.checkboxActive
                          ]}
                          onPress={() => {
                            setAsistenciasGuardadas({
                              ...asistenciasGuardadas,
                              [estudiante.estudiante_id]: !asistenciasGuardadas[estudiante.estudiante_id]
                            })
                          }}
                        >
                          {asistenciasGuardadas[estudiante.estudiante_id] && (
                            <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 18 }}>✓</Text>
                          )}
                        </TouchableOpacity>
                      </View>

                      <TextInput
                        style={[styles.input, { marginTop: 8, width: '100%' }]}
                        placeholder="Nota (opcional)"
                        value={notasAsistencia[estudiante.estudiante_id] || ''}
                        onChangeText={(text) => {
                          setNotasAsistencia({
                            ...notasAsistencia,
                            [estudiante.estudiante_id]: text
                          })
                        }}
                        placeholderTextColor="#95a5a6"
                      />
                    </View>
                  ))}
                </View>
              )}

              {/* Botones de Acción */}
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                <TouchableOpacity
                  style={[styles.botonCancelar, { flex: 1 }]}
                  onPress={() => setModalAsistencia(false)}
                >
                  <Text style={styles.botonCancelarTexto}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.botonGuardar, cargandoAsistencia && styles.botonGuardarDeshabilitado, { flex: 1 }]}
                  onPress={guardarAsistenciaAdmin}
                  disabled={cargandoAsistencia}
                >
                  <Text style={styles.botonGuardarTexto}>
                    {cargandoAsistencia ? '' : tieneConexion ? ' Guardar' : ' Guardar Local'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={modalHistorialAsistencia} transparent animationType="slide" onRequestClose={() => setModalHistorialAsistencia(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20, maxHeight: '95%' }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.modalTitulo}>Historial de Asistencia</Text>
              <TouchableOpacity onPress={() => setModalHistorialAsistencia(false)}>
                <Text style={{ fontSize: 24, color: '#7f8c8d' }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              

              {cargandoAsistencia ? (
                <ActivityIndicator size="large" color="#155BB4" style={{ marginTop: 20 }} />
              ) : historialFiltrado.length === 0 ? (
                <View style={styles.listPlaceholder}>
                  <Text style={styles.placeholderText}>No hay registros que coincidan con los filtros</Text>
                </View>
              ) : (
                <View>
                  {historialAgrupado.map((registro: any, idx: number) => (
                    <TouchableOpacity 
                      key={idx}
                      onPress={() => {
                        // Transformar el registro para asegurar que tenga 'estudiantes' y 'fecha_formateada'
                        const registroTransformado = {
                          ...registro,
                          fecha_formateada: new Date(registro.fecha).toLocaleDateString('es-ES', { 
                            weekday: 'long', 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric' 
                          }),
                          estudiantes: (registro.estudiantes || []).length > 0 
                            ? registro.estudiantes 
                            : (registro.registros || []).map((reg: any) => ({
                                nombre: reg.estudiante_nombre,
                                cedula: reg.estudiante_cedula,
                                presente: reg.presente,
                                nota: reg.nota
                              }))
                        }
                        setRegistroSeleccionadoDetalles(registroTransformado)
                        setModalDetallesHistorial(true)
                      }}
                      style={[styles.infoCard, { backgroundColor: '#fff', borderLeftWidth: 4, borderLeftColor: '#155BB4' }]}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.label, { fontSize: 14, fontWeight: '700', color: '#155BB4' }]}>
                            📅 {registro.fecha}
                          </Text>
                          <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
                            <View style={{ alignItems: 'center' }}>
                              <Text style={{ color: '#2e7d32', fontWeight: 'bold', fontSize: 16 }}>{registro.presentes}</Text>
                              <Text style={{ color: '#2e7d32', fontSize: 11, fontWeight: '600' }}>Presentes</Text>
                            </View>
                            <View style={{ alignItems: 'center' }}>
                              <Text style={{ color: '#c62828', fontWeight: 'bold', fontSize: 16 }}>{registro.ausentes}</Text>
                              <Text style={{ color: '#c62828', fontSize: 11, fontWeight: '600' }}>Ausentes</Text>
                            </View>
                            <View style={{ alignItems: 'center' }}>
                              <Text style={{ color: '#1565c0', fontWeight: 'bold', fontSize: 16 }}>{registro.total}</Text>
                              <Text style={{ color: '#1565c0', fontSize: 11, fontWeight: '600' }}>Total</Text>
                            </View>
                          </View>
                        </View>
                        <Text style={{ fontSize: 20, color: '#155BB4' }}>›</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={modalDetallesHistorial} transparent animationType="slide" onRequestClose={() => setModalDetallesHistorial(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20, maxHeight: '95%' }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.modalTitulo}>Detalles de Asistencia</Text>
              <TouchableOpacity onPress={() => setModalDetallesHistorial(false)}>
                <Text style={{ fontSize: 24, color: '#7f8c8d' }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {registroSeleccionadoDetalles && (
                <>
                  <Text style={[styles.label, { fontSize: 14, fontWeight: '700', marginBottom: 8 }]}>
                    {registroSeleccionadoDetalles.fecha_formateada}
                  </Text>

                  {/* Resumen del Día */}
                  <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
                    <View style={{ flex: 1, backgroundColor: '#c8e6c9', padding: 8, borderRadius: 6, alignItems: 'center' }}>
                      <Text style={{ color: '#2e7d32', fontWeight: '600', fontSize: 12 }}>Presentes</Text>
                      <Text style={{ color: '#2e7d32', fontWeight: 'bold', fontSize: 18 }}>{registroSeleccionadoDetalles.presentes}</Text>
                    </View>
                    <View style={{ flex: 1, backgroundColor: '#ffcdd2', padding: 8, borderRadius: 6, alignItems: 'center' }}>
                      <Text style={{ color: '#c62828', fontWeight: '600', fontSize: 12 }}>Ausentes</Text>
                      <Text style={{ color: '#c62828', fontWeight: 'bold', fontSize: 18 }}>{registroSeleccionadoDetalles.ausentes}</Text>
                    </View>
                    <View style={{ flex: 1, backgroundColor: '#bbdefb', padding: 8, borderRadius: 6, alignItems: 'center' }}>
                      <Text style={{ color: '#1565c0', fontWeight: '600', fontSize: 12 }}>Total</Text>
                      <Text style={{ color: '#1565c0', fontWeight: 'bold', fontSize: 18 }}>{registroSeleccionadoDetalles.total}</Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[styles.botonSecundario, { marginBottom: 16 }]}
                    onPress={() => {
                      setRegistroSeleccionadoDescarga(registroSeleccionadoDetalles)
                      setModalDescargarAsistencia(true)
                    }}
                  >
                    <Text style={styles.botonSecundarioTexto}>Descargar Asistencia</Text>
                  </TouchableOpacity>

                  {/* Lista de Estudiantes */}
                  <Text style={[styles.label, { marginBottom: 8 }]}>Estudiantes</Text>
                  {registroSeleccionadoDetalles.estudiantes.map((est: any, eidx: number) => (
                    <View key={eidx} style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#ddd' }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.estudianteName, { fontSize: 13 }]}>{est.nombre}</Text>
                          <Text style={[styles.estudianteDetail, { fontSize: 11 }]}>Cédula: {est.cedula}</Text>
                        </View>
                        <View style={{ alignItems: 'center' }}>
                          <Text style={{
                            color: est.presente ? '#2e7d32' : '#c62828',
                            fontWeight: '600',
                            fontSize: 14
                          }}>
                            {est.presente ? '✓' : '✕'}
                          </Text>
                          {est.nota && (
                            <Text style={{ fontSize: 10, color: '#7f8c8d', marginTop: 2 }}>
                              Nota: {est.nota}
                            </Text>
                          )}
                        </View>
                      </View>
                    </View>
                  ))}
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={modalDescargarAsistencia} transparent animationType="fade" onRequestClose={() => setModalDescargarAsistencia(false)}>
        <View style={[styles.modalOverlay, { justifyContent: 'center', alignItems: 'center' }]}>
          <View style={[styles.infoCard, { width: '85%', paddingVertical: 20, borderRadius: 10, paddingHorizontal: 20, position: 'relative', maxHeight: '70%' }]}>
            <TouchableOpacity
              style={{ position: 'absolute', top: 10, right: 10, zIndex: 10, padding: 8 }}
              onPress={() => setModalDescargarAsistencia(false)}
            >
              <Text style={{ fontSize: 32, fontWeight: 'bold', color: '#155BB4' }}>✕</Text>
            </TouchableOpacity>

            <Text style={[styles.modalTitulo, { marginBottom: 12, marginTop: 4, textAlign: 'center', paddingRight: 40 }]}>
              Descargar Asistencia
            </Text>

            {registroSeleccionadoDescarga && (
              <Text style={[styles.label, { textAlign: 'center', marginBottom: 16, color: '#155BB4', fontSize: 14 }]}>
                {new Date(registroSeleccionadoDescarga.fecha).toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </Text>
            )}

            <TouchableOpacity
              style={[styles.botonSecundario, { marginBottom: 10, backgroundColor: '#2e7d32' }]}
              onPress={() => {
                if (registroSeleccionadoDescarga) {
                  descargarAsistenciaExcelAdmin(registroSeleccionadoDescarga)
                  setModalDescargarAsistencia(false)
                }
              }}
              disabled={cargandoAsistencia}
            >
              <Text style={styles.botonSecundarioTexto}>
                {cargandoAsistencia ? 'Descargando...' : ' Descargar como Excel'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.botonSecundario, { marginBottom: 10 }]}
              onPress={() => {
                if (registroSeleccionadoDescarga) {
                  descargarAsistenciaPDFAdmin(registroSeleccionadoDescarga)
                  setModalDescargarAsistencia(false)
                }
              }}
              disabled={cargandoAsistencia}
            >
              <Text style={styles.botonSecundarioTexto}>
                {cargandoAsistencia ? 'Descargando...' : ' Descargar como PDF'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.botonCancelar, { marginBottom: 2 }]}
              onPress={() => setModalDescargarAsistencia(false)}
            >
              <Text style={styles.botonCancelarTexto}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={mostrarSelectorSexo} transparent animationType="fade" onRequestClose={() => setMostrarSelectorSexo(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
          <View style={[styles.modalContent, { paddingBottom: 20, maxHeight: '80%' }]}>
            <Text style={styles.modalTitle}>Seleccionar Sexo</Text>
            
            <View style={{ gap: 10, marginBottom: 16 }}>
              {['Masculino', 'Femenino', 'Otro'].map((sexo) => (
                <TouchableOpacity
                  key={sexo}
                  style={[
                    styles.primaryButton,
                    { backgroundColor: '#155BB4' },
                    datosNuevoEstudianteAdmin.sexo === sexo && { backgroundColor: '#0d3a70' }
                  ]}
                  onPress={() => {
                    setDatosNuevoEstudianteAdmin({ ...datosNuevoEstudianteAdmin, sexo })
                    setMostrarSelectorSexo(false)
                  }}
                >
                  <Text style={styles.primaryButtonText}>{sexo}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.primaryButton, { marginTop: 0, backgroundColor: '#95a5a6' }]}
              onPress={() => setMostrarSelectorSexo(false)}
            >
              <Text style={styles.primaryButtonText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={mostrarSelectorTipoDoc} transparent animationType="fade" onRequestClose={() => setMostrarSelectorTipoDoc(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
          <View style={[styles.modalContent, { paddingBottom: 20, maxHeight: '80%' }]}>
            <Text style={styles.modalTitle}>Seleccionar Tipo de Documento</Text>
            
            <View style={{ gap: 10, marginBottom: 16 }}>
              {['cedula', 'ruc'].map((tipo) => {
                const tipoDisplay = tipo === 'cedula' ? 'CEDULA (10 digitos)' : 'RUC (13 digitos)'
                return (
                  <TouchableOpacity
                    key={tipo}
                    style={[
                      styles.primaryButton,
                      { backgroundColor: '#155BB4' },
                      datosNuevoEstudianteAdmin.tipo_documento === tipo && { backgroundColor: '#0d3a70' }
                    ]}
                    onPress={() => {
                      setDatosNuevoEstudianteAdmin({ ...datosNuevoEstudianteAdmin, tipo_documento: tipo, cedula: '' })
                      setMostrarSelectorTipoDoc(false)
                    }}
                  >
                    <Text style={styles.primaryButtonText}>{tipoDisplay}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>

            <TouchableOpacity
              style={[styles.primaryButton, { marginTop: 0, backgroundColor: '#95a5a6' }]}
              onPress={() => setMostrarSelectorTipoDoc(false)}
            >
              <Text style={styles.primaryButtonText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={mostrarCambiarProfesor} transparent animationType="fade" onRequestClose={() => setMostrarCambiarProfesor(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
          <View style={[styles.modalContent, { marginTop: 0, maxHeight: '80%' }]}>
            <TouchableOpacity
              style={{ alignSelf: 'flex-end', padding: 10 }}
              onPress={() => setMostrarCambiarProfesor(false)}
            >
              <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#155BB4' }}>✕</Text>
            </TouchableOpacity>

            <Text style={styles.modalTitle}>Cambiar Profesor del Curso</Text>
            <Text style={{ fontSize: 12, color: '#666', marginBottom: 12 }}>
              Profesor actual: <Text style={{ fontWeight: 'bold' }}>{cursoSeleccionadoDetalles?.profesor?.name}</Text>
            </Text>

            <ScrollView style={{ maxHeight: 300 }}>
              {profesoresLoading ? (
                <ActivityIndicator size="large" color="#155BB4" />
              ) : profesores.length === 0 ? (
                <Text style={{ textAlign: 'center', color: '#999' }}>No hay profesores disponibles</Text>
              ) : (
                profesores.map((profesor: any) => (
                  <TouchableOpacity
                    key={profesor.id}
                    style={[
                      styles.listItem,
                      nuevoProfesorSeleccionado?.id === profesor.id && { backgroundColor: '#e3f2fd' }
                    ]}
                    onPress={() => setNuevoProfesorSeleccionado(profesor)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: '600', color: '#1a1a1a' }}>{profesor.name}</Text>
                      <Text style={{ fontSize: 12, color: '#666' }}>{profesor.email}</Text>
                    </View>
                    {nuevoProfesorSeleccionado?.id === profesor.id && (
                      <Text style={{ fontSize: 18, color: '#155BB4' }}>✓</Text>
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>

            <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
              <TouchableOpacity
                style={[styles.botonCancelar, { flex: 1 }]}
                onPress={() => {
                  setMostrarCambiarProfesor(false)
                  setNuevoProfesorSeleccionado(null)
                }}
                disabled={cambiantdoProfesor}
              >
                <Text style={styles.botonCancelarTexto}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.botonGuardar, cambiantdoProfesor && styles.botonGuardarDeshabilitado, { flex: 1 }]}
                onPress={() => {
                  if (nuevoProfesorSeleccionado) {
                    cambiarProfesorCurso(nuevoProfesorSeleccionado.id)
                  }
                }}
                disabled={!nuevoProfesorSeleccionado || cambiantdoProfesor}
              >
                <Text style={styles.botonGuardarTexto}>
                  {cambiantdoProfesor ? 'Actualizando...' : 'Confirmar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={mostrarSelectorProfesor} transparent animationType="fade" onRequestClose={() => setMostrarSelectorProfesor(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
          <View style={[styles.modalContent, { marginTop: 0, maxHeight: '80%' }]}>
            <TouchableOpacity
              style={{ alignSelf: 'flex-end', padding: 10 }}
              onPress={() => setMostrarSelectorProfesor(false)}
            >
              <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#155BB4' }}>✕</Text>
            </TouchableOpacity>

            <Text style={styles.modalTitle}>Seleccionar Profesor</Text>
            <Text style={{ fontSize: 12, color: '#666', marginBottom: 12 }}>
              Profesor actual: <Text style={{ fontWeight: 'bold' }}>
                {profesores.find(p => p.id === datosEditarCurso?.profesor_id)?.name || 'Sin profesor'}
              </Text>
            </Text>

            <ScrollView style={{ maxHeight: 300 }}>
              {profesoresLoading ? (
                <ActivityIndicator size="large" color="#155BB4" />
              ) : profesores.length === 0 ? (
                <Text style={{ textAlign: 'center', color: '#999' }}>No hay profesores disponibles</Text>
              ) : (
                profesores.map((profesor: any) => (
                  <TouchableOpacity
                    key={profesor.id}
                    style={[
                      styles.listItem,
                      datosEditarCurso?.profesor_id === profesor.id && { backgroundColor: '#e3f2fd' }
                    ]}
                    onPress={() => {
                      setDatosEditarCurso({ ...datosEditarCurso, profesor_id: profesor.id })
                      setMostrarSelectorProfesor(false)
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: '600', color: '#1a1a1a' }}>{profesor.name}</Text>
                      <Text style={{ fontSize: 12, color: '#666' }}>{profesor.email}</Text>
                    </View>
                    {datosEditarCurso?.profesor_id === profesor.id && (
                      <Text style={{ fontSize: 18, color: '#155BB4' }}>✓</Text>
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>

            <TouchableOpacity
              style={[styles.botonGuardar, { marginTop: 16 }]}
              onPress={() => setMostrarSelectorProfesor(false)}
            >
              <Text style={styles.botonGuardarTexto}>Confirmar Selección</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={mostrarBuscadorAvanzado} transparent animationType="slide" onRequestClose={() => setMostrarBuscadorAvanzado(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20, maxHeight: '95%' }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.modalTitulo}>Búsqueda de Cursos</Text>
              <TouchableOpacity onPress={() => setMostrarBuscadorAvanzado(false)}>
                <Text style={{ fontSize: 24, color: '#7f8c8d' }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 8, marginTop: 12 }}>Filtros de Búsqueda</Text>

              <TextInput
                style={styles.input}
                placeholder="Nombre del curso"
                value={filtrosBuscador.nombre}
                onChangeText={(text) => setFiltrosBuscador({ ...filtrosBuscador, nombre: text })}
                placeholderTextColor="#95a5a6"
              />

              <TextInput
                style={styles.input}
                placeholder="Nombre del profesor"
                value={filtrosBuscador.profesor}
                onChangeText={(text) => setFiltrosBuscador({ ...filtrosBuscador, profesor: text })}
                placeholderTextColor="#95a5a6"
              />

              <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 8, marginTop: 12 }}>Día de clase</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                {['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((dia) => (
                  <TouchableOpacity
                    key={dia}
                    style={[
                      styles.filtroButton,
                      filtrosBuscador.dia === dia && styles.filtroButtonActive,
                      { flex: 0.45 }
                    ]}
                    onPress={() => setFiltrosBuscador({ ...filtrosBuscador, dia: filtrosBuscador.dia === dia ? '' : dia })}
                  >
                    <Text style={[
                      styles.filtroButtonText,
                      filtrosBuscador.dia === dia && styles.filtroButtonTextActive
                    ]}>
                      {dia}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={{ fontSize: 12, fontWeight: '600', color: '#155BB4', marginBottom: 8 }}>Duración (horas)</Text>
              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  placeholder="Mín"
                  value={filtrosBuscador.duracion_min}
                  onChangeText={(text) => setFiltrosBuscador({ ...filtrosBuscador, duracion_min: text })}
                  placeholderTextColor="#95a5a6"
                  keyboardType="numeric"
                />
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  placeholder="Máx"
                  value={filtrosBuscador.duracion_max}
                  onChangeText={(text) => setFiltrosBuscador({ ...filtrosBuscador, duracion_max: text })}
                  placeholderTextColor="#95a5a6"
                  keyboardType="numeric"
                />
              </View>

              <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
                <TouchableOpacity
                  style={[styles.botonCancelar, { flex: 1 }]}
                  onPress={() => {
                    setMostrarBuscadorAvanzado(false)
                    setFiltrosBuscador({
                      nombre: '',
                      especialidad: '',
                      dia: '',
                      profesor: '',
                      duracion_min: '',
                      duracion_max: '',
                      estado: 'todos'
                    })
                    setBusquedaCursos('')
                    setFiltroAvanzadoCursos({ 
                      profesor: '', 
                      estado: 'activo',
                      dia: '',
                      duracion_min: '',
                      duracion_max: '',
                    })
                  }}
                >
                  <Text style={styles.botonCancelarTexto}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.botonGuardar, { flex: 1 }]}
                  onPress={() => {
                    
                    setFiltroAvanzadoCursos({
                      profesor: filtrosBuscador.profesor || '',
                      estado: filtroAvanzadoCursos.estado, 
                      dia: filtrosBuscador.dia || '',
                      duracion_min: filtrosBuscador.duracion_min || '',
                      duracion_max: filtrosBuscador.duracion_max || '',
                    })
                    setBusquedaCursos(filtrosBuscador.nombre || '')
                    
                    setMostrarBuscadorAvanzado(false)
                  }}
                >
                  <Text style={styles.botonGuardarTexto}>Buscar</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={false} transparent animationType="slide" onRequestClose={() => setMostrarDetalleReporte(false)}>
        <View style={styles.modalOverlay}>
          <ScrollView style={[styles.modalContent, { paddingBottom: insets.bottom + 40 }]} contentContainerStyle={{ paddingBottom: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.modalTitulo}>{reporteSeleccionado?.titulo}</Text>
              <TouchableOpacity onPress={() => setMostrarDetalleReporte(false)}>
                <Text style={{ fontSize: 24, color: '#7f8c8d' }}>✕</Text>
              </TouchableOpacity>
            </View>

            {reporteSeleccionado?.tipo === 'curso_detalle' && reporteSeleccionado?.datos && (
              <View>
                <View style={{ backgroundColor: '#f0f8ff', padding: 16, borderRadius: 10, marginBottom: 16 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                    <View>
                      <Text style={{ fontSize: 12, color: '#666', fontWeight: '600' }}>Asistencias Totales</Text>
                      <Text style={{ fontSize: 24, fontWeight: '700', color: '#155BB4', marginTop: 4 }}>{reporteSeleccionado.datos.total}</Text>
                    </View>
                    <View>
                      <Text style={{ fontSize: 12, color: '#666', fontWeight: '600' }}>Porcentaje</Text>
                      <Text style={{ fontSize: 24, fontWeight: '700', color: reporteSeleccionado.datos.porcentaje >= 75 ? '#4caf50' : '#ff9800', marginTop: 4 }}>
                        {reporteSeleccionado.datos.porcentaje}%
                      </Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <View style={{ flex: 1, backgroundColor: '#c8e6c9', padding: 10, borderRadius: 6 }}>
                      <Text style={{ fontSize: 11, color: '#2e7d32', fontWeight: '600' }}>Presentes</Text>
                      <Text style={{ fontSize: 20, fontWeight: '700', color: '#2e7d32', marginTop: 4 }}>{reporteSeleccionado.datos.presente}</Text>
                    </View>
                    <View style={{ flex: 1, backgroundColor: '#ffcccc', padding: 10, borderRadius: 6 }}>
                      <Text style={{ fontSize: 11, color: '#c62828', fontWeight: '600' }}>Ausentes</Text>
                      <Text style={{ fontSize: 20, fontWeight: '700', color: '#c62828', marginTop: 4 }}>{reporteSeleccionado.datos.ausente}</Text>
                    </View>
                  </View>
                </View>
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#2c3e50', marginBottom: 8 }}>Estadísticas</Text>
                <View style={{ backgroundColor: '#fff', padding: 12, borderRadius: 8, borderLeftWidth: 4, borderLeftColor: '#155BB4' }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                    <Text style={{ color: '#666' }}>Tasa de asistencia:</Text>
                    <Text style={{ fontWeight: '700', color: '#155BB4' }}>{reporteSeleccionado.datos.porcentaje}%</Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                    <Text style={{ color: '#666' }}>Estudiantes con asistencia completa:</Text>
                    <Text style={{ fontWeight: '700' }}>{reporteSeleccionado.datos.total > 0 ? reporteSeleccionado.datos.presente : 0}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: '#666' }}>Requieren seguimiento:</Text>
                    <Text style={{ fontWeight: '700', color: '#ff9800' }}>{reporteSeleccionado.datos.ausente}</Text>
                  </View>
                </View>
              </View>
            )}

            {reporteSeleccionado?.tipo !== 'curso_detalle' && (
              <View>
                <View style={{ backgroundColor: '#f0f8ff', padding: 16, borderRadius: 10, marginBottom: 16, alignItems: 'center' }}>
                  <Text style={{ fontSize: 36, fontWeight: '700', color: '#155BB4' }}>{reporteSeleccionado?.valor}</Text>
                  <Text style={{ fontSize: 12, color: '#666', marginTop: 8 }}>Total de {reporteSeleccionado?.titulo}</Text>
                </View>

                {reporteSeleccionado?.tipo === 'aprobados' || reporteSeleccionado?.tipo === 'reprobados' ? (
                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#2c3e50', marginBottom: 8 }}>
                      {reporteSeleccionado?.tipo === 'aprobados' ? 'Estudiantes Aprobados' : 'Estudiantes Reprobados'}
                    </Text>
                    <Text style={{ fontSize: 12, color: '#666', marginBottom: 12 }}>
                      {reporteSeleccionado?.tipo === 'aprobados' 
                        ? `${reporteSeleccionado?.valor} estudiantes con asistencia ≥ ${porcentajeAsistenciaMinimo}%`
                        : `${reporteSeleccionado?.valor} estudiantes con asistencia < ${porcentajeAsistenciaMinimo}%`
                      }
                    </Text>
                    <View style={{ backgroundColor: reporteSeleccionado?.tipo === 'aprobados' ? '#c8e6c9' : '#ffcccc', padding: 12, borderRadius: 8, borderLeftWidth: 4, borderLeftColor: reporteSeleccionado?.tipo === 'aprobados' ? '#4caf50' : '#f44336' }}>
                      <Text style={{ color: reporteSeleccionado?.tipo === 'aprobados' ? '#2e7d32' : '#c62828', fontWeight: '700' }}>
                        {reporteSeleccionado?.tipo === 'aprobados' 
                          ? 'Estos estudiantes cumplen con el requisito de asistencia'
                          : 'Estos estudiantes necesitan mejorar su asistencia'
                        }
                      </Text>
                    </View>
                  </View>
                ) : (
                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#2c3e50', marginBottom: 12 }}>Información Detallada</Text>
                    <View style={{ backgroundColor: '#fff', padding: 12, borderRadius: 8, borderLeftWidth: 4, borderLeftColor: '#155BB4' }}>
                      <Text style={{ color: '#666', lineHeight: 20 }}>
                        {reporteSeleccionado?.tipo === 'cursos_totales' && `Tienes ${reporteSeleccionado?.valor} cursos en total en el sistema.`}
                        {reporteSeleccionado?.tipo === 'cursos_activos' && `Actualmente hay ${reporteSeleccionado?.valor} cursos activos y en ejecución.`}
                        {reporteSeleccionado?.tipo === 'cursos_terminados' && `Se han completado ${reporteSeleccionado?.valor} cursos.`}
                        {reporteSeleccionado?.tipo === 'total_estudiantes' && `Hay ${reporteSeleccionado?.valor} estudiantes inscritos en total.`}
                        {reporteSeleccionado?.tipo === 'total_profesores' && `Tienes ${reporteSeleccionado?.valor} profesores en el sistema.`}
                        {reporteSeleccionado?.tipo === 'asistencia_promedio' && `El promedio de asistencia general es ${reporteSeleccionado?.valor}%.`}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            )}

            <TouchableOpacity
              style={[styles.botonGuardar, { marginTop: 20 }]}
              onPress={() => setMostrarDetalleReporte(false)}
            >
              <Text style={styles.botonGuardarTexto}>Cerrar Detalles</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      <Modal visible={mostrarListaCursos} transparent={true} animationType="slide" onRequestClose={() => setMostrarListaCursos(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ maxHeight: '90%', backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, flex: 1, paddingTop: 16 }}>
            <View style={{ paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: '#e0e0e0' }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: '#155BB4' }}>Seleccionar Curso</Text>
                <TouchableOpacity onPress={() => setMostrarListaCursos(false)}>
                  <Text style={{ fontSize: 28, color: '#bbb' }}>×</Text>
                </TouchableOpacity>
              </View>
              
              <View style={{ gap: 8 }}>
                <TextInput
                  style={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8, fontSize: 12, backgroundColor: '#fff' }}
                  placeholder="Buscar por nombre..."
                  placeholderTextColor="#aaa"
                  value={filtrosCursosAsistencia.nombre}
                  onChangeText={(text) => setFiltrosCursosAsistencia({ ...filtrosCursosAsistencia, nombre: text })}
                />
                <TextInput
                  style={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8, fontSize: 12, backgroundColor: '#fff' }}
                  placeholder="Buscar por profesor..."
                  placeholderTextColor="#aaa"
                  value={filtrosCursosAsistencia.profesor}
                  onChangeText={(text) => setFiltrosCursosAsistencia({ ...filtrosCursosAsistencia, profesor: text })}
                />
                <TextInput
                  style={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8, fontSize: 12, backgroundColor: '#fff' }}
                  placeholder="Buscar por día..."
                  placeholderTextColor="#aaa"
                  value={filtrosCursosAsistencia.dia}
                  onChangeText={(text) => setFiltrosCursosAsistencia({ ...filtrosCursosAsistencia, dia: text })}
                />
              </View>
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 20 }}>
              {cursosDisponiblesAsistencia
                .filter((curso: any) => {
                  const nombre = curso.nombre?.toLowerCase() || ''
                  const profesor = curso.profesor?.name?.toLowerCase() || ''
                  const horarios = curso.horarios?.map((h: any) => h.dia?.toLowerCase()).join(' ') || ''
                  
                  const matchNombre = nombre.includes(filtrosCursosAsistencia.nombre.toLowerCase())
                  const matchProfesor = profesor.includes(filtrosCursosAsistencia.profesor.toLowerCase())
                  const matchDia = horarios.includes(filtrosCursosAsistencia.dia.toLowerCase())
                  
                  return matchNombre && matchProfesor && matchDia
                })
                .map((curso: any, index: number) => (
                  <TouchableOpacity
                    key={index}
                    style={{
                      marginHorizontal: 12,
                      marginBottom: 10,
                      padding: 12,
                      backgroundColor: '#f9f9f9',
                      borderRadius: 8,
                      borderLeftWidth: 4,
                      borderLeftColor: '#155BB4',
                      borderWidth: 1,
                      borderColor: '#e0e0e0'
                    }}
                    onPress={() => {
                      setCursoSeleccionadoAsistencia(curso)
                      setMostrarListaCursos(false)
                      cargarEstudiantesAsistenciaCurso(curso.id)
                      setMostrarDetalleEstudiantesCurso(true)
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#155BB4', marginBottom: 4 }}>
                      {curso.nombre}
                    </Text>
                    <Text style={{ fontSize: 12, color: '#666', marginBottom: 3 }}>
                      Profesor: {curso.profesor?.name || 'N/A'}
                    </Text>
                    {curso.horarios && curso.horarios.length > 0 && (
                      <Text style={{ fontSize: 12, color: '#666' }}>
                        {curso.horarios.map((h: any) => `${h.dia} ${h.hora_inicio}`).join(', ')}
                      </Text>
                    )}
                  </TouchableOpacity>
                ))}
              
              {cursosDisponiblesAsistencia.filter((curso: any) => {
                const nombre = curso.nombre?.toLowerCase() || ''
                const profesor = curso.profesor?.name?.toLowerCase() || ''
                const horarios = curso.horarios?.map((h: any) => h.dia?.toLowerCase()).join(' ') || ''
                
                const matchNombre = nombre.includes(filtrosCursosAsistencia.nombre.toLowerCase())
                const matchProfesor = profesor.includes(filtrosCursosAsistencia.profesor.toLowerCase())
                const matchDia = horarios.includes(filtrosCursosAsistencia.dia.toLowerCase())
                
                return matchNombre && matchProfesor && matchDia
              }).length === 0 && (
                <View style={{ paddingVertical: 40, justifyContent: 'center', alignItems: 'center' }}>
                  <Text style={{ color: '#999', fontSize: 14 }}>Sin cursos disponibles</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={mostrarDetalleEstudiantesCurso} transparent={true} animationType="slide" onRequestClose={() => setMostrarDetalleEstudiantesCurso(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ maxHeight: '95%', backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, flex: 1, paddingTop: 16 }}>
            <View style={{ paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: '#e0e0e0' }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#155BB4', marginBottom: 4 }}>
                    {cursoSeleccionadoAsistencia?.nombre || 'Asistencia del Curso'}
                  </Text>
                  <Text style={{ fontSize: 12, color: '#666' }}>
                    {cursos.find((c: any) => c.id === cursoSeleccionadoAsistencia?.id)?.profesor?.name || 'N/A'}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setMostrarDetalleEstudiantesCurso(false)}>
                  <Text style={{ fontSize: 28, color: '#bbb' }}>×</Text>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap', marginBottom: 12 }}>
                <View style={{ backgroundColor: '#e3f2fd', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 6, flex: 1, minWidth: 100 }}>
                  <Text style={{ fontSize: 11, color: '#666' }}>Total</Text>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#155BB4' }}>{estudiantesAsistenciaCurso.length}</Text>
                </View>
                <View style={{ backgroundColor: '#e8f5e9', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 6, flex: 1, minWidth: 100 }}>
                  <Text style={{ fontSize: 11, color: '#666' }}>Aprobados</Text>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#4CAF50' }}>
                    {estudiantesAsistenciaCurso.filter((e: any) => e.estado === 'APROBADO').length}
                  </Text>
                </View>
                <View style={{ backgroundColor: '#fff3e0', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 6, flex: 1, minWidth: 100 }}>
                  <Text style={{ fontSize: 11, color: '#666' }}>Reprobados</Text>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#FF9800' }}>
                    {estudiantesAsistenciaCurso.filter((e: any) => e.estado === 'REPROBADO').length}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={{
                  backgroundColor: '#155BB4',
                  paddingVertical: 10,
                  paddingHorizontal: 16,
                  borderRadius: 8,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  opacity: cargandoReportes ? 0.6 : 1
                }}
                onPress={() => descargarPDFAsistenciaPorCurso()}
                disabled={cargandoReportes || estudiantesAsistenciaCurso.length === 0}
              >
                <Text style={{ fontSize: 18 }}></Text>
                <Text style={{ color: '#fff', fontWeight: '600', fontSize: 13 }}>
                  {cargandoReportes ? 'Descargando...' : 'Descargar PDF'}
                </Text>
              </TouchableOpacity>
            </View>

            {cargandoEstudiantesAsistencia ? (
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color="#155BB4" />
                <Text style={{ color: '#666', marginTop: 12, fontSize: 14 }}>Cargando estudiantes...</Text>
              </View>
            ) : estudiantesAsistenciaCurso.length === 0 ? (
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Text style={{ color: '#999', fontSize: 16 }}>Sin estudiantes registrados</Text>
              </View>
            ) : (
              <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 20 }}>
                {estudiantesAsistenciaCurso.map((est: any, index: number) => {
                  const estadoColor = est.estado === 'APROBADO' ? '#4CAF50' : '#FF9800'
                  const estadoTextColor = est.estado === 'APROBADO' ? '#2e7d32' : '#e65100'
                  
                  return (
                    <View
                      key={index}
                      style={{
                        marginHorizontal: 12,
                        marginBottom: 10,
                        padding: 12,
                        backgroundColor: '#f9f9f9',
                        borderRadius: 8,
                        borderLeftWidth: 4,
                        borderLeftColor: estadoColor,
                        borderWidth: 1,
                        borderColor: '#e0e0e0'
                      }}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: '#155BB4', marginBottom: 2 }}>
                            {est.nombre}
                          </Text>
                          <Text style={{ fontSize: 11, color: '#666' }}>
                            Cédula: {est.cedula || 'N/A'}
                          </Text>
                        </View>
                        <View style={{ backgroundColor: estadoColor, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 6 }}>
                          <Text style={{ fontSize: 11, fontWeight: '700', color: '#fff', textAlign: 'center' }}>
                            {est.estado}
                          </Text>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: '#fff', textAlign: 'center' }}>
                            {est.porcentaje.toFixed(2)}%
                          </Text>
                        </View>
                      </View>

                      <View style={{ flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#fff', borderRadius: 6, paddingVertical: 8 }}>
                        <View style={{ alignItems: 'center' }}>
                          <Text style={{ fontSize: 10, color: '#666', marginBottom: 2 }}>Presentes</Text>
                          <Text style={{ fontSize: 14, fontWeight: '700', color: '#4CAF50' }}>
                            {est.presentes}
                          </Text>
                        </View>
                        <View style={{ alignItems: 'center' }}>
                          <Text style={{ fontSize: 10, color: '#666', marginBottom: 2 }}>Ausentes</Text>
                          <Text style={{ fontSize: 14, fontWeight: '700', color: '#FF9800' }}>
                            {est.ausentes}
                          </Text>
                        </View>
                        <View style={{ alignItems: 'center' }}>
                          <Text style={{ fontSize: 10, color: '#666', marginBottom: 2 }}>Total</Text>
                          <Text style={{ fontSize: 14, fontWeight: '700', color: '#155BB4' }}>
                            {est.total}
                          </Text>
                        </View>
                      </View>
                    </View>
                  )
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={mostrarListaProfesoresReporte} transparent={true} animationType="slide" onRequestClose={() => setMostrarListaProfesoresReporte(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ maxHeight: '90%', backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, flex: 1, paddingTop: 16 }}>
            <View style={{ paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: '#e0e0e0' }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: '#155BB4' }}>Profesores ({datosReporteDetallado.length})</Text>
                <TouchableOpacity onPress={() => setMostrarListaProfesoresReporte(false)}>
                  <Text style={{ fontSize: 28, color: '#bbb' }}>×</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={{
                  backgroundColor: '#155BB4',
                  paddingVertical: 10,
                  paddingHorizontal: 16,
                  borderRadius: 8,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  opacity: cargandoReportes ? 0.6 : 1
                }}
                onPress={() => descargarPDFProfesores()}
                disabled={cargandoReportes || datosReporteDetallado.length === 0}
              >
                <Text style={{ fontSize: 18 }}></Text>
                <Text style={{ color: '#fff', fontWeight: '600', fontSize: 13 }}>
                  {cargandoReportes ? 'Descargando...' : 'Descargar PDF Completo'}
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 20 }}>
              {datosReporteDetallado.map((prof: any, index: number) => (
                <TouchableOpacity
                  key={index}
                  style={{
                    marginHorizontal: 12,
                    marginTop: index === 0 ? 12 : 8,
                    marginBottom: 8,
                    padding: 14,
                    backgroundColor: '#f9f9f9',
                    borderRadius: 8,
                    borderLeftWidth: 4,
                    borderLeftColor: '#155BB4',
                    borderWidth: 1,
                    borderColor: '#e0e0e0'
                  }}
                  onPress={() => {
                    setProfesorSeleccionadoReporte(prof)
                    setMostrarListaProfesoresReporte(false)
                    cargarCursosPorProfesor(prof.id)
                    setMostrarDetalleCursosPorProfesor(true)
                  }}
                >
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#155BB4', marginBottom: 4 }}>
                    {prof.nombre}
                  </Text>
                  <Text style={{ fontSize: 12, color: '#666', marginBottom: 2 }}>
                    {prof.email || 'N/A'}
                  </Text>
                  <Text style={{ fontSize: 12, color: '#666', marginBottom: 2 }}>
                    {prof.telefono || 'N/A'}
                  </Text>
                  {prof.especialidad && (
                    <Text style={{ fontSize: 12, color: '#666' }}>
                      {prof.especialidad}
                    </Text>
                  )}
                  <Text style={{ fontSize: 10, color: '#999', marginTop: 6, fontStyle: 'italic' }}>
                    Toca para ver cursos a cargo
                  </Text>
                </TouchableOpacity>
              ))}
              
              {datosReporteDetallado.length === 0 && (
                <View style={{ paddingVertical: 40, justifyContent: 'center', alignItems: 'center' }}>
                  <Text style={{ color: '#999', fontSize: 14 }}>Sin profesores disponibles</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      
      <Modal visible={mostrarDetalleCursosPorProfesor} transparent={true} animationType="slide" onRequestClose={() => setMostrarDetalleCursosPorProfesor(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ maxHeight: '95%', backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, flex: 1, paddingTop: 16 }}>
            {/* Header */}
            <View style={{ paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: '#e0e0e0' }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#155BB4', marginBottom: 4 }}>
                    {profesorSeleccionadoReporte?.nombre || 'Profesor'}
                  </Text>
                  <Text style={{ fontSize: 12, color: '#666' }}>
                    {profesorSeleccionadoReporte?.email || 'N/A'}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setMostrarDetalleCursosPorProfesor(false)}>
                  <Text style={{ fontSize: 28, color: '#bbb' }}>×</Text>
                </TouchableOpacity>
              </View>

              
              <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'space-between', marginBottom: 12 }}>
                <View style={{ backgroundColor: '#e3f2fd', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 6, flex: 1 }}>
                  <Text style={{ fontSize: 11, color: '#666', marginBottom: 2 }}>Cursos</Text>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#155BB4' }}>{cursosProfesorReporte.length}</Text>
                </View>
                <View style={{ backgroundColor: '#e8f5e9', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 6, flex: 1 }}>
                  <Text style={{ fontSize: 11, color: '#666', marginBottom: 2 }}>Activos</Text>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#4CAF50' }}>
                    {cursosProfesorReporte.filter((c: any) => c.estado === 'activo').length}
                  </Text>
                </View>
                <View style={{ backgroundColor: '#fff3e0', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 6, flex: 1 }}>
                  <Text style={{ fontSize: 11, color: '#666', marginBottom: 2 }}>Estudiantes</Text>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#FF9800' }}>
                    {cursosProfesorReporte.reduce((sum: number, c: any) => sum + c.estudiantes_inscritos, 0)}
                  </Text>
                </View>
              </View>

              
              <TouchableOpacity
                style={{
                  backgroundColor: '#155BB4',
                  paddingVertical: 10,
                  paddingHorizontal: 16,
                  borderRadius: 8,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  opacity: cargandoReportes ? 0.6 : 1
                }}
                onPress={() => descargarPDFCursosPorProfesor()}
                disabled={cargandoReportes || cursosProfesorReporte.length === 0}
              >
                <Text style={{ fontSize: 18 }}></Text>
                <Text style={{ color: '#fff', fontWeight: '600', fontSize: 13 }}>
                  {cargandoReportes ? 'Descargando...' : 'Descargar PDF'}
                </Text>
              </TouchableOpacity>
            </View>

            
            {cargandoCursosProfesor ? (
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color="#155BB4" />
                <Text style={{ color: '#666', marginTop: 12, fontSize: 14 }}>Cargando cursos...</Text>
              </View>
            ) : cursosProfesorReporte.length === 0 ? (
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Text style={{ color: '#999', fontSize: 16 }}>Sin cursos asignados</Text>
              </View>
            ) : (
              <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 20 }}>
                {cursosProfesorReporte.map((curso: any, index: number) => {
                  const estadoColor = curso.estado === 'activo' ? '#4CAF50' : '#FF9800'
                  
                  return (
                    <View
                      key={index}
                      style={{
                        marginHorizontal: 12,
                        marginTop: index === 0 ? 12 : 8,
                        marginBottom: 8,
                        padding: 12,
                        backgroundColor: '#f9f9f9',
                        borderRadius: 8,
                        borderLeftWidth: 4,
                        borderLeftColor: estadoColor,
                        borderWidth: 1,
                        borderColor: '#e0e0e0'
                      }}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: '#155BB4', marginBottom: 2 }}>
                            {curso.nombre}
                          </Text>
                          <Text style={{ fontSize: 11, color: '#666' }}>
                             {curso.horario}
                          </Text>
                        </View>
                        <View style={{ backgroundColor: estadoColor, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 4 }}>
                          <Text style={{ fontSize: 10, fontWeight: '700', color: '#fff', textAlign: 'center' }}>
                            {curso.estado?.toUpperCase() || 'N/A'}
                          </Text>
                        </View>
                      </View>

                      {/* Estadísticas del Curso */}
                      <View style={{ flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#fff', borderRadius: 6, paddingVertical: 8 }}>
                        <View style={{ alignItems: 'center' }}>
                          <Text style={{ fontSize: 10, color: '#666', marginBottom: 2 }}>Estudiantes</Text>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: '#155BB4' }}>
                            {curso.estudiantes_inscritos}
                          </Text>
                        </View>
                        <View style={{ alignItems: 'center' }}>
                          <Text style={{ fontSize: 10, color: '#666', marginBottom: 2 }}>Duración</Text>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: '#155BB4' }}>
                            {curso.duracion_horas}h
                          </Text>
                        </View>
                        <View style={{ alignItems: 'center' }}>
                          <Text style={{ fontSize: 10, color: '#666', marginBottom: 2 }}>Asistencia</Text>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: '#155BB4' }}>
                            {curso.asistencia_promedio !== null ? curso.asistencia_promedio.toFixed(2) + '%' : 'N/A'}
                          </Text>
                        </View>
                      </View>

                      {curso.descripcion && (
                        <Text style={{ fontSize: 11, color: '#999', marginTop: 8, fontStyle: 'italic' }}>
                          {curso.descripcion}
                        </Text>
                      )}
                    </View>
                  )
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  )
}

const COLORS = {
  primary: '#155BB4',
  primaryLight: '#e3f2fd',
  primaryDark: '#0d42a1',
  secondary: '#1976d2',
  success: '#4caf50',
  warning: '#ff9800',
  danger: '#f44336',
  background: '#f8fafc',
  surface: '#ffffff',
  text: '#1a1a1a',
  textSecondary: '#666666',
  textTertiary: '#999999',
  border: '#e0e0e0',
  shadow: '#000000',
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: 16,
    paddingBottom: 16,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 70,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  headerTitle: { 
    fontSize: 22, 
    fontWeight: '700', 
    color: '#fff', 
    flex: 1,
    letterSpacing: 0.5,
  },
  logoutBtn: {
    backgroundColor: COLORS.danger,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  logoutText: { 
    color: '#fff', 
    fontWeight: '600', 
    fontSize: 12 
  },
  content: { 
    flex: 1, 
    paddingBottom: 150 
  },
  section: { 
    padding: 16 
  },
  sectionTitle: { 
    fontSize: 20, 
    fontWeight: '700', 
    marginBottom: 16, 
    color: COLORS.primary,
    letterSpacing: 0.3,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  statCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderLeftWidth: 5,
    borderLeftColor: COLORS.primary,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  statNumber: { 
    fontSize: 32, 
    fontWeight: '700', 
    color: COLORS.primary, 
    marginBottom: 6,
    letterSpacing: -1,
  },
  statLabel: { 
    fontSize: 13, 
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  statSubContainer: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  statSubText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    fontWeight: '500',
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  primaryButtonText: { 
    color: '#fff', 
    fontWeight: '700', 
    fontSize: 16, 
    textAlign: 'center' 
  },
  listPlaceholder: {
    backgroundColor: COLORS.surface,
    padding: 28,
    borderRadius: 12,
    alignItems: 'center',
  },
  placeholderText: { 
    color: COLORS.textTertiary, 
    fontSize: 14,
    fontWeight: '500',
  },
  reportCard: {
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderLeftWidth: 5,
    borderLeftColor: COLORS.primary,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  reportTitle: { 
    fontSize: 16, 
    fontWeight: '700', 
    color: COLORS.text, 
    marginBottom: 6 
  },
  reportDescription: { 
    fontSize: 13, 
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    minHeight: 72,
    justifyContent: 'space-around',
    alignItems: 'flex-start',
    paddingTop: 10,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 100,
  },
  navItem: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center',
    paddingVertical: 4,
  },
  navItemActive: {},
  navIconContainer: {
    width: 50,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
    backgroundColor: 'transparent',
  },
  navIconContainerActive: {
    backgroundColor: COLORS.primaryLight,
  },
  navIcon: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  navText: { 
    fontSize: 11, 
    color: COLORS.textTertiary, 
    textAlign: 'center', 
    fontWeight: '500',
    marginTop: 2,
  },
  navTextActive: { 
    color: COLORS.primary, 
    fontWeight: '700', 
    fontSize: 12 
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    padding: 24,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
    flex: 1,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
  },
  modalTitle: { 
    fontSize: 22, 
    fontWeight: '700', 
    marginBottom: 20, 
    color: COLORS.text,
    letterSpacing: 0.3,
  },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: '#f9fbfc',
  },
  filtroContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
    flexWrap: 'wrap',
  },
  filtroButton: {
    flex: 1,
    minWidth: '30%',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  filtroButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filtroButtonText: {
    color: COLORS.textSecondary,
    fontWeight: '600',
    fontSize: 13,
  },
  filtroButtonTextActive: {
    color: '#fff',
  },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cancelButton: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  cancelButtonText: { 
    textAlign: 'center', 
    color: COLORS.textSecondary, 
    fontWeight: '600',
    fontSize: 14,
  },
  saveButton: { 
    flex: 1, 
    backgroundColor: COLORS.primary, 
    paddingVertical: 9, 
    borderRadius: 10,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  saveButtonDisabled: { backgroundColor: COLORS.textTertiary },
  saveButtonText: { 
    textAlign: 'center', 
    color: '#fff', 
    fontWeight: '700',
    fontSize: 14,
  },
  deleteButton: { 
    backgroundColor: COLORS.danger, 
    paddingVertical: 9, 
    borderRadius: 10,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  deleteButtonText: { 
    textAlign: 'center', 
    color: '#fff', 
    fontWeight: '700',
    fontSize: 14,
  },
  profesoresList: {
    gap: 12,
    paddingBottom: 250,
  },
  listItem: {
    backgroundColor: COLORS.surface,
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  profesorCard: {
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 5,
    borderLeftColor: COLORS.primary,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    overflow: 'visible',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  profesorName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  profesorEmail: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  subTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 12,
    marginTop: 16,
    letterSpacing: 0.2,
  },
  selectedProfessorBox: {
    backgroundColor: COLORS.primaryLight,
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 5,
    borderLeftColor: COLORS.primary,
  },
  selectedProfessorName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  selectedProfessorEmail: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  removeButton: {
    fontSize: 20,
    color: COLORS.danger,
    fontWeight: 'bold',
  },
  profesorSearchResults: {
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
    maxHeight: 200,
    overflow: 'hidden',
  },
  profesorListScroll: {
    maxHeight: 200,
  },
  noResults: {
    padding: 12,
    alignItems: 'center',
  },
  noResultsText: {
    color: COLORS.textTertiary,
    fontSize: 14,
  },
  profesorSearchItem: {
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  searchItemName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  searchItemEmail: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  checkmark: {
    fontSize: 18,
    color: COLORS.success,
    fontWeight: 'bold',
  },
  horarioCard: {
    backgroundColor: '#f8fbfd',
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  diaContainer: {
    marginBottom: 10,
  },
  horaContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  smallLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  smallInput: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    color: COLORS.text,
    backgroundColor: '#f9fbfc',
  },
  removeHorarioBtn: {
    backgroundColor: '#ffe0e0',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  removeHorarioText: {
    color: COLORS.danger,
    fontWeight: '700',
    fontSize: 13,
  },
  addHorarioBtn: {
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
  },
  addHorarioText: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
    flexWrap: 'wrap',
    paddingHorizontal: 8,
  },
  filterButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  filterButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  filterButtonText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  filterButtonTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  cursosList: {
    gap: 12,
  },
  cursoCard: {
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 5,
    borderLeftColor: COLORS.primary,
    marginBottom: 12,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cursoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cursoNombre: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
    flex: 1,
  },
  cursoProfesor: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  estadoBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 8,
  },
  estadoActivo: {
    backgroundColor: '#d4edda',
  },
  estadoTerminado: {
    backgroundColor: '#fff3cd',
  },
  estadoArchivado: {
    backgroundColor: '#e2e3e5',
  },
  estadoText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#333',
  },
  cursoDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 12,
    lineHeight: 18,
  },
  cursoDetalles: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  detalleText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  menuButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuButtonText: {
    fontSize: 24,
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  dropdownMenu: {
    position: 'absolute',
    top: 50,
    right: 0,
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'visible',
    zIndex: 10000,
    minWidth: 160,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 20,
  },
  menuItem: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  menuItemDanger: {
    borderBottomWidth: 0,
    backgroundColor: '#fff5f5',
  },
  menuItemText: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: '600',
  },
  menuItemTextDanger: {
    fontSize: 13,
    color: COLORS.danger,
    fontWeight: '700',
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 8,
    marginTop: 14,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.2,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    lineHeight: 20,
  },
  infoNoData: {
    fontSize: 13,
    color: COLORS.textTertiary,
    fontStyle: 'italic',
  },
  cursoItem: {
    backgroundColor: COLORS.surface,
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  cursoItemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  cursoItemSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  estadoBadgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  estadoActivoSmall: {
    backgroundColor: '#d4edda',
  },
  estadoTerminadoSmall: {
    backgroundColor: '#fff3cd',
  },
  estadoArchivadoSmall: {
    backgroundColor: '#e2e3e5',
  },
  estadoTextSmall: {
    fontSize: 11,
    fontWeight: '700',
  },
  botonVerDetalles: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginTop: 12,
    alignItems: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  botonVerDetallesTexto: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalCloseButton: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  botonGuardar: {
    backgroundColor: COLORS.primary,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  botonGuardarTexto: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  botonGuardarDeshabilitado: {
    opacity: 0.6,
  },
  botonCancelar: {
    backgroundColor: COLORS.border,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  botonCancelarTexto: {
    color: COLORS.text,
    fontWeight: '700',
    fontSize: 14,
  },
  botonSecundario: {
    backgroundColor: COLORS.textTertiary,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  botonSecundarioTexto: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  modalTitulo: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    letterSpacing: 0.3,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  valor: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    lineHeight: 20,
  },
  botonPrimario: {
    backgroundColor: COLORS.primary,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  botonPrimarioTexto: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  botonesGridCompleta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 16,
    marginBottom: 30,
  },
  botonGridTransparente: {
    width: '48%',
    height: 65,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#155BB4',
    backgroundColor: 'transparent',
  },
  botonGridTexto: {
    color: '#155BB4',
    fontWeight: '700',
    fontSize: 14,
  },
  estudianteCard: {
    backgroundColor: '#f8fbfd',
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  estudianteName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  estudianteDetail: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  checkbox: {
    width: 44,
    height: 44,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  checkboxActive: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  actionButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 75,
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 11,
  },
  // Dashboard Professional Styles
  dashboardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  dashboardTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 6,
  },
  dashboardSubtitle: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  dashboardIcon: {
    width: 60,
    height: 60,
    borderRadius: 15,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsContainerPro: {
    marginBottom: 28,
    gap: 12,
  },
  statCardPro: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 18,
    marginBottom: 8,
    borderLeftWidth: 5,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  statHeaderPro: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 10,
  },
  statLabelPro: {
    fontSize: 12,
    color: '#999',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statNumberPro: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 12,
  },
  statDetailsPro: {
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  colorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  detailText: {
    fontSize: 12,
    color: '#555',
    fontWeight: '500',
  },
  statFooterPro: {
    fontSize: 12,
    color: '#999',
    fontWeight: '500',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  quickActionsSection: {
    marginTop: 12,
  },
  sectionSubtitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 14,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickActionBtn: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  quickActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
  },
  cursosHoySection: {
    marginVertical: 20,
  },
  loadingContainer: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 100,
  },
  cursoHoyCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderLeftWidth: 5,
    borderLeftColor: '#4CAF50',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  cursoHoyContent: {
    flex: 1,
  },
  cursoHoyNombre: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 10,
  },
  cursoHoyInfoRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 10,
  },
  cursoHoyInfo: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  horariosContainer: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  horarioBadge: {
    backgroundColor: '#f0f8f4',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#4CAF50',
  },
  horarioText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#2d6a4f',
  },
  cursoHoyStatus: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 16,
  },
  statusCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginBottom: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#666',
  },
  welcomeSection: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 20,
    marginBottom: 20,
    borderLeftWidth: 5,
    borderLeftColor: '#6200ee',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  welcomeTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  welcomeDescription: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
    lineHeight: 20,
  },
  appInfoSection: {
    marginBottom: 20,
  },
  infoCard: {
    backgroundColor: '#f0f4ff',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e0e7ff',
  },
  infoIconLarge: {
    fontSize: 48,
    marginBottom: 12,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 8,
    textAlign: 'center',
  },
  infoText: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 18,
  },
  featuresContainer: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    gap: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
  },
  featureIcon: {
    fontSize: 18,
    fontWeight: '700',
    color: '#4CAF50',
  },
  featureText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
});