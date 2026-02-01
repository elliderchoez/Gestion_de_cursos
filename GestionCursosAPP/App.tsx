import React from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import LoginScreen from './src/screens/LoginScreen'
import AdminHome from './src/screens/AdminHome'
import ProfesorHome from './src/screens/ProfesorHome'
import AdminCreateProfesorScreen from './src/screens/AdminCreateProfesorScreen'



const Stack = createNativeStackNavigator()

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Login">
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="AdminHome" component={AdminHome} />
        <Stack.Screen name="ProfesorHome" component={ProfesorHome} />
        <Stack.Screen name="CrearProfesor" component={AdminCreateProfesorScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  )
}
