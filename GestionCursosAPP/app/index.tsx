import React, { useState } from 'react'
import { View, TextInput, Button, Text, StyleSheet, ActivityIndicator, Image, ScrollView, KeyboardAvoidingView, Platform } from 'react-native'
import { useRouter } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { api } from '../api'

export default function LoginScreen() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Por favor completa todos los campos')
      return
    }

    setCargando(true)
    try {
      const res = await api.post('/login', { email, password })
      const { access_token, rol, activo } = res.data

      if (rol === 'profesor' && activo === false) {
        setError('Su cuenta ha sido desactivada, comuníquese con el admin')
        setCargando(false)
        return
      }

      await AsyncStorage.setItem('authToken', access_token)
      await AsyncStorage.setItem('userRole', rol)
      await AsyncStorage.setItem('userActivo', activo.toString())

      if (rol === 'admin') {
        router.replace('/admin')
      } else if (rol === 'profesor') {
        
        router.replace('/profesor')
      } else {
        setError('Rol de usuario no reconocido')
      }
    } catch (err: any) {
      console.error('Error en login:', err)
      setError(err.response?.data?.error || 'Credenciales inválidas o servidor no disponible')
    } finally {
      setCargando(false)
    }
  }

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
        <Image
          source={require('../assets/images/logo1.png')}
          style={styles.logo}
        />
        <Text style={styles.title}>Gestión de Cursos</Text>

        <TextInput
          style={styles.input}
          placeholder="Correo electrónico"
          value={email}
          onChangeText={(text) => {
            setEmail(text)
            setError('')
          }}
          autoCapitalize="none"
          keyboardType="email-address"
          editable={!cargando}
          placeholderTextColor="#95a5a6"
        />

        <TextInput
          style={styles.input}
          placeholder="Contraseña"
          value={password}
          onChangeText={(text) => {
            setPassword(text)
            setError('')
          }}
          secureTextEntry
          editable={!cargando}
          placeholderTextColor="#95a5a6"
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.botonContainer}>
          {cargando ? (
            <ActivityIndicator size="large" color="#155BB4" />
          ) : (
            <Button 
              title="Iniciar Sesión" 
              onPress={handleLogin}
              color="#155BB4"
            />
          )}
        </View>

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { 
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: { 
    fontSize: 28, 
    fontWeight: 'bold',
    marginBottom: 8, 
    textAlign: 'center',
    color: '#155BB4',
  },
  subtitle: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 24,
    textAlign: 'center',
  },
  input: { 
    borderWidth: 1, 
    borderColor: '#ecf0f1',
    marginBottom: 12, 
    padding: 12, 
    borderRadius: 8,
    fontSize: 14,
    color: '#2c3e50',
  },
  error: { 
    color: '#e74c3c', 
    marginBottom: 12, 
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '500',
  },
  botonContainer: {
    marginBottom: 20,
  },
  logo: {
    width: 140,
    height: 140,
    resizeMode: 'contain',
    alignSelf: 'center',
    marginBottom: 24,
  },
  info: {
    fontSize: 12,
    color: '#95a5a6',
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#ecf0f1',
  },
})
