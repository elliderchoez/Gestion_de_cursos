<?php

namespace App\Http\Controllers;

use App\Models\Curso;
use App\Models\Horario;
use App\Models\User;
use Illuminate\Http\Request;
use Carbon\Carbon;

class CursoController extends Controller
{

    //Crear un nuevo curso (solo admin)

    public function crear(Request $request)
    {
        // Verificar que sea admin
        if (auth()->user()->rol !== 'admin') {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        $request->validate([
            'nombre' => 'required|string|max:255',
            'descripcion' => 'nullable|string|max:1000',
            'duracion_horas' => 'required|integer|min:1',
            'profesor_nombre' => 'required|string',
            'horarios' => 'required|array|min:1',
            'horarios.*.dia' => 'required|string|in:Lunes,Martes,Miércoles,Jueves,Viernes,Sábado,Domingo',
            'horarios.*.hora_inicio' => 'required|date_format:H:i',
            'horarios.*.hora_fin' => 'required|date_format:H:i',
        ]);

        $profesor = User::where('name', $request->profesor_nombre)
                        ->where('rol', 'profesor')
                        ->first();

        if (!$profesor) {
            return response()->json(['message' => 'Profesor no encontrado'], 404);
        }

        $fecha_inicio = now();
        $fecha_fin = Curso::calcularFechaFin($fecha_inicio, $request->duracion_horas);

        $curso = Curso::create([
            'nombre' => $request->nombre,
            'descripcion' => $request->descripcion,
            'duracion_horas' => $request->duracion_horas,
            'profesor_id' => $profesor->id,
            'fecha_inicio' => $fecha_inicio,
            'fecha_fin' => $fecha_fin,
            'estado' => 'activo',
        ]);

        foreach ($request->horarios as $horario) {
            Horario::create([
                'curso_id' => $curso->id,
                'dia' => $horario['dia'],
                'hora_inicio' => $horario['hora_inicio'],
                'hora_fin' => $horario['hora_fin'],
            ]);
        }

        return response()->json([
            'message' => 'Curso creado exitosamente',
            'data' => $curso->load('horarios', 'profesor'),
        ], 201);
    }


    //Listar cursos del profesor autenticado

    public function misCursos()
    {
        $usuario = auth()->user();

        $cursos = Curso::where('profesor_id', $usuario->id)
                       ->with('horarios', 'inscripciones')
                       ->get();

        return response()->json($cursos);
    }


    //Obtener detalles de un curso específico

    public function obtener($id)
    {
        $curso = Curso::with('horarios', 'profesor', 'inscripciones')->find($id);

        if (!$curso) {
            return response()->json(['message' => 'Curso no encontrado'], 404);
        }

        if (auth()->user()->id !== $curso->profesor_id && auth()->user()->rol !== 'admin') {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        return response()->json($curso);
    }


    //Actualizar un curso

    public function actualizar(Request $request, $id)
    {
        $curso = Curso::find($id);

        if (!$curso) {
            return response()->json(['message' => 'Curso no encontrado'], 404);
        }

        // Verificar permisos
        if (auth()->user()->id !== $curso->profesor_id && auth()->user()->rol !== 'admin') {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        $request->validate([
            'nombre' => 'sometimes|string|max:255',
            'descripcion' => 'sometimes|string|max:1000',
            'duracion_horas' => 'sometimes|integer|min:1',
        ]);

        $curso->update($request->only('nombre', 'descripcion', 'duracion_horas'));

        return response()->json([
            'message' => 'Curso actualizado exitosamente',
            'data' => $curso->load('horarios'),
        ]);
    }

    //Eliminar un curso

    public function eliminar($id)
    {
        $curso = Curso::find($id);

        if (!$curso) {
            return response()->json(['message' => 'Curso no encontrado'], 404);
        }

        // Verificar permisos
        if (auth()->user()->rol !== 'admin') {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        $curso->delete();

        return response()->json(['message' => 'Curso eliminado exitosamente']);
    }


    //Actualizar horarios de un curso

    public function actualizarHorarios(Request $request, $id)
    {
        $curso = Curso::find($id);

        if (!$curso) {
            return response()->json(['message' => 'Curso no encontrado'], 404);
        }

        // Verificar permisos
        if (auth()->user()->id !== $curso->profesor_id && auth()->user()->rol !== 'admin') {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        $request->validate([
            'horarios' => 'required|array|min:1',
            'horarios.*.dia' => 'required|string|in:Lunes,Martes,Miércoles,Jueves,Viernes,Sábado,Domingo',
            'horarios.*.hora_inicio' => 'required|date_format:H:i',
            'horarios.*.hora_fin' => 'required|date_format:H:i',
        ]);

        // Eliminar horarios anteriores
        $curso->horarios()->delete();

        // Crear nuevos horarios
        foreach ($request->horarios as $horario) {
            Horario::create([
                'curso_id' => $curso->id,
                'dia' => $horario['dia'],
                'hora_inicio' => $horario['hora_inicio'],
                'hora_fin' => $horario['hora_fin'],
            ]);
        }

        return response()->json([
            'message' => 'Horarios actualizados exitosamente',
            'data' => $curso->load('horarios'),
        ]);
    }


    //Listar todos los cursos (admin)

    public function listarTodos()
    {
        if (auth()->user()->rol !== 'admin') {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        // Listar todos los cursos (sin cierre automático)
        $cursos = Curso::with('horarios', 'profesor', 'inscripciones')
                       ->get();

        return response()->json($cursos);
    }


    //Listar cursos activos (admin)

    public function listarActivos()
    {
        if (auth()->user()->rol !== 'admin') {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        // Listar cursos activos (sin cierre automático)
        $cursos = Curso::activos()
                       ->with('horarios', 'profesor', 'inscripciones')
                       ->get();

        return response()->json($cursos);
    }


    //Listar cursos terminados (admin)

    public function listarTerminados()
    {
        if (auth()->user()->rol !== 'admin') {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        // Listar cursos terminados (sin cierre automático)
        $cursos = Curso::terminados()
                       ->with('horarios', 'profesor', 'inscripciones')
                       ->get();

        return response()->json($cursos);
    }


    //Listar cursos por estado (admin)

    public function listarPorEstado($estado)
    {
        if (auth()->user()->rol !== 'admin') {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        if (!in_array($estado, ['activo', 'terminado', 'archivado'])) {
            return response()->json(['message' => 'Estado inválido'], 400);
        }

        // Listar cursos por estado (sin cierre automático)
        $cursos = Curso::where('estado', $estado)
                       ->with('horarios', 'profesor', 'inscripciones')
                       ->get();

        return response()->json($cursos);
    }


    //Cambiar estado de un curso

    public function cambiarEstado(Request $request, $id)
    {
        $curso = Curso::find($id);

        if (!$curso) {
            return response()->json(['message' => 'Curso no encontrado'], 404);
        }

        // Verificar permisos
        if (auth()->user()->rol !== 'admin') {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        $request->validate([
            'estado' => 'required|string|in:activo,terminado,archivado',
        ]);

        $curso->update(['estado' => $request->estado]);

        return response()->json([
            'message' => 'Estado actualizado exitosamente',
            'data' => $curso->load('horarios', 'profesor'),
        ]);
    }


    //Cambiar profesor de un curso (admin solo)

    public function cambiarProfesor(Request $request, $id)
    {
        $curso = Curso::find($id);

        if (!$curso) {
            return response()->json(['message' => 'Curso no encontrado'], 404);
        }

        // Verificar permisos
        if (auth()->user()->rol !== 'admin') {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        $request->validate([
            'profesor_id' => 'required|exists:users,id',
        ]);

        // Verificar que el usuario sea profesor
        $profesor = User::find($request->profesor_id);
        if ($profesor->rol !== 'profesor') {
            return response()->json(['message' => 'El usuario seleccionado no es profesor'], 400);
        }

        $antiguoProfesor = $curso->profesor->name ?? 'N/A';
        $curso->update(['profesor_id' => $request->profesor_id]);

        return response()->json([
            'message' => "Profesor del curso cambió de {$antiguoProfesor} a {$profesor->name}",
            'data' => $curso->load('horarios', 'profesor'),
        ]);
    }
}
