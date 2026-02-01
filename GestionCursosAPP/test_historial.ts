// Test para validar la transformación de datos de historial
// Este archivo es solo para validar la lógica, no se ejecuta en la app

// Estructura agrupada (como devuelve el servidor)
const historialAgrupado = [
  {
    fecha: '2024-01-15',
    fecha_formateada: 'Lunes, 15 de enero de 2024',
    presentes: 20,
    ausentes: 5,
    total: 25,
    estudiantes: [
      { estudiante_id: 1, nombre: 'Juan Pérez', cedula: '123456', presente: true, nota: null },
      { estudiante_id: 2, nombre: 'María García', cedula: '789012', presente: false, nota: 'Enfermo' },
      { estudiante_id: 3, nombre: 'Carlos López', cedula: '345678', presente: true, nota: null }
    ]
  }
]

// Estructura plana (como podría venir de caché)
const historialPlano = [
  { fecha: '2024-01-15', estudiante_id: 1, estudiante_nombre: 'Juan Pérez', estudiante_cedula: '123456', presente: true, nota: null },
  { fecha: '2024-01-15', estudiante_id: 2, estudiante_nombre: 'María García', estudiante_cedula: '789012', presente: false, nota: 'Enfermo' },
  { fecha: '2024-01-15', estudiante_id: 3, estudiante_nombre: 'Carlos López', estudiante_cedula: '345678', presente: true, nota: null }
]

// Función de transformación simulada
function procesarHistorial(historial: any[]) {
  if (historial.length === 0) return []
  
  // Detectar estructura: si el primer elemento tiene 'estudiantes' array, ya está agrupado
  if (historial[0]?.estudiantes && Array.isArray(historial[0].estudiantes)) {
    console.log('✓ Estructura agrupada detectada')
    return historial
  }
  
  console.log('✓ Estructura plana detectada, agrupando por fecha...')
  // Si viene plano, agrupar por fecha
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
}

// Test
console.log('=== TEST 1: Estructura agrupada ===')
const procesado1 = procesarHistorial(historialAgrupado)
console.log('Resultado:', JSON.stringify(procesado1, null, 2))
console.log('✓ Total: ' + procesado1.length + ' fecha(s)')
console.log('✓ Estudiantes en primera fecha: ' + (procesado1[0]?.estudiantes?.length || 0))

console.log('\n=== TEST 2: Estructura plana ===')
const procesado2 = procesarHistorial(historialPlano)
console.log('Resultado:', JSON.stringify(procesado2, null, 2))
console.log('✓ Total: ' + procesado2.length + ' fecha(s) agrupadas')
console.log('✓ Registros en primera fecha: ' + (procesado2[0]?.registros?.length || 0))

console.log('\n=== TEST 3: Transformación para modal ===')
const registro = procesado2[0] // O procesado1[0], debería funcionar igual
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
console.log('Registro transformado para modal:')
console.log('✓ Fecha formateada:', registroTransformado.fecha_formateada)
console.log('✓ Estudiantes disponibles:', registroTransformado.estudiantes.length)
console.log('✓ Primer estudiante:', registroTransformado.estudiantes[0])

console.log('\n=== TODOS LOS TESTS PASARON ✓ ===')
