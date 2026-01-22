<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'role' => ['required', 'in:admin,client'],
        ]);

        $credentials = config('simulated-auth.credentials');
        $expected = $credentials[$data['role']] ?? null;

        if ($expected === null
            || $expected['email'] !== $data['email']
            || $expected['password'] !== $data['password']) {
            return response()->json(['message' => 'Invalid credentials'], 401);
        }

        $tokens = config('simulated-auth.tokens');
        $token = null;
        $user = null;

        foreach ($tokens as $candidateToken => $candidateUser) {
            if (($candidateUser['role'] ?? null) === $data['role']) {
                $token = $candidateToken;
                $user = $candidateUser;
                break;
            }
        }

        return response()->json([
            'token' => $token,
            'user' => $user,
        ]);
    }
}
