# GrabIt Backend API

RESTful API backend for GrabIt built with Laravel, using Laravel Sanctum for bearer token authentication.

## Base URL (Local)

http://127.0.0.1:8000/api

## Local Setup

1. Install PHP dependencies: `composer install`
2. Create `.env` and generate key: `cp .env.example .env && php artisan key:generate`
3. Run migrations and seeders: `php artisan migrate --seed`
4. Start the local server: `php artisan serve`

## Required Headers

| Header | Value | Usage |
| :--- | :--- | :--- |
| Accept | application/json | Required on all API requests |
| Content-Type | application/json | Required on POST requests |
| Authorization | Bearer <token> | Required on auth:sanctum routes |

## Endpoints Summary

| Method | Endpoint | Auth / Middleware | Purpose | Expected Status |
| :--- | :--- | :--- | :--- | :--- |
| GET | /api/ping | Public | Health check | 200 OK |
| GET | /api/v1/products | Public | Fetch product catalog | 200 OK |
| POST | /api/v1/login | Public (throttle:6,1) | Authenticate and issue token | 200 OK, 422 |
| POST | /api/v1/logout | auth:sanctum | Revoke active token | 200 OK, 401 |

## Example Payloads

**GET /api/ping (200 OK):**
{"status": "ok", "message": "Laravel API is reachable"}

**POST /api/v1/login (Request):**
{"email": "user@example.com", "password": "your-password"}

**POST /api/v1/login (200 OK):**
{"message": "Login successful", "token": "<sanctum-bearer-token>", "user": {"id": 19, "name": "Example User", "email": "user@example.com", "role": "customer"}}

**POST /api/v1/logout (200 OK):**
{"message": "Logged out successfully"}