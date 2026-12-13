<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\View\View;

class MobileAuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string'],
            'email' => ['required', 'string', 'email', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'The given data was invalid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $credentials = $validator->validated();
        $user = new User([
            'name' => $credentials['name'],
            'email' => $credentials['email'],
            'password' => $credentials['password'],
            'role' => User::ROLE_CUSTOMER,
        ]);

        $user->save();
        $user->sendEmailVerificationNotification();

        return response()->json([
            'message' => 'Registration successful. Check your email to verify your account.',
        ], 202);
    }

    public function login(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'The given data was invalid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $credentials = $validator->validated();
        $user = User::where('email', $credentials['email'])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            return response()->json([
                'message' => 'The provided credentials are incorrect.',
            ], 401);
        }

        if (! $user->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Verify your email address before signing in.',
                'code' => 'email_not_verified',
            ], 403);
        }

        $token = $user->createToken('mobile-app')->plainTextToken;

        return response()->json([
            'message' => 'Login successful',
            'token' => $token,
            'user' => $user,
        ]);
    }

    public function resendVerificationEmail(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'email' => ['required', 'string', 'email'],
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'The given data was invalid.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = User::where('email', $validator->validated()['email'])->first();

        if ($user && ! $user->hasVerifiedEmail()) {
            $user->sendEmailVerificationNotification();
        }

        return response()->json([
            'message' => 'If the address needs verification, a verification email has been sent.',
        ], 202);
    }

    public function exchangeVerificationTicket(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ticket' => ['required', 'string', 'size:64'],
        ]);
        $ticketHash = hash('sha256', $validated['ticket']);

        $userId = DB::transaction(function () use ($ticketHash): ?int {
            $ticket = DB::table('email_verification_tickets')
                ->where('token_hash', $ticketHash)
                ->where('expires_at', '>', now())
                ->first();

            if (! $ticket) {
                return null;
            }

            $deleted = DB::table('email_verification_tickets')
                ->where('id', $ticket->id)
                ->where('expires_at', '>', now())
                ->delete();

            return $deleted === 1 ? (int) $ticket->user_id : null;
        });

        if (! $userId) {
            return response()->json([
                'message' => 'This verification link has expired or was already used. Please sign in.',
            ], 410);
        }

        $user = User::findOrFail($userId);

        if (! $user->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Verify your email address before signing in.',
                'code' => 'email_not_verified',
            ], 403);
        }

        return response()->json([
            'message' => 'Email verified and signed in successfully.',
            'token' => $user->createToken('mobile-app')->plainTextToken,
            'user' => $user,
        ]);
    }

    public function verifyEmail(int $id, string $hash, Request $request): View
    {
        $user = User::findOrFail($id);

        if (! hash_equals(sha1($user->getEmailForVerification()), $hash)) {
            abort(403);
        }

        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
        }

        $ticket = $request->query('ticket');
        if (
            ! is_string($ticket)
            || ! DB::table('email_verification_tickets')
                ->where('user_id', $user->id)
                ->where('token_hash', hash('sha256', $ticket))
                ->where('expires_at', '>', now())
                ->exists()
        ) {
            $ticket = null;
        }

        return view('auth.email-verified', compact('ticket'));
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Logged out successfully',
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => $request->user(),
        ]);
    }
}
