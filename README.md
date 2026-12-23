<<<<<<< HEAD
# Store Order & Inventory Management

A Laravel 12 starter implementation for the Mallow Technologies Laravel Developer Mini Task.

## Features

- Product and customer catalog
- Multi-line order creation
- Server-side subtotal, tax, and grand-total calculation
- Inventory deduction protected by database transactions and row locks
- Stock movement audit records
- Customer order history
- Configurable low-stock endpoint
- Queued order-confirmation simulation
- Responsive Blade billing screen
- Feature tests and sample seed data

## Requirements

- PHP 8.2+
- Composer 2
- MySQL 8+ (or a compatible database supporting row-level locks)
- Node.js is not required for the included Blade UI

## Setup

```bash
composer install
cp .env.example .env
php artisan key:generate
```

Configure the MySQL database in `.env`, then run:

```bash
php artisan migrate --seed
```

Set `LOW_STOCK_THRESHOLD` in `.env` to change the low-stock threshold.

## Queue

The default local configuration uses the database queue. Create the queue table if it is not present in your Laravel installation:

```bash
php artisan make:queue-table
php artisan migrate
php artisan queue:work
```

The order confirmation job is dispatched after the order transaction commits. It writes a simulation entry to the Laravel log.

## Run

```bash
php artisan serve
```

Open `http://127.0.0.1:8000`.

## API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/products` | Paginated product list |
| GET | `/api/products/low-stock` | Products below configured threshold |
| POST | `/api/orders` | Create an order |
| GET | `/api/orders/{id}` | Get order details |
| GET | `/api/customers/orders?email=...` | Customer order history |

### Create order example

```json
{
  "customer": {
    "name": "John",
    "email": "john@example.com"
  },
  "items": [
    {"product_id": 1, "quantity": 2},
    {"product_id": 2, "quantity": 5}
  ]
}
```

The backend reads prices and tax percentages from the database. Client-supplied prices are never accepted.

## Inventory consistency

The order service locks all selected product rows using `lockForUpdate()` inside a database transaction. Product IDs are locked in ascending order to reduce deadlock risk. Stock is checked after locking and decremented in the same transaction as order and order-item creation. Insufficient stock throws a validation exception and rolls back all database changes. The confirmation job is dispatched only after commit.

Use MySQL or another database with real row-level locking when validating concurrent billing-counter behavior. SQLite tests verify business behavior but do not prove production row-lock semantics.

## Money and rounding

Prices and calculated amounts are stored as `DECIMAL(12,2)`. Each line subtotal and tax amount is rounded to two decimal places before order-level totals are summed. For a larger financial system, consider integer minor currency units or a dedicated money library and confirm the jurisdiction-specific tax rounding rules.

## Tests

```bash
php artisan test
```

The test suite covers successful order creation, tax totals, stock deduction, customer reuse, insufficient stock, invalid quantities, and low-stock listing.

## Prompt log

Exact AI prompts must be preserved in chronological order under `/prompts`. `prompts/01-master-prompt.md` records the initial project brief. Add each subsequent prompt as a new numbered file without rewriting its original wording.

## Notes and assumptions

- Customer identity is based on unique email.
- If an existing customer's name is supplied again, this starter updates the customer's name to the latest supplied value.
- Duplicate product IDs in one request are rejected by validation; each product should appear once with its aggregated quantity.
- Low stock means `stock_quantity < LOW_STOCK_THRESHOLD`.
- The included billing UI is intentionally lightweight and uses the REST API.
- Authentication and authorization were not specified in the assignment and are not included in this assessment starter.
=======
# store-billing-inventory-mini-system
Build a small Laravel application that lets a retail counter record customer orders against a product catalog and keep stock in sync.
>>>>>>> 91f19f79fa4d0daa547f890b2f9f233339efbbaf
