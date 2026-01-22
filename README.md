# PedidoFlow (MVP)

MVP de gestión de pedidos y pagos simulados.

## Stack
- Backend: Laravel API
- Frontend: React + Vite
- DB: MySQL

## Requisitos
- PHP 8.2+
- Composer
- Node 18+
- MySQL

## Configuración rápida
1) Backend
```
composer install
cp .env.example .env
php artisan key:generate
```

2) MySQL (ajusta en `.env`)
```
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=laravel_eloquent
DB_USERNAME=root
DB_PASSWORD=
```

3) Migraciones + seed
```
php artisan migrate
php artisan db:seed
```

4) Levantar backend
```
php artisan serve
```

5) Frontend
```
cd frontend
npm install
npm run dev
```

## Auth simulada
- Admin: admin@example.com / admin123
- Cliente: client@example.com / client123

Login: `POST /api/login`

Responde con un `token` para usar en `Authorization: Bearer <token>`.

## Endpoints
- `GET /api/products?search=&page=&sort=`
- `POST /api/products` (solo admin)
- `PUT /api/products/{id}` (solo admin)
- `DELETE /api/products/{id}` (solo admin)
- `GET /api/orders?status=paid` (solo admin)
- `POST /api/orders` (solo cliente)
- `GET /api/orders/{id}` (solo cliente dueño)
- `POST /api/orders/{id}/checkout` (solo cliente dueño)

## Tests
```
php artisan test
```

## Postman
Importa `docs/postman_collection.json` y define variables:
- `base_url`: http://localhost:8000
- `token`: admin-token o client-token
- `order_id`: id del pedido a consultar/checkout
