import axios from 'axios'
import AsyncStorage from '@react-native-async-storage/async-storage'

export const api = axios.create({
  baseURL: 'http://192.168.100.29:8000/api', 
  timeout: 15000,
})

api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('authToken')
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
    } catch (error) {
      console.error('Error obteniendo token:', error)
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

