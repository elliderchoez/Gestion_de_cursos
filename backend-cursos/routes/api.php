<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\EstudianteController;
use App\Http\Controllers\ProfesorController;
use App\Http\Controllers\CursoController;
use App\Http\Controllers\InscripcionController;
use App\Http\Controllers\AsistenciaController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\AuthController;


Route::apiResource('estudiantes', EstudianteController::class);
Route::apiResource('profesores', ProfesorController::class);
Route::apiResource('inscripciones', InscripcionController::class);
Route::apiResource('asistencias', AsistenciaController::class);
Route::post('/login', [AuthController::class, 'login']);
Route::middleware('auth:sanctum')->post('/logout', [AuthController::class, 'logout']);
Route::middleware(['auth:sanctum'])->group(function () {
    Route::get('/admin/dashboard', function () {
        if (auth()->user()->isAdmin()) {
            return response()->json(['message' => 'Bienvenido, Admin']);
        }
        return response()->json(['error' => 'Acceso denegado'], 403);
    });

    Route::get('/estadisticas', [UserController::class, 'estadisticas']);
    Route::get('/listar-profesores', [UserController::class, 'listarProfesores']);
    Route::get('/listar-estudiantes', [EstudianteController::class, 'index']);
    Route::post('/crear-profesor', [UserController::class, 'crearProfesor']);
    Route::get('/profesor/{id}/cursos', [UserController::class, 'obtenerProfesorConCursos']);
    Route::put('/profesor/{id}', [UserController::class, 'actualizarProfesor']);
    Route::delete('/profesor/{id}', [UserController::class, 'eliminarProfesor']);

    // Rutas para estudiantes
    Route::put('/estudiante/{id}', [EstudianteController::class, 'update']);
    Route::delete('/estudiante/{id}', [EstudianteController::class, 'destroy']);

    // Rutas para perfil de usuario
    Route::get('/perfil', [UserController::class, 'obtenerPerfil']);
    Route::post('/perfil/actualizar', [UserController::class, 'actualizarPerfil']);

    // Rutas para cursos - personalizadas
    Route::post('/cursos/crear', [CursoController::class, 'crear']);
    Route::get('/mis-cursos', [CursoController::class, 'misCursos']);
    Route::get('/mis-cursos-activos', [CursoController::class, 'misCursosActivos']);
    Route::get('/mis-cursos-terminados', [CursoController::class, 'misCursosTerminados']);
    Route::get('/cursos/obtener/{id}', [CursoController::class, 'obtener']);
    Route::put('/cursos/actualizar/{id}', [CursoController::class, 'actualizar']);
    Route::delete('/cursos/eliminar/{id}', [CursoController::class, 'eliminar']);
    Route::post('/cursos/horarios/{id}', [CursoController::class, 'actualizarHorarios']);
    Route::get('/cursos/listar-todos', [CursoController::class, 'listarTodos']);
    Route::get('/cursos/listar-activos', [CursoController::class, 'listarActivos']);
    Route::get('/cursos/listar-terminados', [CursoController::class, 'listarTerminados']);
    Route::get('/cursos/listar-por-estado/{estado}', [CursoController::class, 'listarPorEstado']);
    Route::put('/cursos/cambiar-estado/{id}', [CursoController::class, 'cambiarEstado']);
    Route::put('/cursos/cambiar-profesor/{id}', [CursoController::class, 'cambiarProfesor']);


    // Rutas para estudiantes
    Route::post('/estudiantes/crear-multiple', [EstudianteController::class, 'crearMultiple']);
    Route::get('/cursos/{cursoId}/estudiantes', [EstudianteController::class, 'obtenerPorCurso']);

    // Rutas para inscripciones
    Route::post('/cursos/{cursoId}/inscribir', [InscripcionController::class, 'inscribirEstudiante']);
    Route::post('/cursos/{cursoId}/desincribir', [InscripcionController::class, 'desincribir']);
    Route::post('/cursos/{cursoId}/importar-excel', [InscripcionController::class, 'importarExcel']);

    // Rutas para asistencia
    Route::get('/asistencias/historial-todos-cursos', [AsistenciaController::class, 'historialTodosCursos']); // NUEVO: optimizado
    Route::delete('/cursos/{cursoId}/asistencias/limpiar-dia', [AsistenciaController::class, 'eliminarAsistenciasDelDia']);
    Route::get('/cursos/{cursoId}/asistencias/verificar-dia-clase', [AsistenciaController::class, 'verificarDiaDeClase']);
    Route::get('/cursos/{cursoId}/asistencias/verificar-duplicado/{estudianteId}', [AsistenciaController::class, 'verificarAsistenciaExistente']);
    Route::get('/cursos/{cursoId}/asistencias/historial', [AsistenciaController::class, 'historialCurso']);
    Route::get('/cursos/{cursoId}/asistencias', [AsistenciaController::class, 'getAsistencias']);
    Route::post('/cursos/{cursoId}/asistencias', [AsistenciaController::class, 'registrarAsistencia']);
    Route::get('/cursos/{cursoId}/estudiantes/{estudianteId}/asistencia-resumen', [AsistenciaController::class, 'resumenEstudiante']);
});
