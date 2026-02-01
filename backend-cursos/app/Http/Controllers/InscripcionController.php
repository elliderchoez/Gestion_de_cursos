<?php

namespace App\Http\Controllers;

use App\Models\Inscripcion;
use App\Models\Estudiante;
use App\Models\Curso;
use Illuminate\Http\Request;

class InscripcionController extends Controller
{
    public function index()
    {
        return Inscripcion::with('estudiante', 'curso')->get();
    }

    public function store(Request $request)
    {
        return Inscripcion::create($request->all());
    }

    public function show(Inscripcion $inscripcion)
    {
        return $inscripcion->load('estudiante', 'curso');
    }

    public function destroy(Inscripcion $inscripcion)
    {
        $inscripcion->delete();
        return response()->noContent();
    }

    public function inscribirEstudiante(Request $request, $cursoId)
    {
        $request->validate([
            'estudiante_id' => 'required|exists:estudiantes,id',
        ]);

        $yaInscrito = Inscripcion::where('curso_id', $cursoId)
            ->where('estudiante_id', $request->estudiante_id)
            ->exists();

        if ($yaInscrito) {
            return response()->json([
                'message' => 'El estudiante ya está inscrito en este curso'
            ], 422);
        }

        $inscripcion = Inscripcion::create([
            'curso_id' => $cursoId,
            'estudiante_id' => $request->estudiante_id,
            'fecha_inscripcion' => now()->toDateString(),
        ]);

        return response()->json([
            'message' => 'Estudiante inscrito correctamente',
            'data' => $inscripcion->load('estudiante')
        ], 201);
    }

    public function desincribir(Request $request, $cursoId)
    {
        $request->validate([
            'estudiante_id' => 'required|exists:estudiantes,id',
        ]);

        $inscripcion = Inscripcion::where('curso_id', $cursoId)
            ->where('estudiante_id', $request->estudiante_id)
            ->first();

        if (!$inscripcion) {
            return response()->json([
                'message' => 'El estudiante no está inscrito en este curso'
            ], 404);
        }

        $inscripcion->delete();
        return response()->json(['message' => 'Estudiante desincrito correctamente']);
    }

    public function importarExcel(Request $request, $cursoId)
    {
        $request->validate([
            'estudiantes' => 'required|array',
            'estudiantes.*.nombre' => 'required|string',
            'estudiantes.*.apellidos' => 'required|string',
            'estudiantes.*.cedula' => 'required|regex:/^\d{9,13}$/',
            'estudiantes.*.email' => 'required|email',
            'estudiantes.*.password' => 'required|string|min:6',
            'estudiantes.*.fecha_nacimiento' => 'required|date',
            'estudiantes.*.sexo' => 'required|in:Masculino,Femenino,Otro',
            'estudiantes.*.nacionalidad' => 'required|string',
            'estudiantes.*.tipo_documento' => 'required|in:cédula,RUC',
            'estudiantes.*.telefono' => 'required|regex:/^\d{10}$/',
            'estudiantes.*.canton' => 'required|string',
            'estudiantes.*.parroquia' => 'required|string',
            'estudiantes.*.barrio' => 'required|string',
            'estudiantes.*.direccion' => 'required|string',
        ], [
            'estudiantes.*.cedula.regex' => 'La cédula debe tener entre 9 y 13 dígitos',
            'estudiantes.*.telefono.regex' => 'El teléfono debe ser exactamente 10 dígitos',
            'estudiantes.*.email.required' => 'El email es requerido',
            'estudiantes.*.email.email' => 'El email debe ser válido',
            'estudiantes.*.password.required' => 'La contraseña es requerida',
            'estudiantes.*.password.min' => 'La contraseña debe tener al menos 6 caracteres',
            'estudiantes.*.nombre.required' => 'El nombre es requerido',
            'estudiantes.*.apellidos.required' => 'Los apellidos son requeridos',
        ]);

        $estudiantesInscritos = 0;
        $estudiantesYaInscritos = 0;
        $errores = [];

        \Log::info('Importando excel para curso: ' . $cursoId . ', estudiantes: ' . count($request->estudiantes));

        foreach ($request->estudiantes as $datos) {
            try {
                \Log::info('Procesando estudiante: ' . $datos['nombre']);

                $estudiante = Estudiante::where('cedula', $datos['cedula'])->first();

                if (!$estudiante) {
                    \Log::info('Creando nuevo estudiante: ' . $datos['nombre']);

                    $datosEstudiante = $datos;
                    $datosEstudiante['password'] = bcrypt($datosEstudiante['password']);
                    $datosEstudiante['correo'] = $datos['email'];

                    $estudiante = Estudiante::create($datosEstudiante);
                    \Log::info('Estudiante creado con ID: ' . $estudiante->id);
                } else {
                    \Log::info('Estudiante ya existe con ID: ' . $estudiante->id);
                }

                $yaInscrito = Inscripcion::where('curso_id', $cursoId)
                    ->where('estudiante_id', $estudiante->id)
                    ->exists();

                if (!$yaInscrito) {
                    \Log::info('Inscribiendo estudiante ' . $estudiante->id . ' en curso ' . $cursoId);
                    $inscripcion = Inscripcion::create([
                        'curso_id' => $cursoId,
                        'estudiante_id' => $estudiante->id,
                        'fecha_inscripcion' => now()->toDateString(),
                    ]);
                    \Log::info('Inscripción creada con ID: ' . $inscripcion->id);
                    $estudiantesInscritos++;
                } else {
                    \Log::info('Estudiante ya estaba inscrito en el curso');
                    $estudiantesYaInscritos++;
                }
            } catch (\Exception $e) {
                \Log::error('Error procesando estudiante: ' . $e->getMessage());
                $errores[] = "Error con " . ($datos['nombre'] ?? 'estudiante desconocido') . ": " . $e->getMessage();
            }
        }

        \Log::info('Importación completada. Inscritos: ' . $estudiantesInscritos . ', Ya inscritos: ' . $estudiantesYaInscritos);

        return response()->json([
            'message' => 'Importación completada',
            'inscritos' => $estudiantesInscritos,
            'ya_inscritos' => $estudiantesYaInscritos,
            'errores' => $errores
        ]);
    }
}
