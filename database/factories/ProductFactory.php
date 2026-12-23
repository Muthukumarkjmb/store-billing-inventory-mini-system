<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<\App\Models\Product> */
class ProductFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->words(2, true),
            'code' => fake()->unique()->bothify('SKU-####'),
            'price' => fake()->randomFloat(2, 10, 1000),
            'tax_percentage' => fake()->randomElement([0, 5, 8, 12, 18]),
            'stock_quantity' => fake()->numberBetween(0, 100),
        ];
    }
}
