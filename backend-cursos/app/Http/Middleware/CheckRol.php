<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckRol
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next, string $rol): Response
    {
        if (auth()->check() && auth()->user()->rol === $rol) {
            return $next($request);
        }

        return response()->json(['error' => 'Acceso denegado. Se requiere rol: ' . $rol], 403);
    }
}
