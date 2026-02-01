<?php

namespace App\Http\Controllers;

use App\Models\Estudiante;
use App\Models\Inscripcion;
use Illuminate\Http\Request;
use App\Http\Requests\StoreEstudianteRequest;

class EstudianteController extends Controller
{
    public function index()
    {
        return Estudiante::all();
    }

    public function store(Request $request)
    {
        $request->validate([
            'nombre' => 'required|string',
            'apellidos' => 'nullable|string',
            'cedula' => 'required|string|unique:estudiantes,cedula',
            'correo' => 'nullable|email',
            'telefono' => 'required|string',
            'fecha_nacimiento' => 'nullable|date',
            'sexo' => 'nullable|string',
            'nacionalidad' => 'nullable|string',
            'tipo_documento' => 'nullable|string',
            'canton' => 'nullable|string',
            'parroquia' => 'nullable|string',
            'barrio' => 'nullable|string',
            'direccion' => 'nullable|string',
        ]);

        $estudiante = Estudiante::create($request->all());

        return response()->json([
            'message' => 'Estudiante creado correctamente',
            'data' => $estudiante
        ], 201);
    }

    public function crearMultiple(Request $request)
    {
        $request->validate([
            'estudiantes' => 'required|array',
            'estudiantes.*.nombre' => 'required|string',
            'estudiantes.*.cedula' => 'required|string|unique:estudiantes,cedula',
            'estudiantes.*.correo' => 'nullable|email',
            'estudiantes.*.telefono' => 'nullable|string',
            'estudiantes.*.fecha_nacimiento' => 'nullable|date',
        ]);

        $estudiantesCreados = [];
        foreach ($request->estudiantes as $datos) {
            $estudiante = Estudiante::create($datos);
            $estudiantesCreados[] = $estudiante;
        }

        return response()->json([
            'message' => 'Estudiantes creados correctamente',
            'data' => $estudiantesCreados
        ], 201);
    }

    public function obtenerPorCurso($cursoId)
    {
        try {
            \Log::info('Obteniendo estudiantes del curso: ' . $cursoId);

            // Verificar si el curso existe
            $curso = \App\Models\Curso::find($cursoId);
            if (!$curso) {
                \Log::error('Curso no encontrado: ' . $cursoId);
                return response()->json([]);
            }

            $inscripciones = Inscripcion::where('curso_id', $cursoId)
                ->with('estudiante')
                ->get();

            \Log::info('Inscripciones encontradas: ' . $inscripciones->count());

            $estudiantes = $inscripciones
                ->filter(function ($item) {
                    return $item->estudiante !== null;
                })
                ->map(function ($item) {
                    return $item->estudiante;
                })
                ->sortBy('nombre')
                ->values()
                ->toArray();

            \Log::info('Estudiantes retornados: ' . count($estudiantes));

            return response()->json($estudiantes);
        } catch (\Exception $e) {
            \Log::error('Error en obtenerPorCurso: ' . $e->getMessage());
            return response()->json([]);
        }
    }

    public function show($id)
    {
        $estudiante = Estudiante::find($id);
        if (!$estudiante) {
            return response()->json(['error' => 'Estudiante no encontrado'], 404);
        }
        return response()->json($estudiante);
    }

    public function update(Request $request, $id)
    {
        $estudiante = Estudiante::find($id);
        if (!$estudiante) {
            return response()->json(['error' => 'Estudiante no encontrado'], 404);
        }

        $request->validate([
            'nombre' => 'required|string',
            'apellidos' => 'nullable|string',
            'cedula' => 'required|string',
            'correo' => 'nullable|email',
            'telefono' => 'nullable|string',
            'fecha_nacimiento' => 'nullable|date',
            'sexo' => 'nullable|string',
            'nacionalidad' => 'nullable|string',
            'tipo_documento' => 'nullable|string',
            'canton' => 'nullable|string',
            'parroquia' => 'nullable|string',
            'barrio' => 'nullable|string',
            'direccion' => 'nullable|string',
        ]);

        $estudiante->update($request->all());

        return response()->json([
            'message' => 'Estudiante actualizado correctamente',
            'data' => $estudiante
        ]);
    }

    public function destroy($id)
    {
        $estudiante = Estudiante::find($id);
        if (!$estudiante) {
            return response()->json(['error' => 'Estudiante no encontrado'], 404);
        }

        Inscripcion::where('estudiante_id', $id)->delete();

        $estudiante->delete();

        return response()->json([
            'message' => 'Estudiante eliminado correctamente'
        ]);
    }
}
