// @ts-ignore
import NetInfo from '@react-native-community/netinfo'
import { api } from '../api'
import {
  guardarCambiosPendientes,
  obtenerCambiosPendientes,
  limpiarCambiosPendientes,
  obtenerAsistenciasPendientes,
  marcarAsistenciasComoSincronizadas,
  limpiarAsistenciasSincronizadas,
  obtenerTodosEstudiantesLocal,
} from './dbLocal'

let syncInProgress = false

export const iniciarMonitoreoConexion = (onSyncCallback?: () => void) => {
  if (!NetInfo?.addEventListener) {
    console.warn('NetInfo no disponible')
    return () => {}
  }
  
  const unsubscribe = NetInfo.addEventListener((state: any) => {
    if (state.isConnected && state.isInternetReachable) {
      console.log('Conexión detectada, sincronizando...')
      sincronizarDatos(onSyncCallback)
    }
  })
  return unsubscribe
}

export const sincronizarDatos = async (onSyncCallback?: () => void) => {
  if (syncInProgress) return

  syncInProgress = true
  try {
    const cambiosPendientes = await obtenerCambiosPendientes()

    if (cambiosPendientes.length > 0) {
      console.log(`Sincronizando ${cambiosPendientes.length} cambio(s)...`)
    }
    
    const idsALimpiar: number[] = []

    for (const cambio of cambiosPendientes) {
      try {
        const datos = JSON.parse(cambio.datos)

        switch (cambio.tipo) {
          case 'inscribir_estudiante':
            console.log('Sincronizando inscripción de estudiante:', datos)
            if (!datos.curso_id || !datos.estudiante_id) {
              console.error('Datos incompletos para inscripción:', datos)
              break
            }
            try {
              // Primero verificar si el estudiante existe, si no crearlo
              const estudiantesLocal = await obtenerTodosEstudiantesLocal()
              console.log('Estudiantes locales:', estudiantesLocal)
              
              const estudianteLocal = estudiantesLocal.find((e: any) => e.id === datos.estudiante_id)
              console.log('Estudiante local encontrado:', estudianteLocal)
              
              if (estudianteLocal) {
                console.log('Creando estudiante en backend antes de inscribir...')
                console.log('Datos a enviar:', {
                  nombre: estudianteLocal.nombre,
                  apellidos: estudianteLocal.apellidos,
                  cedula: estudianteLocal.cedula,
                  email: estudianteLocal.email || estudianteLocal.correo,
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
                
                try {
                  const createRes = await api.post('/estudiantes', {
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
                  
                  console.log('Respuesta de creación de estudiante:', createRes.data)
                  const nuevoEstudianteId = createRes.data?.data?.id
                  
                  if (nuevoEstudianteId) {
                    console.log('Estudiante creado con ID:', nuevoEstudianteId)
                    console.log('Inscribiendo estudiante en curso:', datos.curso_id)
                    
                    try {
                      const inscRes = await api.post(`/cursos/${datos.curso_id}/inscribir`, {
                        estudiante_id: nuevoEstudianteId,
                      })
                      console.log('Respuesta de inscripción:', inscRes.data)
                      idsALimpiar.push(cambio.id)
                      console.log('Inscripción sincronizada exitosamente')
                    } catch (inscError: any) {
                      console.error('Error inscribiendo estudiante:', {
                        status: inscError.response?.status,
                        data: inscError.response?.data,
                        message: inscError.message
                      })
                    }
                  } else {
                    console.error('No se obtuvo ID del estudiante creado. Respuesta:', createRes.data)
                  }
                } catch (createError: any) {
                  console.error('Error creando estudiante en backend:', {
                    status: createError.response?.status,
                    data: createError.response?.data,
                    message: createError.message
                  })
                }
              } else {
                console.warn('Estudiante local no encontrado con ID:', datos.estudiante_id)
                // Si no existe localmente, intentar inscribir directamente
                try {
                  const response = await api.post(`/cursos/${datos.curso_id}/inscribir`, {
                    estudiante_id: datos.estudiante_id,
                  })
                  console.log('Respuesta de inscripción:', response.data)
                  idsALimpiar.push(cambio.id)
                } catch (directError: any) {
                  console.error('Error inscribiendo estudiante directamente:', {
                    status: directError.response?.status,
                    data: directError.response?.data,
                    message: directError.message
                  })
                }
              }
            } catch (syncError: any) {
              console.error('Error sincronizando inscripción:', {
                status: syncError.response?.status,
                data: syncError.response?.data,
                message: syncError.message
              })
              // No agregar a idsALimpiar para reintentar después
            }
            break

          case 'crear_estudiante':
            console.log('Sincronizando nuevo estudiante...')
            try {
              const res = await api.post('/estudiantes', {
                nombre: datos.nombre,
                apellidos: datos.apellidos,
                cedula: datos.cedula,
                correo: datos.correo || datos.email,
                password: datos.password,
                telefono: datos.telefono,
                fecha_nacimiento: datos.fecha_nacimiento,
                sexo: datos.sexo,
                nacionalidad: datos.nacionalidad,
                tipo_documento: datos.tipo_documento,
                canton: datos.canton,
                parroquia: datos.parroquia,
                barrio: datos.barrio,
                direccion: datos.direccion,
              })

              if (res.data?.data?.id) {
                await api.post(`/cursos/${datos.curso_id}/inscribir`, {
                  estudiante_id: res.data.data.id,
                })
              }
              idsALimpiar.push(cambio.id)
              console.log('Estudiante sincronizado')
            } catch (syncError: any) {
              console.error('Error sincronizando estudiante:', {
                status: syncError.response?.status,
                data: syncError.response?.data,
                message: syncError.message
              })
            }
            break

          case 'importar_excel':
            console.log('Sincronizando Excel con estudiantes...')
            try {
              await api.post(`/cursos/${datos.curso_id}/importar-excel`, {
                estudiantes: datos.estudiantes,
              })
              idsALimpiar.push(cambio.id)
              console.log('Excel sincronizado')
            } catch (syncError: any) {
              console.error('Error sincronizando Excel:', {
                status: syncError.response?.status,
                data: syncError.response?.data,
                message: syncError.message
              })
            }
            break

          case 'editar_profesor':
            console.log('Sincronizando edición de profesor...')
            try {
              await api.put(`/profesor/${datos.profesor_id}`, {
                name: datos.name,
                email: datos.email,
                telefono: datos.telefono,
                especialidad: datos.especialidad,
                biografia: datos.biografia,
                url_foto: datos.url_foto
              })
              idsALimpiar.push(cambio.id)
              console.log('Profesor sincronizado')
            } catch (syncError: any) {
              console.error('Error sincronizando profesor:', {
                status: syncError.response?.status,
                data: syncError.response?.data,
                message: syncError.message
              })
            }
            break
        }
      } catch (error: any) {
        console.error(`Error procesando cambio ${cambio.tipo} (ID: ${cambio.id}):`, {
          message: error.message,
          status: error.response?.status,
          data: error.response?.data
        })
        // No eliminar el cambio si falla, reintentará después
      }
    }

    //  SINCRONIZAR ASISTENCIAS
    try {
      const asistenciasPendientes = await obtenerAsistenciasPendientes()
      
      if (asistenciasPendientes.length > 0) {
        console.log(`Sincronizando ${asistenciasPendientes.length} registros de asistencia...`)
        
        // Agrupar por curso y fecha
        const agrupadasPorCursoFecha: any = {}
        asistenciasPendientes.forEach(a => {
          const key = `${a.curso_id}_${a.fecha}`
          if (!agrupadasPorCursoFecha[key]) {
            agrupadasPorCursoFecha[key] = {
              cursoId: a.curso_id,
              fecha: a.fecha,
              asistencias: []
            }
          }
          agrupadasPorCursoFecha[key].asistencias.push({
            estudiante_id: a.estudiante_id,
            presente: a.presente === 1,
            nota: a.nota
          })
        })

        // Enviar cada grupo
        for (const [key, data] of Object.entries(agrupadasPorCursoFecha)) {
          try {
            const groupData = data as any
            await api.post(`/cursos/${groupData.cursoId}/asistencias`, {
              fecha: groupData.fecha,
              asistencias: groupData.asistencias
            })
            
            await marcarAsistenciasComoSincronizadas(groupData.cursoId, groupData.fecha)
            console.log(`Asistencias sincronizadas: ${key}`)
          } catch (error: any) {
            console.error(`Error sincronizando asistencias ${key}:`, error)
          }
        }
        
        await limpiarAsistenciasSincronizadas()
      }
    } catch (error: any) {
      console.error('Error en sincronización de asistencias:', error)
    }

    if (idsALimpiar.length > 0) {
      await limpiarCambiosPendientes(idsALimpiar)
      console.log(`${idsALimpiar.length} cambio(s) sincronizado(s)`)
    }

    onSyncCallback?.()
  } catch (error: any) {
    console.error('Error en sincronización:', error)
  } finally {
    syncInProgress = false
  }
}

// Verificar si hay conexión
export const verificarConexion = async (): Promise<boolean> => {
  try {
    const state = await NetInfo.fetch() as any
    return state.isConnected && state.isInternetReachable ? true : false
  } catch {
    return false
  }
}
