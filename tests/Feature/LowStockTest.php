<?php

namespace Tests\Feature;

use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LowStockTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_returns_products_below_the_configured_threshold_by_lowest_stock_first(): void
    {
        config(['inventory.low_stock_threshold' => 10]);

        $lowest = Product::factory()->create(['stock_quantity' => 2]);
        $low = Product::factory()->create(['stock_quantity' => 4]);
        Product::factory()->create(['stock_quantity' => 15]);

        $this->getJson('/api/products/low-stock')
            ->assertOk()
            ->assertJsonPath('threshold', 10)
            ->assertJsonPath('data.0.id', $lowest->id)
            ->assertJsonPath('data.1.id', $low->id)
            ->assertJsonCount(2, 'data');
    }

    public function test_it_uses_a_valid_threshold_query_parameter(): void
    {
        Product::factory()->create(['stock_quantity' => 4]);
        $matching = Product::factory()->create(['stock_quantity' => 8]);
        Product::factory()->create(['stock_quantity' => 10]);

        $this->getJson('/api/products/low-stock?threshold=9')
            ->assertOk()
            ->assertJsonPath('threshold', 9)
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.1.id', $matching->id);
    }

    public function test_it_returns_a_bad_request_for_invalid_thresholds(): void
    {
        foreach (['abc', '-1'] as $threshold) {
            $this->getJson('/api/products/low-stock?threshold='.$threshold)
                ->assertBadRequest()
                ->assertJsonPath('message', 'The threshold query parameter must be a non-negative number.');
        }
    }
}
