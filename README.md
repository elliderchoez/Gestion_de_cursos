# Gestión de Cursos

Plataforma completa para la gestión de cursos, estudiantes, profesores y asistencias.

## Stack Tecnológico

- **Backend**: Laravel 11 (PHP)
- **Frontend**: React Native + TypeScript + Expo
- **Base de datos**: Postgresql
- **Autenticación**: Laravel Sanctum

Gestión de cursos  
Administración de estudiantes y profesores  
Sistema de asistencias  
Horarios por día de la semana  
Control de acceso con roles  
Autenticación con tokens JWT  
Generación de reportes en PDF y Excel



## Estructura del Proyecto

```
GestionCursos/
├── backend-cursos/      # API REST (Laravel)
├── GestionCursosAPP/    # App Móvil (React Native)
```

---

## Testing - Después del Clonado



### Cambiar la ip red para que se pueda emular con Expo Go

1. En el archivo api.ts cambiar la ip con la ip de tu red por ejemplo:
export const api = axios.create({
  baseURL: 'http://192.168.100.20:8000/api', 
  timeout: 15000,
})

2. El celular usado para emular debe tener descargado Expo Go desde la tienda y estar conectado a la misma red donde se esta ejecutando el servidor.

### Backend (Laravel)

1. Renombrar .env.example a .env
Cambiar la configuración de la base de datos en el archivo .env para usar PostgreSQL en lugar de SQLite
Debería cambiar estas líneas:

DB_CONNECTION=postgres
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=gestion_cursos
DB_USERNAME=postgres
DB_PASSWORD=tu_contraseña


1. Instalar dependencias del proyecto
   ```
    cd .\backend-cursos\
   composer install
   ```

2. Configurar el archivo de entorno
   ```
   cp .env.example .env
   ```
   Edita el archivo `.env` y cambia estas líneas:
   ```
   DB_CONNECTION=postgres
   DB_HOST=127.0.0.1
   DB_PORT=5432
   DB_DATABASE=gestion_cursos
   DB_USERNAME=postgres
   DB_PASSWORD=tu_contraseña
   ```
   Luego ejecuta:
   ```
   php artisan key:generate
   ```

3. Ejecutar las migraciones de base de datos
   ```
   php artisan migrate
   ```

4. Iniciar el servidor 
   ```
   php artisan serve --host=0.0.0.0 --port=8000
   ```

### Frontend (React Native)

1. Instalar dependencias del proyecto
   ```
   cd .\GestionCursosAPP\
   npm install
   ```

2. Ejecutar en el dispositivo o emulador deseado pero usando Expo Go 
   ```
   npx expo start
   ```


---

## Crear Administrador

Ejecuta el siguiente comando en consola para crear un administrador:

```
 cd .\backend-cursos\
php artisan create:admin --email=admin@example.com --password=tu_contraseña
```

Reemplaza `admin@example.com` con el correo deseado y `tu_contraseña` con una contraseña segura.

---

## Crear Profesor

1. Abre la aplicación e inicia sesión como administrador
2. En la sessión de Profesores, busca la opción "Crear Profesor"
3. Completa los datos del nuevo profesor
4. Guarda los cambios

---

## Reportes

La plataforma permite generar los siguientes tipos de reportes:

- **Reporte de Asistencia**: Muestra la asistencia de los estudiantes de un curso
- **Reporte de Cursos**: Lista todos los cursos activos en el sistema
- **Reporte de Estudiantes**: Muestra el resumen de estudiantes por profesor

Los reportes se pueden descargar en formato PDF o Excel desde la sección de reportes en la aplicación.(pero como estoy usando Expo Go, este emulador no pérmite realizar las descarga directmaente en el celular sino se las puede compartir por redes sociales por ejemplo por whatsapp para poder descargado despues, esto solo pasa en desarrollo)



