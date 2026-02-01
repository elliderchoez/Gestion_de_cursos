import React, { useState } from 'react'
import { View, TextInput, Button, Text, StyleSheet } from 'react-native'
import { api } from '../api'

export default function CrearProfesor() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')

  const handleCreate = async () => {
    try {
      await api.post('/crear-profesor', { name, email, password })
      setMessage('Profesor creado exitosamente')
      setName('')
      setEmail('')
      setPassword('')
    } catch (err) {
      setMessage('Error al crear profesor')
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Crear Profesor</Text>
      <TextInput style={styles.input} placeholder="Nombre" value={name} onChangeText={setName} />
      <TextInput style={styles.input} placeholder="Correo" value={email} onChangeText={setEmail} />
      <TextInput style={styles.input} placeholder="Contraseña" value={password} onChangeText={setPassword} secureTextEntry />
      <Button title="Crear" onPress={handleCreate} />
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20 },
  title: { fontSize: 24, marginBottom: 20, textAlign: 'center' },
  input: { borderWidth: 1, marginBottom: 10, padding: 8, borderRadius: 5 },
  message: { marginTop: 10, textAlign: 'center' },
})
