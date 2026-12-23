<?php

namespace Tests\Feature;

use App\Jobs\SendOrderConfirmationJob;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class OrderCreationTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_creates_an_order_and_deducts_stock(): void
    {
        Queue::fake();

        $product = Product::factory()->create([
            'price' => 50,
            'tax_percentage' => 8,
            'stock_quantity' => 10,
        ]);

        $response = $this->postJson('/api/orders', [
            'customer' => ['name' => 'Test Customer', 'email' => 'test@example.com'],
            'items' => [['product_id' => $product->id, 'quantity' => 2]],
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.subtotal', '100.00')
            ->assertJsonPath('data.tax', '8.00')
            ->assertJsonPath('data.grand_total', '108.00');

        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'stock_quantity' => 8,
        ]);
        $this->assertDatabaseHas('order_items', [
            'product_id' => $product->id,
            'quantity' => 2,
            'unit_price' => '50.00',
            'tax_amount' => '8.00',
            'line_total' => '108.00',
        ]);
        $this->assertDatabaseHas('stock_movements', [
            'product_id' => $product->id,
            'quantity' => -2,
            'movement_type' => 'sale',
        ]);

        $this->assertDatabaseHas('customers', ['email' => 'test@example.com']);
        Queue::assertPushed(SendOrderConfirmationJob::class);
    }

    public function test_it_rejects_an_order_when_stock_is_insufficient(): void
    {
        Queue::fake();

        $product = Product::factory()->create(['stock_quantity' => 1]);

        $response = $this->postJson('/api/orders', [
            'customer' => ['name' => 'Test Customer', 'email' => 'test@example.com'],
            'items' => [['product_id' => $product->id, 'quantity' => 2]],
        ]);

        $response->assertUnprocessable();

        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'stock_quantity' => 1,
        ]);
        $this->assertDatabaseCount('order_items', 0);
        $this->assertDatabaseCount('stock_movements', 0);

        Queue::assertNothingPushed();
    }

    public function test_it_reuses_an_existing_customer_by_email(): void
    {
        Queue::fake();

        $customer = Customer::factory()->create(['email' => 'existing@example.com']);
        $product = Product::factory()->create(['stock_quantity' => 5]);

        $this->postJson('/api/orders', [
            'customer' => ['name' => 'Updated Name', 'email' => 'existing@example.com'],
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ])->assertCreated();

        $this->assertDatabaseCount('customers', 1);
        $this->assertDatabaseHas('orders', ['customer_id' => $customer->id]);
    }

    public function test_it_rejects_zero_quantity(): void
    {
        $product = Product::factory()->create();

        $this->postJson('/api/orders', [
            'customer' => ['name' => 'Test Customer', 'email' => 'test@example.com'],
            'items' => [['product_id' => $product->id, 'quantity' => 0]],
        ])->assertUnprocessable();
    }

    public function test_it_returns_customer_order_history_by_email(): void
    {
        Queue::fake();

        $product = Product::factory()->create([
            'price' => 25,
            'tax_percentage' => 5,
            'stock_quantity' => 3,
        ]);

        $this->postJson('/api/orders', [
            'customer' => ['name' => 'History Customer', 'email' => 'history@example.com'],
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ])->assertCreated();

        $this->getJson('/api/customers/orders?email=history%40example.com')
            ->assertOk()
            ->assertJsonPath('data.0.customer.email', 'history@example.com')
            ->assertJsonPath('data.0.grand_total', '26.25');
    }

    public function test_customer_order_history_is_paginated_ten_at_a_time(): void
    {
        $customer = Customer::factory()->create(['email' => 'pages@example.com']);
        $product = Product::factory()->create();

        for ($index = 0; $index < 25; $index++) {
            $order = Order::query()->create([
                'customer_id' => $customer->id,
                'subtotal' => 10,
                'tax' => 1,
                'grand_total' => 11,
            ]);
            $order->items()->create([
                'product_id' => $product->id,
                'quantity' => 1,
                'unit_price' => 10,
                'tax_percentage' => 10,
                'line_subtotal' => 10,
                'tax_amount' => 1,
                'line_total' => 11,
            ]);
        }

        $this->getJson('/api/customers/orders?email=pages%40example.com&page=1')
            ->assertOk()
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.total', 25)
            ->assertJsonPath('meta.last_page', 3)
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('data.0.items.0.product_name', $product->name);

        $this->getJson('/api/customers/orders?email=pages%40example.com&page=3')
            ->assertOk()
            ->assertJsonPath('meta.current_page', 3)
            ->assertJsonCount(5, 'data');
    }

    public function test_order_history_for_a_valid_email_without_orders_is_empty(): void
    {
        $this->getJson('/api/customers/orders?email=unknown%40example.com')
            ->assertOk()
            ->assertJsonPath('meta.total', 0)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonCount(0, 'data');
    }

    public function test_order_history_rejects_an_invalid_email(): void
    {
        $this->getJson('/api/customers/orders?email=invalid-email')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    }
}
