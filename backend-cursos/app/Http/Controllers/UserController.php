<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    public function estadisticas()
    {
        try {
            $profesores = User::where('rol', 'profesor')->count();

            // Actualizar cursos que ya terminaron
            \App\Models\Curso::where('estado', 'activo')
                ->where('fecha_fin', '<', now())
                ->update(['estado' => 'terminado']);

            $cursosTotal = 0;
            $cursosActivos = 0;
            $cursosTerminados = 0;
            $estudiantes = 0;
            $inscripciones = 0;

            try {
                $cursosTotal = \App\Models\Curso::count();
                $cursosActivos = \App\Models\Curso::where('estado', 'activo')->count();
                $cursosTerminados = \App\Models\Curso::where('estado', 'terminado')->count();
            } catch (\Exception $e) {
                \Log::error('Error contando cursos: ' . $e->getMessage());
            }

            try {
                $estudiantes = User::where('rol', 'estudiante')->count();
            } catch (\Exception $e) {
                \Log::error('Error contando estudiantes: ' . $e->getMessage());
            }

            try {
                $inscripciones = \App\Models\Inscripcion::count();
            } catch (\Exception $e) {
                \Log::error('Error contando inscripciones: ' . $e->getMessage());
            }

            return response()->json([
                'cursos' => [
                    'total' => $cursosTotal,
                    'activos' => $cursosActivos,
                    'terminados' => $cursosTerminados,
                ],
                'profesores' => $profesores,
                'estudiantes' => $estudiantes,
                'inscripciones' => $inscripciones,
            ]);
        } catch (\Exception $e) {
            \Log::error('Error en estadísticas: ' . $e->getMessage());
            return response()->json([
                'cursos' => [
                    'total' => 0,
                    'activos' => 0,
                    'terminados' => 0,
                ],
                'profesores' => 0,
                'estudiantes' => 0,
                'inscripciones' => 0,
                'error' => $e->getMessage(),
            ]);
        }
    }

    public function listarProfesores()
    {
        $profesores = User::where('rol', 'profesor')->get();
        return response()->json($profesores);
    }

    public function crearProfesor(Request $request)
    {
        $request->validate([
            'name'     => 'required|string|max:255',
            'email'    => 'required|email|unique:users',
            'password' => 'required|string|min:6',
        ]);

        $profesor = User::create([
            'name'     => $request->name,
            'email'    => $request->email,
            'password' => Hash::make($request->password),
            'rol'      => 'profesor',
            'perfil_completado' => false,
        ]);

        return response()->json([
            'message' => 'Profesor creado exitosamente',
            'data'    => $profesor,
        ], 201);
    }

    public function actualizarPerfil(Request $request)
    {
        $usuario = auth()->user();

        $request->validate([
            'telefono'    => 'nullable|string|max:20',
            'especialidad' => 'nullable|string|max:255',
            'biografia'   => 'nullable|string|max:1000',
            'url_foto'    => 'nullable|string|max:255',
        ]);

        $usuario->update([
            'telefono'     => $request->telefono,
            'especialidad' => $request->especialidad,
            'biografia'    => $request->biografia,
            'url_foto'     => $request->url_foto,
            'perfil_completado' => true,
        ]);

        return response()->json([
            'message' => 'Perfil actualizado exitosamente',
            'data'    => $usuario,
        ]);
    }

    public function obtenerPerfil()
    {
        $usuario = auth()->user();
        return response()->json($usuario);
    }

    public function obtenerProfesorConCursos($id)
    {
        $profesor = User::find($id);

        if (!$profesor || $profesor->rol !== 'profesor') {
            return response()->json(['error' => 'Profesor no encontrado'], 404);
        }

        try {
            $cursos = \App\Models\Curso::where('profesor_id', $id)->get();
            return response()->json($cursos);
        } catch (\Exception $e) {
            \Log::error('Error obteniendo cursos del profesor: ' . $e->getMessage());
            return response()->json([]);
        }
    }

    public function actualizarProfesor(Request $request, $id)
    {
        $profesor = User::find($id);

        if (!$profesor || $profesor->rol !== 'profesor') {
            return response()->json(['error' => 'Profesor no encontrado'], 404);
        }

        $request->validate([
            'name'          => 'required|string|max:255',
            'email'         => 'required|email|unique:users,email,' . $id,
            'telefono'      => 'nullable|string|max:20',
            'especialidad'  => 'nullable|string|max:255',
            'biografia'     => 'nullable|string|max:1000',
            'url_foto'      => 'nullable|string|max:255',
            'activo'        => 'nullable|boolean',
        ]);

        $updateData = [
            'name'          => $request->name,
            'email'         => $request->email,
            'telefono'      => $request->telefono,
            'especialidad'  => $request->especialidad,
            'biografia'     => $request->biografia,
            'url_foto'      => $request->url_foto,
        ];

        if ($request->has('activo')) {
            $updateData['activo'] = $request->activo;
        }

        $profesor->update($updateData);

        return response()->json([
            'message' => 'Profesor actualizado exitosamente',
            'data'    => $profesor,
        ]);
    }

    public function eliminarProfesor($id)
    {
        $profesor = User::find($id);

        if (!$profesor || $profesor->rol !== 'profesor') {
            return response()->json(['error' => 'Profesor no encontrado'], 404);
        }

        try {
            $cursosCount = \App\Models\Curso::where('profesor_id', $id)->count();
            if ($cursosCount > 0) {
                return response()->json([
                    'error' => 'No se puede eliminar el profesor porque tiene cursos asignados'
                ], 422);
            }
        } catch (\Exception $e) {
            \Log::error('Error verificando cursos: ' . $e->getMessage());
        }

        $profesor->delete();

        return response()->json([
            'message' => 'Profesor eliminado exitosamente',
        ]);
    }
}
