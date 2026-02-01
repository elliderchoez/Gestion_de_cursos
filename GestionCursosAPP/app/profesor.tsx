import React, { useState, useEffect } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, TextInput, ActivityIndicator, Share } from 'react-native'
import { useRouter } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { api } from '../api'
import * as DocumentPicker from 'expo-document-picker'
import * as XLSX from 'xlsx'
import {
  initDB,
  migrateDatabase,
  guardarCursosLocal,
  obtenerCursosLocal,
  guardarEstudianteLocal,
  obtenerEstudiantesLocal,
  guardarEstudiantesDelCursoLocal,
  inscribirEstudianteLocal,
  guardarCambiosPendientes,
  obtenerCambiosPendientes,
  guardarAsistenciasLocal,
  obtenerAsistenciasLocal,
  marcarAsistenciasComoSincronizadas,
  obtenerHistorialAsistenciasLocal,
} from '../services/dbLocal'
import { iniciarMonitoreoConexion, verificarConexion, sincronizarDatos } from '../services/syncService'
import { generarPDFAsistencia, compartirPDF } from '../services/pdfService'
import { generarPDFAsistencia as generarPDFReal, descargarPDFAsistencia } from '../services/pdfAsistenciaService'

export default function ProfesorHome() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const [activeTab, setActiveTab] = useState('dashboard')
  const [perfil, setPerfil] = useState<any>(null)
  const [cargando, setCargando] = useState(true)
  const [editandoPerfil, setEditandoPerfil] = useState(false)
  const [mostrarComplecionPerfil, setMostrarComplecionPerfil] = useState(false)
  const [datosEdicion, setDatosEdicion] = useState({
    telefono: '',
    especialidad: '',
    biografia: '',
  })
  const [guardando, setGuardando] = useState(false)
  const [cursos, setCursos] = useState<any[]>([])
  const [cursosLoading, setCursosLoading] = useState(false)
  const [filtroEstado, setFiltroEstado] = useState<'activo' | 'terminado'>('activo')
  const [busquedaCursos, setBusquedaCursos] = useState('')
  const [filtroAvanzadoCursos, setFiltroAvanzadoCursos] = useState({
    profesor: '',
    estado: 'activo',
  })
  const [estadisticas, setEstadisticas] = useState({
    cursos: {
      total: 0,
      activos: 0,
      terminados: 0,
    },
    estudiantes: 0,
  })
  const [cursoSeleccionado, setCursoSeleccionado] = useState<any>(null)
  const [mostrarDetallesCurso, setMostrarDetallesCurso] = useState(false)
  const [estudiantesCurso, setEstudiantesCurso] = useState<any[]>([])
  const [cargandoEstudiantes, setCargandoEstudiantes] = useState(false)
  const [mostrarInscripcionManual, setMostrarInscripcionManual] = useState(false)
  const [datosNuevoEstudiante, setDatosNuevoEstudiante] = useState({
    nombre: '',
    apellidos: '',
    cedula: '',
    email: '',
    correo: '',
    password: '',
    telefono: '',
    fecha_nacimiento: '',
    sexo: '',
    nacionalidad: '',
    tipo_documento: '',
    canton: '',
    parroquia: '',
    barrio: '',
    direccion: '',
  })
  const [inscribiendo, setInscribiendo] = useState(false)
  const [cargandoExcel, setCargandoExcel] = useState(false)
  const [tieneConexion, setTieneConexion] = useState(true)
  const [cambiosPendientes, setCambiosPendientes] = useState(0)
  const [profesorDesactivado, setProfesorDesactivado] = useState(false)

  const [modalAsistencia, setModalAsistencia] = useState(false)
  const [modalHistorialAsistencia, setModalHistorialAsistencia] = useState(false)
  const [modalDetallesHistorial, setModalDetallesHistorial] = useState(false)
  const [registroSeleccionadoDetalles, setRegistroSeleccionadoDetalles] = useState<any>(null)
  const [modalDescargarAsistencia, setModalDescargarAsistencia] = useState(false)
  const [registroSeleccionadoDescarga, setRegistroSeleccionadoDescarga] = useState<any>(null)
  const [asistenciasData, setAsistenciasData] = useState<any[]>([])
  const [fechaAsistencia, setFechaAsistencia] = useState(new Date())
  const [fechaAsistenciaTexto, setFechaAsistenciaTexto] = useState(
    new Date().toISOString().split('T')[0]
  )
  const [asistenciasGuardadas, setAsistenciasGuardadas] = useState<{
    [key: number]: boolean
  }>({})
  const [historialAsistencias, setHistorialAsistencias] = useState<any[]>([])
  const [cargandoAsistencia, setCargandoAsistencia] = useState(false)
  const [notasAsistencia, setNotasAsistencia] = useState<{
    [key: number]: string
  }>({})
  const [cursosVisitados, setCursosVisitados] = useState<number[]>([])
  const [filtrosHistorial, setFiltrosHistorial] = useState({
    busqueda: '',
    fechaInicio: '',
    fechaFin: '',
    presentes: true,
    ausentes: true,
  })

  useEffect(() => {
    const verificarEstado = async () => {
      try {
        const activo = await AsyncStorage.getItem('userActivo')
        if (activo === 'false') {
          setProfesorDesactivado(true)
        }
      } catch (error) {
        console.error('Error verificando estado:', error)
      }
    }

    verificarEstado()

    // Inicializar BD local y migrar
    const initializeDB = async () => {
      try {
        console.log('🔍 Inicializando base de datos...')
        await initDB()
        console.log('Base de datos local iniciada')
        
        console.log('🔍 Ejecutando migraciones...')
        await migrateDatabase()
        console.log('Migraciones completadas')
        
        const unsubscribe = iniciarMonitoreoConexion(async () => {
          try {
            await cargarCursos()
            await actualizarCambiosPendientes()
            
            if (cursoSeleccionado?.id) {
              await cargarHistorialAsistencias(cursoSeleccionado.id)
            }
          } catch (error) {
            console.error('Error en sincronización:', error)
          }
        })

        return () => {
          if (unsubscribe) unsubscribe()
        }
      } catch (error) {
        console.error(' Error inicializando BD:', error)
      }
    }
    
    initializeDB()

    cargarPerfil()
  }, [])

  useEffect(() => {
    if (activeTab === 'dashboard') {
      cargarEstadisticas()
    } else if (activeTab === 'cursos') {
      cargarCursos()
    }
  }, [activeTab])

  useEffect(() => {
    if (activeTab === 'cursos') {
      const interval = setInterval(() => {
        cargarCursos()
      }, 30000) 
      
      return () => clearInterval(interval)
    }
  }, [activeTab, filtroEstado])

  useEffect(() => {
    if (activeTab === 'dashboard') {
      const interval = setInterval(() => {
        cargarEstadisticas()
      }, 15000) 
      
      return () => clearInterval(interval)
    }
  }, [activeTab])

  useEffect(() => {
    const interval = setInterval(() => {
      actualizarCambiosPendientes()
    }, 10000)
    
    return () => clearInterval(interval)
  }, [])

  const actualizarCambiosPendientes = async () => {
    try {
      const cambios = await obtenerCambiosPendientes()
      setCambiosPendientes(cambios.length)
      
      const conexion = await verificarConexion()
      setTieneConexion(conexion)
      
      if (conexion && cambios.length > 0) {
        await sincronizarDatos()
      }
    } catch (error) {
      console.error('Error actualizando cambios pendientes:', error)
    }
  }

  const cargarPerfil = async () => {
    setCargando(true)
    try {
      const response = await api.get('/perfil')
      setPerfil(response.data)
      setDatosEdicion({
        telefono: response.data.telefono || '',
        especialidad: response.data.especialidad || '',
        biografia: response.data.biografia || '',
      })

      if (!response.data.telefono || !response.data.especialidad) {
        setMostrarComplecionPerfil(true)
      }
    } catch (error) {
      console.error('Error cargando perfil:', error)
      Alert.alert('Error', 'No se pudo cargar el perfil')
    } finally {
      setCargando(false)
    }
  }

  const cargarEstadisticas = async () => {
    if (!tieneConexion) {
      return
    }
    try {
      const cursosResponse = await api.get('/mis-cursos')
      const cursosData = cursosResponse.data
      
      const totalCursos = cursosData.length
      const cursosActivos = cursosData.filter((c: any) => c.estado === 'activo').length
      const cursosTerminados = cursosData.filter((c: any) => c.estado === 'terminado').length
      
      let totalEstudiantes = 0
      for (const curso of cursosData) {
        try {
          const estudiantesResponse = await api.get(`/cursos/${curso.id}/estudiantes`)
          const estudiantes = Array.isArray(estudiantesResponse.data) ? estudiantesResponse.data : []
          totalEstudiantes += estudiantes.length
        } catch (error) {
          console.error(`Error cargando estudiantes del curso ${curso.id}:`, error)
        }
      }
      
      setEstadisticas({
        cursos: {
          total: totalCursos,
          activos: cursosActivos,
          terminados: cursosTerminados,
        },
        estudiantes: totalEstudiantes,
      })
    } catch (error) {
      console.error('Error cargando estadísticas:', error)
    }
  }

  const cargarCursos = async () => {
    setCursosLoading(true)
    try {
      const conexion = await verificarConexion()

      if (conexion) {
        const response = await api.get('/mis-cursos')
        setCursos(response.data)
        await guardarCursosLocal(response.data)
        setTieneConexion(true)
      } else {
        const cursosLocal = await obtenerCursosLocal()
        setCursos(cursosLocal)
        setTieneConexion(false)
      }
    } catch (error) {
      console.error('Error cargando cursos:', error)
      try {
        const cursosLocal = await obtenerCursosLocal()
        if (cursosLocal.length > 0) {
          setCursos(cursosLocal)
          setTieneConexion(false)
        } else {
          Alert.alert('Error', 'No se pudieron cargar los cursos')
        }
      } catch {
        Alert.alert('Error', 'No se pudieron cargar los cursos')
      }
    } finally {
      setCursosLoading(false)
    }
  }

  const cursosFiltrados = cursos.filter((curso: any) => {
    const coincideBusqueda = !busquedaCursos || 
      curso.nombre.toLowerCase().includes(busquedaCursos.toLowerCase()) ||
      curso.descripcion?.toLowerCase().includes(busquedaCursos.toLowerCase())

    const coincideEstado = 
      filtroAvanzadoCursos.estado === 'todos' ||
      curso.estado === filtroAvanzadoCursos.estado

    return coincideBusqueda && coincideEstado
  })

  const historialFiltrado = historialAsistencias.filter((registro: any) => {
    const coincideBusqueda = !filtrosHistorial.busqueda ||
      registro.estudiantes.some((est: any) =>
        est.nombre.toLowerCase().includes(filtrosHistorial.busqueda.toLowerCase())
      )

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

    const tienePresentes = registro.estudiantes.some((est: any) => est.presente === true)
    const tieneAusentes = registro.estudiantes.some((est: any) => est.presente === false)
    const coincideAsistencia = 
      (filtrosHistorial.presentes && tienePresentes) ||
      (filtrosHistorial.ausentes && tieneAusentes) ||
      (!filtrosHistorial.presentes && !filtrosHistorial.ausentes)

    return coincideBusqueda && coincideFechas && coincideAsistencia
  })


  const actualizarPerfil = async () => {
    if (!datosEdicion.telefono || !datosEdicion.especialidad) {
      Alert.alert('Error', 'Por favor completa todos los campos requeridos')
      return
    }

    setGuardando(true)
    try {
      const response = await api.post('/perfil/actualizar', datosEdicion)
      setPerfil(response.data.data)
      Alert.alert('Éxito', 'Perfil actualizado correctamente')
      setEditandoPerfil(false)
      setMostrarComplecionPerfil(false)
    } catch (error: any) {
      console.error('Error actualizando perfil:', error)
      Alert.alert('Error', error.response?.data?.message || 'No se pudo actualizar el perfil')
    } finally {
      setGuardando(false)
    }
  }

  const cargarEstudiantesCurso = async (cursoId: number) => {
    setCargandoEstudiantes(true)
    try {
      const conexion = await verificarConexion()

      if (conexion) {
        const response = await api.get(`/cursos/${cursoId}/estudiantes`)
        const estudiantes = Array.isArray(response.data) ? response.data : []
        
        await guardarEstudiantesDelCursoLocal(cursoId, estudiantes)
        
        setEstudiantesCurso(estudiantes)
      } else {
        const estudiantesLocal = await obtenerEstudiantesLocal(cursoId)
        setEstudiantesCurso(estudiantesLocal)
      }
    } catch (error) {
      console.error('Error cargando estudiantes:', error)
      try {
        const estudiantesLocal = await obtenerEstudiantesLocal(cursoId)
        setEstudiantesCurso(estudiantesLocal)
      } catch {
        setEstudiantesCurso([])
      }
    } finally {
      setCargandoEstudiantes(false)
    }
  }

  const abrirDetallesCurso = (curso: any) => {
    setCursoSeleccionado(curso)
    setMostrarDetallesCurso(true)
    cargarEstudiantesCurso(curso.id)
  }

  const inscribirEstudianteManual = async () => {
    if (!datosNuevoEstudiante.nombre || !datosNuevoEstudiante.cedula || !datosNuevoEstudiante.telefono) {
      Alert.alert('Error', 'El nombre, cédula y teléfono son requeridos')
      return
    }

    const cedulaLimpia = datosNuevoEstudiante.cedula.replace(/\D/g, '')
    if (cedulaLimpia.length !== 10) {
      Alert.alert('Error', 'La cédula debe ser exactamente 10 dígitos')
      return
    }

    const telefonoLimpio = datosNuevoEstudiante.telefono.replace(/\D/g, '')
    
    if (telefonoLimpio.length !== 10) {
      Alert.alert('Error', 'El teléfono debe ser exactamente 10 dígitos (ej: 0912345678)')
      return
    }
    
    if (!telefonoLimpio.startsWith('0')) {
      Alert.alert('Error', 'El teléfono debe comenzar con 0')
      return
    }

    setInscribiendo(true)
    try {
      const conexion = await verificarConexion()
      const datosEstudiante = {
        nombre: datosNuevoEstudiante.nombre,
        apellidos: datosNuevoEstudiante.apellidos,
        cedula: cedulaLimpia,
        correo: datosNuevoEstudiante.email || datosNuevoEstudiante.correo,
        password: datosNuevoEstudiante.password || cedulaLimpia.slice(-6),
        telefono: telefonoLimpio,
        fecha_nacimiento: datosNuevoEstudiante.fecha_nacimiento,
        sexo: datosNuevoEstudiante.sexo ? (datosNuevoEstudiante.sexo === 'masculino' ? 'Masculino' : datosNuevoEstudiante.sexo === 'femenino' ? 'Femenino' : 'Otro') : '',
        nacionalidad: datosNuevoEstudiante.nacionalidad,
        tipo_documento: datosNuevoEstudiante.tipo_documento ? (datosNuevoEstudiante.tipo_documento === 'cedula' ? 'cédula' : 'RUC') : '',
        canton: datosNuevoEstudiante.canton,
        parroquia: datosNuevoEstudiante.parroquia,
        barrio: datosNuevoEstudiante.barrio,
        direccion: datosNuevoEstudiante.direccion,
      }

      if (conexion) {
        const crearEstudianteRes = await api.post('/estudiantes', datosEstudiante)
        const estudianteId = crearEstudianteRes.data.data.id

        await api.post(`/cursos/${cursoSeleccionado.id}/inscribir`, {
          estudiante_id: estudianteId,
        })

        Alert.alert('Éxito', 'Estudiante inscrito correctamente')
      } else {
        const estudianteId = await guardarEstudianteLocal(datosEstudiante)
        await inscribirEstudianteLocal(cursoSeleccionado.id, estudianteId)
        await guardarCambiosPendientes('crear_estudiante', {
          ...datosEstudiante,
          curso_id: cursoSeleccionado.id,
        })

        Alert.alert(
          'Guardado Localmente',
          'El estudiante se inscribió localmente. Se sincronizará cuando haya conexión a Internet.'
        )
      }

      setDatosNuevoEstudiante({
        nombre: '',
        apellidos: '',
        cedula: '',
        email: '',
        correo: '',
        password: '',
        telefono: '',
        fecha_nacimiento: '',
        sexo: '',
        nacionalidad: '',
        tipo_documento: '',
        canton: '',
        parroquia: '',
        barrio: '',
        direccion: '',
      })
      setMostrarInscripcionManual(false)
      cargarEstudiantesCurso(cursoSeleccionado.id)
      actualizarCambiosPendientes()
    } catch (error: any) {
      console.error('Error inscribiendo estudiante:', error)
      Alert.alert('Error', error.response?.data?.message || 'No se pudo inscribir al estudiante')
    } finally {
      setInscribiendo(false)
    }
  }

  const subirArchivoExcel = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'],
      })

      if (result.assets && result.assets.length > 0) {
        setCargandoExcel(true)
        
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
          setCargandoExcel(false)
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
          const sexo = String(row.sexo || '').trim().toLowerCase()
          const nacionalidad = String(row.nacionalidad || '').trim()
          const tipo_documento = String(row.tipo_documento || '').trim().toLowerCase()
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
          setCargandoExcel(false)
          return
        }

        if (estudiantesData.length === 0) {
          Alert.alert('Error', 'No se encontraron estudiantes válidos en el archivo')
          setCargandoExcel(false)
          return
        }

        if (tieneConexion) {
          // Con conexión: enviar al API e importar
          const importResponse = await api.post(`/cursos/${cursoSeleccionado.id}/importar-excel`, {
            estudiantes: estudiantesData,
          })

          if (importResponse.data.inscritos === 0 && importResponse.data.ya_inscritos > 0) {
            Alert.alert('Información', 'Estudiantes ya inscriptos en el curso')
            setCargandoExcel(false)
            return
          }

          let mensajeExito = `${importResponse.data.inscritos} estudiante(s) inscrito(s) correctamente`
          if (importResponse.data.ya_inscritos > 0) {
            mensajeExito += `\n${importResponse.data.ya_inscritos} ya estaban inscritos`
          }
          
          Alert.alert('Éxito', mensajeExito)
        } else {
          // Sin conexión: guardar localmente y marcar como pendiente
          const idsEstudiantes: number[] = []
          for (const est of estudiantesData) {
            try {
              const idEstudiante = await guardarEstudianteLocal(est)
              idsEstudiantes.push(idEstudiante)
              await inscribirEstudianteLocal(cursoSeleccionado.id, idEstudiante)
            } catch (localError) {
              console.error('Error guardando estudiante localmente:', localError)
            }
          }

          await guardarCambiosPendientes('importar_excel', {
            curso_id: cursoSeleccionado.id,
            estudiantes: estudiantesData,
            timestamp: new Date().toISOString()
          })

          Alert.alert(
            'Guardado Localmente',
            `${estudiantesData.length} estudiante(s) se guardaron localmente. Se sincronizarán cuando haya conexión a Internet.`
          )
        }
        
        await new Promise(resolve => setTimeout(resolve, 2000))
        
        setEstudiantesCurso([])
        await cargarEstudiantesCurso(cursoSeleccionado.id)
        actualizarCambiosPendientes()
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
      setCargandoExcel(false)
    }
  }

  // ASISTENCIA 

  const verificarAsistenciaDelDia = async (cursoId: number): Promise<boolean> => {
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

  const cargarAsistencias = async (cursoId: number, yaLimpioAsistencia: boolean = false) => {
    setCargandoAsistencia(true)
    try {
      const fecha = fechaAsistencia.toISOString().split('T')[0]
      const conexion = await verificarConexion()
      
      
      console.log('Abriendo modal de asistencia - limpiando checkboxes')
      setAsistenciasGuardadas({})
      setNotasAsistencia({})
      
      setAsistenciasData(
        estudiantesCurso.map((est: any) => ({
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

  const guardarAsistencia = async () => {
    try {
      setCargandoAsistencia(true)
      const fecha = fechaAsistencia.toISOString().split('T')[0]
      const asistenciasParaGuardar = asistenciasData.map((a: any) => ({
        estudiante_id: a.estudiante_id,
        presente: asistenciasGuardadas[a.estudiante_id] || false,
        nota: notasAsistencia[a.estudiante_id] || null
      }))

      if (tieneConexion) {
        await api.post(`/cursos/${cursoSeleccionado.id}/asistencias`, {
          fecha,
          asistencias: asistenciasParaGuardar
        })
        Alert.alert('Éxito', 'Asistencia guardada correctamente')
        
        await cargarHistorialAsistencias(cursoSeleccionado.id)
      } else {
        await guardarAsistenciasLocal(cursoSeleccionado.id, fecha, asistenciasParaGuardar)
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

  const cargarHistorialAsistencias = async (cursoId: number) => {
    try {
      const response = await api.get(`/cursos/${cursoId}/asistencias/historial`)
      const historial = Array.isArray(response.data) ? response.data : Object.values(response.data)
      setHistorialAsistencias(historial)
    } catch (error: any) {
      console.warn('Error cargando historial del servidor, intentando caché local:', error.message)
      try {
        const historialLocal = await obtenerHistorialAsistenciasLocal(cursoId)
        console.log('Historial cargado desde caché local (profesor):', historialLocal)
        setHistorialAsistencias(historialLocal)
      } catch (cacheError) {
        console.error('Error cargando historial desde caché:', cacheError)
      }
    }
  }

  const descargarAsistenciaExcel = async (registro: any) => {
    try {
      setCargandoAsistencia(true)
      
      const datos = registro.estudiantes.map((est: any) => ({
        'Nombre': est.nombre,
        'Cédula': est.cedula,
        'Estado': est.presente ? 'Presente' : 'Ausente',
        'Nota': est.nota || '-'
      }))

      const ws = XLSX.utils.json_to_sheet(datos)
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Asistencia')

      ws['!cols'] = [{ wch: 30 }, { wch: 15 }, { wch: 15 }, { wch: 20 }]

      const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' })
      
      const message = `Reporte de Asistencia - ${registro.fecha_formateada}\n\nPresentes: ${registro.presentes}\nAusentes: ${registro.ausentes}\nTotal: ${registro.total}`
      
      await Share.share({
        message: message,
        title: `Asistencia_${registro.fecha}`,
        url: 'data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,' + wbout,
      })

      Alert.alert('Éxito', 'Asistencia exportada a Excel correctamente')
    } catch (error) {
      console.error('Error descargando Excel:', error)
      Alert.alert('Error', 'No se pudo descargar el archivo Excel')
    } finally {
      setCargandoAsistencia(false)
    }
  }

  const descargarAsistenciaPDF = async (registro: any) => {
    try {
      setCargandoAsistencia(true)
      
      const asistenciasPorEstudiante: { [key: number]: { presentes: number; ausentes: number } } = {}
      
      historialAsistencias.forEach((hist: any) => {
        hist.estudiantes.forEach((est: any) => {
          if (!asistenciasPorEstudiante[est.estudiante_id]) {
            asistenciasPorEstudiante[est.estudiante_id] = { presentes: 0, ausentes: 0 }
          }
          if (est.presente) {
            asistenciasPorEstudiante[est.estudiante_id].presentes++
          } else {
            asistenciasPorEstudiante[est.estudiante_id].ausentes++
          }
        })
      })
      
      const asistenciasData = registro.estudiantes.map((est: any) => {
        const totales = asistenciasPorEstudiante[est.estudiante_id] || { presentes: 0, ausentes: 0 }
        const total = totales.presentes + totales.ausentes
        const porcentaje = total > 0 ? Math.round((totales.presentes / total) * 100) : 0
        
        return {
          nombre: est.nombre,
          cedula: est.cedula,
          presentes: totales.presentes,
          ausentes: totales.ausentes,
          porcentaje: porcentaje,
        }
      })
      
      const resultado = await generarPDFReal(
        {
          id: cursoSeleccionado?.id,
          nombre: cursoSeleccionado?.nombre || 'Curso sin nombre',
          profesor_nombre: perfil?.nombre,
        },
        asistenciasData
      )
      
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

  const descargarHistorialCompletoPDF = async () => {
    try {
      setCargandoAsistencia(true)
      
      const asistenciasPorEstudiante: { [key: number]: { nombre: string; cedula: string; presentes: number; ausentes: number } } = {}
      
      historialAsistencias.forEach((hist: any) => {
        hist.estudiantes.forEach((est: any) => {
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
      })
      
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
          id: cursoSeleccionado?.id,
          nombre: cursoSeleccionado?.nombre || 'Curso sin nombre',
          profesor_nombre: perfil?.nombre,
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

  const generarPDFHistorial = async (registro: any) => {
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

  const handleLogout = () => {
    Alert.alert('Cerrar Sesión', '¿Estás seguro de que deseas cerrar sesión?', [
      { text: 'Cancelar', onPress: () => {} },
      {
        text: 'Cerrar Sesión',
        onPress: () => router.replace('/'),
      },
    ])
  }

  if (cargando) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color="#155BB4" />
      </View>
    )
  }

  if (profesorDesactivado) {
    return (
      <Modal visible={true} transparent animationType="fade">
        <View style={[styles.container, styles.centeredOverlay]}>
          <View style={styles.desactivadoModal}>
            <Text style={styles.desactivadoTitle}>Cuenta Desactivada</Text>
            <Text style={styles.desactivadoMessage}>
              Su cuenta ha sido desactivada. Por favor, comuníquese con el administrador para más información.
            </Text>
            <TouchableOpacity 
              style={styles.desactivadoLogoutBtn}
              onPress={handleLogout}
            >
              <Text style={styles.desactivadoLogoutText}>Cerrar Sesión</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    )
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top, backgroundColor: tieneConexion ? '#155BB4' : '#ff6f00' }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>Profesor</Text>
          {!tieneConexion && (
            <Text style={{ color: '#fff', fontSize: 11, marginTop: 2 }} numberOfLines={1}>🔴 Sin conexión</Text>
          )}
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Text style={styles.logoutText} numberOfLines={1}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </View>

      <View style={[
        styles.statusBanner,
        { backgroundColor: tieneConexion ? '#d4edda' : '#f8d7da' }
      ]}>
        <Text style={[
          styles.statusText,
          { color: tieneConexion ? '#155724' : '#721c24' }
        ]}>
          {tieneConexion ? ' Online' : ' Modo Sin conexión'}
          {cambiosPendientes > 0 && ` • ${cambiosPendientes} cambio(s) pendiente(s)`}
        </Text>
      </View>

      <ScrollView style={styles.content}>
        {activeTab === 'dashboard' && (
          <View style={styles.seccion}>
            <Text style={styles.tituloSeccion}>Dashboard</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>{estadisticas.cursos.total}</Text>
                <Text style={styles.statLabel}>Total Cursos</Text>
                <View style={{marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#e0e0e0'}}>
                  <Text style={{fontSize: 12, color: '#4CAF50', fontWeight: '600'}}>Activos: {estadisticas.cursos.activos}</Text>
                  <Text style={{fontSize: 12, color: '#FF9800', fontWeight: '600', marginTop: 4}}>Terminados: {estadisticas.cursos.terminados}</Text>
                </View>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>{estadisticas.estudiantes}</Text>
                <Text style={styles.statLabel}>Estudiantes</Text>
                <Text style={{fontSize: 12, color: '#666', marginTop: 8, fontWeight: '500'}}>estudiantes inscritos</Text>
              </View>
            </View>
          </View>
        )}

        {activeTab === 'cursos' && (
          <View style={styles.seccion}>
            <Text style={styles.tituloSeccion}>Mis Cursos</Text>

            <TextInput
              style={styles.input}
              placeholder="Buscar por nombre o descripción..."
              value={busquedaCursos}
              onChangeText={setBusquedaCursos}
              placeholderTextColor="#95a5a6"
            />

            <View style={styles.filtroContainer}>
              <TouchableOpacity
                style={[
                  styles.filtroButton,
                  filtroAvanzadoCursos.estado === 'activo' && styles.filtroButtonActive,
                ]}
                onPress={() => setFiltroAvanzadoCursos({ ...filtroAvanzadoCursos, estado: 'activo' })}
              >
                <Text
                  style={[
                    styles.filtroButtonText,
                    filtroAvanzadoCursos.estado === 'activo' && styles.filtroButtonTextActive,
                  ]}
                >
                  Activos
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.filtroButton,
                  filtroAvanzadoCursos.estado === 'terminado' && styles.filtroButtonActive,
                ]}
                onPress={() => setFiltroAvanzadoCursos({ ...filtroAvanzadoCursos, estado: 'terminado' })}
              >
                <Text
                  style={[
                    styles.filtroButtonText,
                    filtroAvanzadoCursos.estado === 'terminado' && styles.filtroButtonTextActive,
                  ]}
                >
                  Terminados
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.filtroButton,
                  filtroAvanzadoCursos.estado === 'todos' && styles.filtroButtonActive,
                ]}
                onPress={() => setFiltroAvanzadoCursos({ ...filtroAvanzadoCursos, estado: 'todos' })}
              >
                <Text
                  style={[
                    styles.filtroButtonText,
                    filtroAvanzadoCursos.estado === 'todos' && styles.filtroButtonTextActive,
                  ]}
                >
                  Todos
                </Text>
              </TouchableOpacity>
            </View>

            {cursosLoading ? (
              <ActivityIndicator size="large" color="#155BB4" />
            ) : cursosFiltrados.length === 0 ? (
              <View style={styles.listPlaceholder}>
                <Text style={styles.placeholderText}>
                  No hay cursos que coincidan con tu búsqueda
                </Text>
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
                    >
                      <View style={styles.cursoHeader}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cursoNombre}>{curso.nombre}</Text>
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
                              ? 'Activo'
                              : curso.estado === 'terminado'
                              ? 'Terminado'
                              : 'Archivado'}
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.cursoDesc}>{curso.descripcion}</Text>

                      <View style={styles.cursoDetalles}>
                        <Text style={styles.detalleText}>Duración: {curso.duracion_horas} horas</Text>
                        <Text style={styles.detalleText}>{curso.horarios?.length || 0} horarios</Text>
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

        {activeTab === 'perfil' && (
          <View style={styles.seccion}>
            <Text style={styles.tituloSeccion}>Mi Perfil</Text>

            <View style={styles.infoCard}>
              <Text style={styles.label}>Nombre</Text>
              <Text style={styles.valor}>{perfil?.name}</Text>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.label}>Correo</Text>
              <Text style={styles.valor}>{perfil?.email}</Text>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.label}>Teléfono</Text>
              <Text style={styles.valor}>{perfil?.telefono || 'No proporcionado'}</Text>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.label}>Especialidad</Text>
              <Text style={styles.valor}>{perfil?.especialidad || 'No proporcionada'}</Text>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.label}>Biografía</Text>
              <Text style={styles.valor}>{perfil?.biografia || 'No proporcionada'}</Text>
            </View>

            <TouchableOpacity
              style={styles.botonEditar}
              onPress={() => setEditandoPerfil(true)}
            >
              <Text style={styles.botonEditarTexto}>Editar Perfil</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <View style={[styles.bottomNav, { paddingBottom: insets.bottom }]}>
        <TouchableOpacity
          style={[styles.navItem, activeTab === 'dashboard' && styles.navItemActive]}
          onPress={() => setActiveTab('dashboard')}
          activeOpacity={0.7}
        >
          <View style={[styles.navIconContainer, activeTab === 'dashboard' && styles.navIconContainerActive]}>
            <View style={{ position: 'relative', width: 20, height: 16 }}>
              <View style={{ position: 'absolute', bottom: 0, left: 0, width: 20, height: 1, backgroundColor: '#155BB4' }} />
              <View style={{ position: 'absolute', bottom: 0, left: 0, width: 1, height: 16, backgroundColor: '#155BB4' }} />
              <View style={{ position: 'absolute', bottom: 10, left: 3, width: 8, height: 1, backgroundColor: '#155BB4', transform: [{ rotate: '45deg' }] }} />
              <View style={{ position: 'absolute', bottom: 5, right: 3, width: 8, height: 1, backgroundColor: '#155BB4', transform: [{ rotate: '-45deg' }] }} />
            </View>
          </View>
          <Text style={[styles.navText, activeTab === 'dashboard' && styles.navTextActive]}>
            Dashboard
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
          style={[styles.navItem, activeTab === 'perfil' && styles.navItemActive]}
          onPress={() => setActiveTab('perfil')}
          activeOpacity={0.7}
        >
          <View style={[styles.navIconContainer, activeTab === 'perfil' && styles.navIconContainerActive]}>
            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#155BB4', marginBottom: 2 }} />
              <View style={{ width: 14, height: 8, borderRadius: 4, backgroundColor: '#155BB4' }} />
            </View>
          </View>
          <Text style={[styles.navText, activeTab === 'perfil' && styles.navTextActive]}>
            Mi Perfil
          </Text>
        </TouchableOpacity>
      </View>

      <Modal visible={mostrarComplecionPerfil} transparent animationType="fade" onRequestClose={() => setMostrarComplecionPerfil(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20, maxHeight: '90%' }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalTitulo}>Completa tu Perfil</Text>
              <Text style={{ fontSize: 13, color: '#7f8c8d', marginBottom: 16 }}>
                Necesitamos algunos datos adicionales para completar tu perfil. Por favor completa los campos requeridos.
              </Text>

              <TextInput
                style={styles.input}
                placeholder="Teléfono *"
                value={datosEdicion.telefono}
                onChangeText={(text) => setDatosEdicion({ ...datosEdicion, telefono: text })}
                placeholderTextColor="#95a5a6"
                keyboardType="phone-pad"
              />

              <Text style={styles.label}>Teléfono</Text>
              <TextInput
                style={styles.input}
                placeholder="Teléfono *"
                value={datosEdicion.telefono}
                onChangeText={(text) => setDatosEdicion({ ...datosEdicion, telefono: text })}
                placeholderTextColor="#95a5a6"
                keyboardType="phone-pad"
              />

              <Text style={styles.label}>Especialidad</Text>
              <TextInput
                style={styles.input}
                placeholder="Especialidad *"
                value={datosEdicion.especialidad}
                onChangeText={(text) => setDatosEdicion({ ...datosEdicion, especialidad: text })}
                placeholderTextColor="#95a5a6"
              />

              <Text style={styles.label}>Biografía</Text>
              <TextInput
                style={[styles.input, { height: 100, marginBottom: 20 }]}
                placeholder="Biografía"
                value={datosEdicion.biografia}
                onChangeText={(text) => setDatosEdicion({ ...datosEdicion, biografia: text })}
                placeholderTextColor="#95a5a6"
                multiline
                textAlignVertical="top"
              />

              <TouchableOpacity
                style={[styles.botonGuardar, guardando && styles.botonGuardarDeshabilitado]}
                onPress={actualizarPerfil}
                disabled={guardando}
              >
                <Text style={styles.botonGuardarTexto}>
                  {guardando ? 'Guardando...' : 'Completar Perfil'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={editandoPerfil} transparent animationType="slide" onRequestClose={() => setEditandoPerfil(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20 }]}>
            <Text style={styles.modalTitulo}>Editar Perfil</Text>

            <Text style={styles.label}>Teléfono</Text>
            <TextInput
              style={styles.input}
              placeholder="Teléfono *"
              value={datosEdicion.telefono}
              onChangeText={(text) => setDatosEdicion({ ...datosEdicion, telefono: text })}
              placeholderTextColor="#95a5a6"
            />

            <Text style={styles.label}>Especialidad</Text>
            <TextInput
              style={styles.input}
              placeholder="Especialidad *"
              value={datosEdicion.especialidad}
              onChangeText={(text) => setDatosEdicion({ ...datosEdicion, especialidad: text })}
              placeholderTextColor="#95a5a6"
            />

            <Text style={styles.label}>Biografía</Text>
            <TextInput
              style={[styles.input, { height: 100 }]}
              placeholder="Biografía"
              value={datosEdicion.biografia}
              onChangeText={(text) => setDatosEdicion({ ...datosEdicion, biografia: text })}
              placeholderTextColor="#95a5a6"
              multiline
              textAlignVertical="top"
            />

            <View style={styles.botonesModal}>
              <TouchableOpacity
                style={styles.botonCancelar}
                onPress={() => setEditandoPerfil(false)}
                disabled={guardando}
              >
                <Text style={styles.botonCancelarTexto}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.botonGuardar, guardando && styles.botonGuardarDeshabilitado]}
                onPress={actualizarPerfil}
                disabled={guardando}
              >
                <Text style={styles.botonGuardarTexto}>
                  {guardando ? 'Guardando...' : 'Guardar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={mostrarDetallesCurso} transparent animationType="slide" onRequestClose={() => setMostrarDetallesCurso(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20, maxHeight: '95%' }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.modalTitulo}>{cursoSeleccionado?.nombre}</Text>
              <TouchableOpacity onPress={() => setMostrarDetallesCurso(false)}>
                <Text style={{ fontSize: 24, color: '#7f8c8d' }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.botonesGridCompleta}>
                <TouchableOpacity 
                  style={styles.botonGridTransparente}
                  onPress={() => setMostrarInscripcionManual(true)}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center', width: '100%' }}>
                    <View style={{ position: 'relative', width: 18, height: 18, alignItems: 'center', flexShrink: 0 }}>
                      {/* Cabeza */}
                      <View style={{ width: 7, height: 7, borderRadius: 3.5, borderWidth: 1.5, borderColor: '#155BB4', marginBottom: 2 }} />
                      {/* Cuerpo */}
                      <View style={{ width: 10, height: 6, borderWidth: 1.5, borderColor: '#155BB4', borderRadius: 1, marginBottom: 1 }} />
                      {/* Plus */}
                      <View style={{ position: 'absolute', right: -2, bottom: 2, width: 6, height: 6, borderWidth: 1.5, borderColor: '#155BB4', borderRadius: 1, alignItems: 'center', justifyContent: 'center' }}>
                        <View style={{ width: 3, height: 1, backgroundColor: '#155BB4' }} />
                      </View>
                    </View>
                    <Text style={[styles.botonGridTexto, { textAlign: 'center', flex: 1 }]}>Inscribir Estudiante</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.botonGridTransparente}
                  onPress={subirArchivoExcel}
                  disabled={cargandoExcel}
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
                      {cargandoExcel ? 'Cargando...' : 'Inscribir por Excel'}
                    </Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.botonGridTransparente}
                  disabled={cursoSeleccionado?.estado === 'terminado'}
                  onPress={() => {
                    if (cursoSeleccionado?.estado === 'terminado') {
                      Alert.alert('No permitido', 'No se puede registrar asistencia en cursos terminados')
                      return
                    }
                    setAsistenciasGuardadas({})
                    setNotasAsistencia({})
                    setFechaAsistenciaTexto(new Date().toISOString().split('T')[0])
                    setFechaAsistencia(new Date())
                    cargarEstudiantesCurso(cursoSeleccionado.id)
                    cargarAsistencias(cursoSeleccionado.id)
                    setModalAsistencia(true)
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center', width: '100%', opacity: cursoSeleccionado?.estado === 'terminado' ? 0.5 : 1 }}>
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
                    cargarHistorialAsistencias(cursoSeleccionado.id)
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
              </View>

              {/* Información del curso */}
              <View style={styles.infoCard}>
                <Text style={styles.label}>Descripción</Text>
                <Text style={styles.valor}>{cursoSeleccionado?.descripcion}</Text>
              </View>

              {cursoSeleccionado?.profesor && (
                <View style={styles.infoCard}>
                  <Text style={styles.label}>Profesor</Text>
                  <Text style={styles.valor}>{cursoSeleccionado.profesor.name}</Text>
                </View>
              )}

              <View style={styles.infoCard}>
                <Text style={styles.label}>Duración</Text>
                <Text style={styles.valor}>{cursoSeleccionado?.duracion_horas} horas</Text>
              </View>

              {cursoSeleccionado?.horarios && cursoSeleccionado.horarios.length > 0 && (
                <View style={styles.infoCard}>
                  <Text style={styles.label}>Horarios</Text>
                  {cursoSeleccionado.horarios.map((h: any, idx: number) => (
                    <Text key={idx} style={styles.valor}>
                      {h.dia}: {h.hora_inicio} - {h.hora_fin}
                    </Text>
                  ))}
                </View>
              )}

              <View style={{ marginTop: 20 }}>
                <Text style={[styles.modalTitulo, { fontSize: 16 }]}>
                  Estudiantes Inscritos ({estudiantesCurso.length})
                </Text>

                {cargandoEstudiantes ? (
                  <ActivityIndicator size="large" color="#155BB4" style={{ marginTop: 20 }} />
                ) : estudiantesCurso.length === 0 ? (
                  <View style={styles.listPlaceholder}>
                    <Text style={styles.placeholderText}>No hay estudiantes inscritos</Text>
                  </View>
                ) : (
                  <View style={{ marginTop: 12 }}>
                    {estudiantesCurso.map((estudiante: any) => (
                      <View key={estudiante.id} style={styles.estudianteCard}>
                        <View>
                          <Text style={styles.estudianteName}>{estudiante.nombre}</Text>
                          <Text style={styles.estudianteDetail}>Cédula: {estudiante.cedula}</Text>
                          {estudiante.correo && (
                            <Text style={styles.estudianteDetail}>{estudiante.correo}</Text>
                          )}
                          {estudiante.telefono && (
                            <Text style={styles.estudianteDetail}>{estudiante.telefono}</Text>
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
                                      await api.post(`/cursos/${cursoSeleccionado.id}/desincribir`, {
                                        estudiante_id: estudiante.id,
                                      })
                                      Alert.alert('Éxito', 'Estudiante removido del curso')
                                      cargarEstudiantesCurso(cursoSeleccionado.id)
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

      {/* Modal Inscribir Estudiante */}
      <Modal visible={mostrarInscripcionManual} transparent animationType="fade" onRequestClose={() => setMostrarInscripcionManual(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20, maxHeight: '90%' }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={styles.modalTitulo}>Inscribir Estudiante</Text>
              <TouchableOpacity onPress={() => setMostrarInscripcionManual(false)}>
                <Text style={{ fontSize: 24, color: '#7f8c8d' }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <TextInput
                style={styles.input}
                placeholder="Nombre *"
                value={datosNuevoEstudiante.nombre}
                onChangeText={(text) => setDatosNuevoEstudiante({ ...datosNuevoEstudiante, nombre: text })}
                placeholderTextColor="#95a5a6"
              />

              <TextInput
                style={styles.input}
                placeholder="Apellidos *"
                value={datosNuevoEstudiante.apellidos}
                onChangeText={(text) => setDatosNuevoEstudiante({ ...datosNuevoEstudiante, apellidos: text })}
                placeholderTextColor="#95a5a6"
              />

              <TextInput
                style={styles.input}
                placeholder="Cédula *"
                value={datosNuevoEstudiante.cedula}
                onChangeText={(text) => setDatosNuevoEstudiante({ ...datosNuevoEstudiante, cedula: text })}
                placeholderTextColor="#95a5a6"
              />

              <TextInput
                style={styles.input}
                placeholder="Email *"
                value={datosNuevoEstudiante.email}
                onChangeText={(text) => setDatosNuevoEstudiante({ ...datosNuevoEstudiante, email: text })}
                placeholderTextColor="#95a5a6"
                keyboardType="email-address"
              />

              <TextInput
                style={styles.input}
                placeholder="Teléfono (0912345678) *"
                value={datosNuevoEstudiante.telefono}
                onChangeText={(text) => {
                  const soloDigitos = text.replace(/\D/g, '')
                  setDatosNuevoEstudiante({ ...datosNuevoEstudiante, telefono: soloDigitos.slice(0, 10) })
                }}
                placeholderTextColor="#95a5a6"
                keyboardType="phone-pad"
                maxLength={10}
              />

              <TextInput
                style={styles.input}
                placeholder="Fecha de Nacimiento (YYYY-MM-DD) *"
                value={datosNuevoEstudiante.fecha_nacimiento}
                onChangeText={(text) => setDatosNuevoEstudiante({ ...datosNuevoEstudiante, fecha_nacimiento: text })}
                placeholderTextColor="#95a5a6"
              />

              <View style={{ marginVertical: 8, borderBottomWidth: 1, borderBottomColor: '#e0e0e0' }}>
                <Text style={{ fontSize: 12, color: '#7f8c8d', marginBottom: 8, fontWeight: '600' }}>Sexo *</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {['Masculino', 'Femenino', 'Otro'].map((sexo) => (
                    <TouchableOpacity
                      key={sexo}
                      style={[
                        styles.botonsexo,
                        datosNuevoEstudiante.sexo === sexo.toLowerCase() && styles.botonSexoSeleccionado,
                      ]}
                      onPress={() => setDatosNuevoEstudiante({ ...datosNuevoEstudiante, sexo: sexo.toLowerCase() })}
                    >
                      <Text style={{ color: datosNuevoEstudiante.sexo === sexo.toLowerCase() ? '#fff' : '#333' }}>{sexo}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TextInput
                style={styles.input}
                placeholder="Nacionalidad *"
                value={datosNuevoEstudiante.nacionalidad}
                onChangeText={(text) => setDatosNuevoEstudiante({ ...datosNuevoEstudiante, nacionalidad: text })}
                placeholderTextColor="#95a5a6"
              />

              <View style={{ marginVertical: 8, borderBottomWidth: 1, borderBottomColor: '#e0e0e0' }}>
                <Text style={{ fontSize: 12, color: '#7f8c8d', marginBottom: 8, fontWeight: '600' }}>Tipo de Documento *</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {['Cédula', 'RUC'].map((tipo) => (
                    <TouchableOpacity
                      key={tipo}
                      style={[
                        styles.botonTipo,
                        datosNuevoEstudiante.tipo_documento === tipo.toLowerCase() && styles.botonTipoSeleccionado,
                      ]}
                      onPress={() => setDatosNuevoEstudiante({ ...datosNuevoEstudiante, tipo_documento: tipo.toLowerCase() })}
                    >
                      <Text style={{ color: datosNuevoEstudiante.tipo_documento === tipo.toLowerCase() ? '#fff' : '#333' }}>{tipo}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TextInput
                style={styles.input}
                placeholder="Cantón *"
                value={datosNuevoEstudiante.canton}
                onChangeText={(text) => setDatosNuevoEstudiante({ ...datosNuevoEstudiante, canton: text })}
                placeholderTextColor="#95a5a6"
              />

              <TextInput
                style={styles.input}
                placeholder="Parroquia *"
                value={datosNuevoEstudiante.parroquia}
                onChangeText={(text) => setDatosNuevoEstudiante({ ...datosNuevoEstudiante, parroquia: text })}
                placeholderTextColor="#95a5a6"
              />

              <TextInput
                style={styles.input}
                placeholder="Barrio *"
                value={datosNuevoEstudiante.barrio}
                onChangeText={(text) => setDatosNuevoEstudiante({ ...datosNuevoEstudiante, barrio: text })}
                placeholderTextColor="#95a5a6"
              />

              <TextInput
                style={styles.input}
                placeholder="Dirección *"
                value={datosNuevoEstudiante.direccion}
                onChangeText={(text) => setDatosNuevoEstudiante({ ...datosNuevoEstudiante, direccion: text })}
                placeholderTextColor="#95a5a6"
              />

              <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
                <TouchableOpacity
                  style={[styles.botonCancelar, { flex: 1 }]}
                  onPress={() => {
                    setMostrarInscripcionManual(false)
                    setDatosNuevoEstudiante({
                      nombre: '',
                      apellidos: '',
                      cedula: '',
                      email: '',
                      correo: '',
                      password: '',
                      telefono: '',
                      fecha_nacimiento: '',
                      sexo: '',
                      nacionalidad: '',
                      tipo_documento: '',
                      canton: '',
                      parroquia: '',
                      barrio: '',
                      direccion: '',
                    })
                  }}
                  disabled={inscribiendo}
                >
                  <Text style={styles.botonCancelarTexto}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.botonGuardar, inscribiendo && styles.botonGuardarDeshabilitado, { flex: 1 }]}
                  onPress={inscribirEstudianteManual}
                  disabled={inscribiendo}
                >
                  <Text style={styles.botonGuardarTexto}>
                    {inscribiendo ? 'Inscribiendo...' : 'Inscribir'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={modalAsistencia} transparent animationType="fade" onRequestClose={() => setModalAsistencia(false)}>
        <View style={[styles.modalOverlay, { backgroundColor: 'rgba(0, 0, 0, 0.5)' }]}>
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20, maxHeight: '90%' }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <View>
                <Text style={styles.modalTitulo}>Registrar Asistencia</Text>
                <Text style={{ fontSize: 12, color: '#7f8c8d', marginTop: 4 }}>
                  📅 {fechaAsistencia.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setModalAsistencia(false)}>
                <Text style={{ fontSize: 24, color: '#7f8c8d' }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Resumen Asistencia */}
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

              <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                <TouchableOpacity
                  style={[styles.botonCancelar, { flex: 1 }]}
                  onPress={() => setModalAsistencia(false)}
                >
                  <Text style={styles.botonCancelarTexto}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.botonGuardar, cargandoAsistencia && styles.botonGuardarDeshabilitado, { flex: 1 }]}
                  onPress={guardarAsistencia}
                  disabled={cargandoAsistencia}
                >
                  <Text style={styles.botonGuardarTexto}>
                    {cargandoAsistencia ? '' : tieneConexion ? 'Guardar' : 'Guardar Local'}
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
              <TouchableOpacity
                style={[styles.botonSecundario, { marginBottom: 12, marginTop: 12 }]}
                onPress={descargarHistorialCompletoPDF}
                disabled={cargandoAsistencia || historialAsistencias.length === 0}
              >
                <Text style={styles.botonSecundarioTexto}>
                  {cargandoAsistencia ? 'Descargando...' : 'Descargar Historial Completo (PDF)'}
                </Text>
              </TouchableOpacity>

              {cargandoAsistencia ? (
                <ActivityIndicator size="large" color="#155BB4" style={{ marginTop: 20 }} />
              ) : historialFiltrado.length === 0 ? (
                <View style={styles.listPlaceholder}>
                  <Text style={styles.placeholderText}>No hay registros que coincidan con los filtros</Text>
                </View>
              ) : (
                <View>
                  {historialFiltrado.map((registro: any, idx: number) => (
                    <TouchableOpacity 
                      key={idx}
                      onPress={() => {
                        setRegistroSeleccionadoDetalles(registro)
                        setModalDetallesHistorial(true)
                      }}
                      style={[styles.infoCard, { backgroundColor: '#fff', borderLeftWidth: 4, borderLeftColor: '#155BB4' }]}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.label, { fontSize: 14, fontWeight: '700', color: '#155BB4' }]}>
                            {registro.fecha_formateada}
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

      {/* Modal Detalles del Historial */}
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

                  {/* Botón Descargar */}
                  <TouchableOpacity
                    style={[styles.botonSecundario, { marginBottom: 16 }]}
                    onPress={() => {
                      setRegistroSeleccionadoDescarga(registroSeleccionadoDetalles)
                      setModalDescargarAsistencia(true)
                    }}
                  >
                    <Text style={styles.botonSecundarioTexto}>Descargar Asistencia</Text>
                  </TouchableOpacity>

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

      {/* Modal Descargar Asistencia */}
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
              style={[styles.botonSecundario, { marginBottom: 10 }]}
              onPress={() => {
                if (registroSeleccionadoDescarga) {
                  descargarAsistenciaPDF(registroSeleccionadoDescarga)
                  setModalDescargarAsistencia(false)
                }
              }}
              disabled={cargandoAsistencia}
            >
              <Text style={styles.botonSecundarioTexto}>
                {cargandoAsistencia ? 'Descargando...' : 'Descargar como PDF'}
              </Text>
            </TouchableOpacity>

            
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
  logoutText: { color: '#fff', fontWeight: '600', fontSize: 12 },
  statusBanner: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.primaryLight,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    color: COLORS.primary,
  },
  content: { flex: 1, paddingBottom: 80 },
  seccion: { 
    padding: 16,
  },
  tituloSeccion: { 
    fontSize: 20, 
    fontWeight: '700', 
    marginBottom: 16, 
    color: COLORS.primary,
    letterSpacing: 0.3,
  },
  bienvenida: { 
    fontSize: 16, 
    color: COLORS.textSecondary, 
    marginBottom: 20,
    lineHeight: 24,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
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
  tarjeta: {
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
  tarjetaTitulo: { 
    fontSize: 15, 
    fontWeight: '600', 
    color: COLORS.primary, 
    marginBottom: 10 
  },
  tarjetaContenido: { 
    fontSize: 14, 
    color: COLORS.text, 
    marginBottom: 6,
    lineHeight: 20,
  },
  cursoBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  cursoBadgeTexto: { 
    fontSize: 12, 
    color: COLORS.primary, 
    fontWeight: '600' 
  },
  cursoDetalle: { 
    fontSize: 13, 
    color: COLORS.textSecondary, 
    marginBottom: 6 
  },
  cursoBoton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    marginTop: 10,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cursoBotonTexto: { 
    color: '#fff', 
    fontWeight: '600', 
    fontSize: 13, 
    textAlign: 'center' 
  },
  infoCard: {
    backgroundColor: '#f8fbfd',
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
  },
  label: { 
    fontSize: 12, 
    fontWeight: '600', 
    color: COLORS.textSecondary, 
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  valor: { 
    fontSize: 15, 
    fontWeight: '500', 
    color: COLORS.text,
    lineHeight: 22,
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
  botonEditar: {
    backgroundColor: COLORS.primary,
    marginTop: 20,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  botonEditarTexto: { 
    color: '#fff', 
    fontWeight: '700', 
    fontSize: 16 
  },
  opcionCard: {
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
  opcionTitulo: { 
    fontSize: 16, 
    fontWeight: '600', 
    color: COLORS.text, 
    marginBottom: 6 
  },
  opcionDesc: { 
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
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
  },
  modalTitulo: { 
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
  botonesModal: { flexDirection: 'row', gap: 12, marginTop: 8 },
  botonCancelar: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  botonCancelarTexto: { 
    textAlign: 'center', 
    color: COLORS.textSecondary, 
    fontWeight: '600',
    fontSize: 14,
  },
  botonGuardar: { 
    flex: 1, 
    backgroundColor: COLORS.primary, 
    paddingVertical: 14, 
    borderRadius: 10,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  botonGuardarDeshabilitado: { backgroundColor: COLORS.textTertiary },
  botonGuardarTexto: { 
    textAlign: 'center', 
    color: '#fff', 
    fontWeight: '700',
    fontSize: 14,
  },
  filtroContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  filtroButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  filtroButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  filtroButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filtroButtonTextActive: {
    color: '#fff',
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
    marginBottom: 8,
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
  horariosContainer: {
    backgroundColor: '#f8fbfd',
    padding: 12,
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  horarioText: {
    fontSize: 12,
    color: COLORS.text,
    marginBottom: 6,
    fontWeight: '500',
  },
  botonPrimario: {
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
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
  botonSecundario: {
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  botonSecundarioTexto: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  estudianteCard: {
    backgroundColor: '#f8fbfd',
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    marginBottom: 2,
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
  centeredOverlay: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  desactivadoModal: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 32,
    marginHorizontal: 30,
    alignItems: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  desactivadoTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.danger,
    marginBottom: 16,
    textAlign: 'center',
  },
  desactivadoMessage: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginBottom: 28,
    textAlign: 'center',
    lineHeight: 24,
  },
  desactivadoLogoutBtn: {
    backgroundColor: COLORS.danger,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 10,
    minWidth: 150,
    alignItems: 'center',
  },
  desactivadoLogoutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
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
  botonsexo: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#bdc3c7',
    backgroundColor: '#ecf0f1',
  },
  botonSexoSeleccionado: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  botonTipo: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#bdc3c7',
    backgroundColor: '#ecf0f1',
  },
  botonTipoSeleccionado: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
})
