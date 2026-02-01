<?php

namespace App\Http\Controllers;

use App\Models\Asistencia;
use App\Models\Inscripcion;
use Illuminate\Http\Request;

class AsistenciaController extends Controller
{
    // Obtener asistencias de un curso en una fecha específica
    public function getAsistencias($cursoId, Request $request)
    {
        $fecha = $request->query('fecha', now()->format('Y-m-d'));

        // Obtener todos los estudiantes inscritos
        $estudiantes = Inscripcion::where('curso_id', $cursoId)
            ->with('estudiante')
            ->get();

        $asistenciasRegistradas = Asistencia::where('curso_id', $cursoId)
            ->where('fecha', $fecha)
            ->get()
            ->keyBy('estudiante_id');

        $resultado = $estudiantes->map(function ($inscripcion) use ($asistenciasRegistradas) {
            $asistencia = $asistenciasRegistradas->get($inscripcion->estudiante_id);

            return [
                'estudiante_id' => $inscripcion->estudiante_id,
                'nombre' => $inscripcion->estudiante->nombre,
                'cedula' => $inscripcion->estudiante->cedula,
                'presente' => $asistencia?->presente ?? false,
                'nota' => $asistencia?->nota ?? null,
                'tiene_registro' => $asistencia !== null
            ];
        });

        return response()->json([
            'fecha' => $fecha,
            'curso_id' => $cursoId,
            'asistencias' => $resultado,
            'registros_reales_count' => $asistenciasRegistradas->count()
        ]);
    }

    // Verificar si un estudiante ya tiene asistencia registrada en esa fecha
    public function verificarAsistenciaExistente($cursoId, $estudianteId, Request $request)
    {
        try {
            $fecha = $request->query('fecha');

            if (!$fecha) {
                return response()->json([
                    'success' => false,
                    'message' => 'Se requiere parámetro fecha'
                ], 400);
            }

            $asistencia = Asistencia::where('curso_id', $cursoId)
                ->where('estudiante_id', $estudianteId)
                ->where('fecha', $fecha)
                ->first();

            return response()->json([
                'existe' => $asistencia !== null,
                'asistencia' => $asistencia ? [
                    'id' => $asistencia->id,
                    'presente' => $asistencia->presente,
                    'nota' => $asistencia->nota,
                    'fecha_registro' => $asistencia->created_at,
                ] : null
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error verificando asistencia: ' . $e->getMessage()
            ], 500);
        }
    }

    // Registrar asistencia (guardar múltiples registros - solo UNA por día)
    public function registrarAsistencia($cursoId, Request $request)
    {
        $validated = $request->validate([
            'fecha' => 'required|date_format:Y-m-d',
            'asistencias' => 'required|array',
            'asistencias.*.estudiante_id' => 'required|integer|exists:estudiantes,id',
            'asistencias.*.presente' => 'required|boolean',
            'asistencias.*.nota' => 'nullable|string|max:255',
        ]);

        try {
            \App\Models\Curso::findOrFail($cursoId);

            foreach ($validated['asistencias'] as $item) {
                Asistencia::updateOrCreate(
                    [
                        'curso_id' => $cursoId,
                        'estudiante_id' => $item['estudiante_id'],
                        'fecha' => $validated['fecha'],
                    ],
                    [
                        'presente' => $item['presente'],
                        'nota' => $item['nota'] ?? null,
                    ]
                );
            }

            return response()->json([
                'success' => true,
                'message' => 'Asistencia registrada correctamente'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error al registrar asistencia: ' . $e->getMessage()
            ], 500);
        }
    }

