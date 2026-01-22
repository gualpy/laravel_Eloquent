<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SimulatedAuth
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $header = $request->header('Authorization', '');
        $token = '';

        if (str_starts_with($header, 'Bearer ')) {
            $token = trim(substr($header, 7));
        }

        $user = $token !== '' ? config('simulated-auth.tokens')[$token] ?? null : null;

        if ($user === null) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $request->attributes->set('simulated_user', $user);

        return $next($request);
    }
}
