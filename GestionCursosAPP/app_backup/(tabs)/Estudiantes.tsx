import { useEffect, useState } from 'react'
import { View, Text, FlatList, ActivityIndicator } from 'react-native'
import { api } from '../../src/services/api'
import { Estudiante } from '../../src/models/Estudiante'

export default function EstudiantesScreen() {
  const [estudiantes, setEstudiantes] = useState<Estudiante[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.get('/estudiantes')
      .then(res => setEstudiantes(res.data))
      .catch(err => setError('Error al cargar estudiantes'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text>Cargando estudiantes...</Text>
      </View>
    )
  }

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: 'red' }}>{error}</Text>
      </View>
    )
  }

  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 10 }}>
        Estudiantes
      </Text>
      <FlatList
        data={estudiantes}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View style={{ marginBottom: 12, padding: 10, backgroundColor: '#f2f2f2', borderRadius: 8 }}>
            <Text style={{ fontSize: 16, fontWeight: '600' }}>{item.nombre}</Text>
            <Text>Cédula: {item.cedula}</Text>
            <Text>Correo: {item.correo}</Text>
            <Text>Teléfono: {item.telefono}</Text>
          </View>
        )}
      />
    </View>
  )
}