    // Verificar si un día específico es un día de clase del curso
    public function verificarDiaDeClase($cursoId, Request $request)
    {
        try {
            $fecha = $request->query('fecha');

            if ($fecha) {
                $fechaObj = \Carbon\Carbon::createFromFormat('Y-m-d', $fecha);
            } else {
                $fechaObj = now();
            }

            $diaDeLaSemanaEnIngles = $fechaObj->format('l'); // 'Monday', 'Tuesday', etc.

            $diasMap = [
                'Monday' => 'lunes',
                'Tuesday' => 'martes',
                'Wednesday' => 'miércoles',
                'Thursday' => 'jueves',
                'Friday' => 'viernes',
                'Saturday' => 'sábado',
                'Sunday' => 'domingo'
            ];

            $diaEspanol = $diasMap[$diaDeLaSemanaEnIngles];

            $tieneClaseEseDia = \App\Models\Horario::where('curso_id', $cursoId)
                ->whereRaw('LOWER(dia) = ?', [strtolower($diaEspanol)])
                ->exists();

            \Log::debug("Verificar clase - Fecha: {$fechaObj->format('Y-m-d')}, Día: {$diaEspanol}, Existe: " . ($tieneClaseEseDia ? 'Sí' : 'No'));

            if (!$tieneClaseEseDia) {
                return response()->json([
                    'success' => false,
                    'message' => "Este curso no tiene clase el {$diaEspanol}",
                    'fecha' => $fechaObj->format('Y-m-d'),
                    'dia' => $diaEspanol,
                    'tiene_clase' => false
                ], 403);
            }

            return response()->json([
                'success' => true,
                'message' => "El {$diaEspanol} hay clase en este curso",
                'fecha' => $fechaObj->format('Y-m-d'),
                'dia' => $diaEspanol,
                'tiene_clase' => true
            ]);
        } catch (\Exception $e) {
            \Log::error("Error en verificarDiaDeClase: " . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error verificando día de clase: ' . $e->getMessage()
            ], 500);
        }
    }

    // Eliminar asistencia de un día específico (para limpiar datos viejos)
    public function eliminarAsistenciasDelDia($cursoId, Request $request)
    {
        try {
            $fecha = $request->query('fecha');

            \Log::info("DELETE: Eliminar asistencias", [
                'curso_id' => $cursoId,
                'curso_id_type' => gettype($cursoId),
                'fecha' => $fecha,
                'fecha_type' => gettype($fecha),
                'query_params' => $request->query()
            ]);

            if (!$fecha) {
                return response()->json([
                    'success' => false,
                    'message' => 'Se requiere parámetro fecha'
                ], 400);
            }

            // Verificar registros antes de eliminar - con todas las condiciones
            $queryAntes = Asistencia::where('curso_id', $cursoId)
                ->where('fecha', $fecha);

            $registrosAntes = $queryAntes->count();

            \Log::info("Query antes:", [
                'sql' => $queryAntes->toSql(),
                'bindings' => $queryAntes->getBindings(),
                'count' => $registrosAntes
            ]);

            // Si no hay registros, verificar con diferentes tipos de dato
            if ($registrosAntes == 0) {
                $registrosConString = Asistencia::where('curso_id', (string)$cursoId)
                    ->where('fecha', $fecha)
                    ->count();

                \Log::info("Registros con curso_id como string: {$registrosConString}");

                $allRegistros = Asistencia::where('fecha', $fecha)->get();
                \Log::info("Todos los registros para fecha {$fecha}: " . $allRegistros->count());
                \Log::info("Detalles: " . json_encode($allRegistros->toArray()));
            }

            $eliminadas = Asistencia::where('curso_id', $cursoId)
                ->where('fecha', $fecha)
                ->delete();

            // Verificar registros después de eliminar
            $registrosDespues = Asistencia::where('curso_id', $cursoId)
                ->where('fecha', $fecha)
                ->count();

            \Log::info("Registros eliminados: {$eliminadas}, Registros después: {$registrosDespues}");

            return response()->json([
                'success' => true,
                'message' => "Se eliminaron {$eliminadas} registros de asistencia para {$fecha}",
                'eliminados' => $eliminadas,
                'antes' => $registrosAntes,
                'despues' => $registrosDespues
            ]);
        } catch (\Exception $e) {
            \Log::error("Error eliminando asistencias: " . $e->getMessage());
            \Log::error("Stack trace: " . $e->getTraceAsString());
            return response()->json([
                'success' => false,
                'message' => 'Error eliminando asistencias: ' . $e->getMessage()
            ], 500);
        }
    }

    // Obtener historial de asistencias de un curso (solo días con clase)
    public function historialCurso($cursoId)
    {
        try {

            $asistencias = Asistencia::where('curso_id', $cursoId)
                ->with('estudiante')
                ->orderBy('fecha', 'DESC')
                ->orderBy('sesion', 'ASC')
                ->orderBy('created_at', 'DESC')
                ->get();

            $historial = $asistencias->groupBy(function($item) {
                return $item->fecha->format('Y-m-d') . '|' . ($item->sesion ?? 'general');
            })->map(function ($group) {
                $primer = $group[0];
                $fecha = $primer->fecha;
                $sesion = $primer->sesion;

                return [
                    'fecha' => $fecha->format('Y-m-d'),
                    'sesion' => $sesion ?? 'General',
                    'fecha_formateada' => $this->formatearFechaEspanol($fecha),
                    'presentes' => $group->where('presente', true)->count(),
                    'ausentes' => $group->where('presente', false)->count(),
                    'total' => $group->count(),
                    'estudiantes' => $group->map(function ($a) {
                        return [
                            'estudiante_id' => $a->estudiante_id,
                            'nombre' => $a->estudiante->nombre,
                            'cedula' => $a->estudiante->cedula,
                            'presente' => $a->presente,
                            'nota' => $a->nota,
                        ];
                    }),
                ];
            })->values();

            return response()->json($historial);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error obteniendo historial: ' . $e->getMessage()
            ], 500);
        }
    }

    // Función auxiliar para formatear fecha en español
    private function formatearFechaEspanol($fecha)
    {
        $dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
        $meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
                  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

        $dia_semana = $dias[$fecha->dayOfWeek];
        $dia = $fecha->day;
        $mes = $meses[$fecha->month - 1];
        $año = $fecha->year;

        return ucfirst($dia_semana) . ", $dia de $mes de $año";
    }


    public function historialTodosCursos()
    {
        try {

            $asistencias = Asistencia::with(['estudiante', 'curso'])
                ->orderBy('fecha', 'DESC')
                ->orderBy('created_at', 'DESC')
                ->get();

            // Agrupar por curso y fecha
            $historialPorCurso = $asistencias->groupBy('curso_id')->map(function ($asistenciasDelCurso) {
                $historialDelCurso = $asistenciasDelCurso->groupBy(function($item) {
                    return $item->fecha->format('Y-m-d') . '|' . ($item->sesion ?? 'general');
                })->map(function ($group) {
                    $primer = $group[0];
                    $fecha = $primer->fecha;
                    $sesion = $primer->sesion;

                    return [
                        'fecha' => $fecha->format('Y-m-d'),
                        'sesion' => $sesion ?? 'General',
                        'presentes' => $group->where('presente', true)->count(),
                        'ausentes' => $group->where('presente', false)->count(),
                        'total' => $group->count(),
                        'estudiantes' => $group->map(function ($a) {
                            return [
                                'estudiante_id' => $a->estudiante_id,
                                'nombre' => $a->estudiante->nombre,
                                'cedula' => $a->estudiante->cedula,
                                'presente' => $a->presente,
                                'nota' => $a->nota,
                            ];
                        })->values(),
                    ];
                })->values();

                return [
                    'curso_id' => $asistenciasDelCurso[0]->curso_id,
                    'curso_nombre' => $asistenciasDelCurso[0]->curso->nombre,
                    'historial' => $historialDelCurso,
                ];
            })->values();

            return response()->json([
                'success' => true,
                'total_registros' => $asistencias->count(),
                'cursos_con_asistencias' => count($historialPorCurso),
                'data' => $historialPorCurso,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error obteniendo historial completo: ' . $e->getMessage()
            ], 500);
        }
    }

    public function resumenEstudiante($cursoId, $estudianteId)
    {
        $asistencias = Asistencia::where('curso_id', $cursoId)
            ->where('estudiante_id', $estudianteId)
            ->get();

        $total = $asistencias->count();
        $presentes = $asistencias->where('presente', true)->count();
        $ausentes = $total - $presentes;
        $porcentaje = $total > 0 ? ($presentes / $total) * 100 : 0;

        return response()->json([
            'estudiante_id' => $estudianteId,
            'curso_id' => $cursoId,
            'total_clases' => $total,
            'presentes' => $presentes,
            'ausentes' => $ausentes,
            'porcentaje_asistencia' => round($porcentaje, 2),
        ]);
    }

    public function index()
    {
        return Asistencia::with('estudiante', 'curso')->get();
    }

    public function store(Request $request)
    {
        return Asistencia::create($request->all());
    }

    public function show(Asistencia $asistencia)
    {
        return $asistencia->load('estudiante', 'curso');
    }

    public function update(Request $request, Asistencia $asistencia)
    {
        $asistencia->update($request->all());
        return $asistencia;
    }

    public function destroy(Asistencia $asistencia)
    {
        $asistencia->delete();
        return response()->noContent();
    }
}
