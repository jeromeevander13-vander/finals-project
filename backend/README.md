<p align="center"><a href="https://laravel.com" target="_blank"><img src="https://raw.githubusercontent.com/laravel/art/master/logo-lockup/5%20SVG/2%20CMYK/1%20Full%20Color/laravel-logolockup-cmyk-red.svg" width="400" alt="Laravel Logo"></a></p>

<p align="center">
<a href="https://github.com/laravel/framework/actions"><img src="https://github.com/laravel/framework/workflows/tests/badge.svg" alt="Build Status"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/dt/laravel/framework" alt="Total Downloads"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/v/laravel/framework" alt="Latest Stable Version"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/l/laravel/framework" alt="License"></a>
</p>

## About Laravel

Laravel is a web application framework with expressive, elegant syntax. We believe development must be an enjoyable and creative experience to be truly fulfilling. Laravel takes the pain out of development by easing common tasks used in many web projects, such as:

- [Simple, fast routing engine](https://laravel.com/docs/routing).
- [Powerful dependency injection container](https://laravel.com/docs/container).
- Multiple back-ends for [session](https://laravel.com/docs/session) and [cache](https://laravel.com/docs/cache) storage.
- Expressive, intuitive [database ORM](https://laravel.com/docs/eloquent).
- Database agnostic [schema migrations](https://laravel.com/docs/migrations).
- [Robust background job processing](https://laravel.com/docs/queues).
- [Real-time event broadcasting](https://laravel.com/docs/broadcasting).

Laravel is accessible, powerful, and provides tools required for large, robust applications.

## GrabIt local database

The backend is configured for MySQL or MariaDB at `127.0.0.1:3306`. Create the `grabit_db`
database, configure `.env` from `.env.example`, then apply migrations:

```bash
php artisan migrate
```

Migrations are additive and preserve existing user, product, and order rows. Do not use
`migrate:fresh` on a database with data; it drops every table.

To prepare the base local catalog and accounts, run `php artisan db:seed`. The
`admin@grabit.com` and `client@grabit.com` accounts use `password` for local development.

After the catalog exists, you can optionally load demo-only data with:

```bash
php artisan db:seed --class=GrabitDemoSeeder
```

This idempotently adds demo vouchers, three riders, eight customers, inventory records, and 90
orders spread across the previous 30 days, including order items and payment records. Demo accounts
use `DemoPass123!`; the rider emails are `rider1@grabit.test` through `rider3@grabit.test`, and
customer emails are `customer01@grabit.test` through `customer08@grabit.test`. Run this seeder only
in a local or non-production environment.

## Mobile API v1

The versioned JSON API is available under `/api/v1`; existing API and web routes remain available.
Register with `POST /api/v1/register` (registration still requires email verification), then sign in
with `POST /api/v1/login`. A successful login returns a Sanctum bearer token and user profile. Send
it as `Authorization: Bearer <token>` to the authenticated endpoints. `GET /api/v1/me` returns the
profile and `POST /api/v1/logout` revokes the current token.

Public catalog endpoints are `GET /api/v1/categories`, `GET /api/v1/products`, and
`GET /api/v1/products/{id}`. Product listing accepts `search`, `category_id`, `page`, and
`per_page` query parameters; `per_page` is capped at 50. Product responses deliberately omit
internal cost and low-stock threshold fields.

`POST /api/v1/vouchers/validate` accepts a voucher `code` and an `items` array of
`{ "product_id": 1, "quantity": 2 }` entries. Authenticated order creation at
`POST /api/v1/orders` accepts the same `items`, plus optional `voucher_code`, `notes`, required
`payment_method` (`cash_on_delivery`, `gcash`, or `card`), and required `shipping_address`. Prices,
discounts, stock, and totals are calculated by the server; the default PHP 49 delivery fee can be
changed with `GRABIT_DELIVERY_FEE` in the backend `.env`.
Orders can be listed with `GET /api/v1/orders` and fetched with `GET /api/v1/orders/{id}`; users
only receive their own orders.

The admin app uses admin-only routes under `/api/v1/admin` for dashboard metrics, order/rider
management, rider lookup, product inventory search, and stock adjustments. These require a verified
Sanctum token from a user with the `admin` role. Net profit is reported as unavailable until every
delivered order item has a recorded product cost; stock changes are recorded in `inventory_logs`.
The admin app can list categories with `GET /api/v1/admin/categories` and create one with
`POST /api/v1/admin/categories` using a required `name` and optional `image_url`. Category slugs are
generated uniquely by the server, and `GET /api/v1/admin/products` accepts `category_id` to filter
inventory. Admins can create products with `POST /api/v1/admin/products` and update them with
`PUT /api/v1/admin/products/{id}` using `category_id`, `name`, optional `description`, `base_price`,
optional `cost_price`, `stock_qty`, `low_stock_threshold`, optional `image_url`, and `is_active`.
Product slugs are generated uniquely by the server, and `base_price` maps to the catalog price.
Initial stock and stock changes made during edits are recorded in `inventory_logs`.

## Email verification

API registrations send a signed verification link and do not issue an authentication token until
the address is verified. Configure the `MAIL_*` settings in `.env`, and set `APP_URL` to a backend
URL reachable from the device opening the email link. For local testing on a physical phone, use
the computer's LAN IP instead of `localhost`. Verification links expire after 60 minutes.

## Learning Laravel

Laravel has the most extensive and thorough [documentation](https://laravel.com/docs) and video tutorial library of all modern web application frameworks, making it a breeze to get started with the framework. You can also check out [Laravel Learn](https://laravel.com/learn), where you will be guided through building a modern Laravel application.

If you don't feel like reading, [Laracasts](https://laracasts.com) can help. Laracasts contains thousands of video tutorials on a range of topics including Laravel, modern PHP, unit testing, and JavaScript. Boost your skills by digging into our comprehensive video library.

## Laravel Sponsors

We would like to extend our thanks to the following sponsors for funding Laravel development. If you are interested in becoming a sponsor, please visit the [Laravel Partners program](https://partners.laravel.com).

### Premium Partners

- **[Vehikl](https://vehikl.com)**
- **[Tighten Co.](https://tighten.co)**
- **[Kirschbaum Development Group](https://kirschbaumdevelopment.com)**
- **[64 Robots](https://64robots.com)**
- **[Curotec](https://www.curotec.com/services/technologies/laravel)**
- **[DevSquad](https://devsquad.com/hire-laravel-developers)**
- **[Redberry](https://redberry.international/laravel-development)**
- **[Active Logic](https://activelogic.com)**

## Contributing

Thank you for considering contributing to the Laravel framework! The contribution guide can be found in the [Laravel documentation](https://laravel.com/docs/contributions).

## Code of Conduct

In order to ensure that the Laravel community is welcoming to all, please review and abide by the [Code of Conduct](https://laravel.com/docs/contributions#code-of-conduct).

## Security Vulnerabilities

If you discover a security vulnerability within Laravel, please send an e-mail to Taylor Otwell via [taylor@laravel.com](mailto:taylor@laravel.com). All security vulnerabilities will be promptly addressed.

## License

The Laravel framework is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).
