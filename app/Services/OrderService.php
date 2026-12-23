<?php

namespace App\Services;

use App\Jobs\SendOrderConfirmationJob;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderService
{
    /**
     * Create an order while serializing access to the affected stock rows.
     *
     * Monetary values are rounded to two decimals per line, then summed.
     */
    public function create(array $payload): Order
    {
        $order = DB::transaction(function () use ($payload): Order {
            $quantities = collect($payload['items'])
                ->mapWithKeys(fn (array $item) => [(int) $item['product_id'] => (int) $item['quantity']]);

            // Sort IDs so concurrent orders acquire row locks in the same order.
            $productIds = $quantities->keys()->sort()->values();

            $products = Product::query()
                ->whereIn('id', $productIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            if ($products->count() !== $productIds->count()) {
                throw ValidationException::withMessages([
                    'items' => ['One or more selected products do not exist.'],
                ]);
            }

            foreach ($quantities as $productId => $quantity) {
                $product = $products->get($productId);

                if ($product->stock_quantity < $quantity) {
                    throw ValidationException::withMessages([
                        'items' => ["Insufficient stock for {$product->name}. Available: {$product->stock_quantity}."],
                    ]);
                }
            }

            $customer = Customer::query()->firstOrCreate(
                ['email' => mb_strtolower($payload['customer']['email'])],
                ['name' => $payload['customer']['name']]
            );

            // Keep the customer's latest supplied name in sync when email already exists.
            if ($customer->name !== $payload['customer']['name']) {
                $customer->update(['name' => $payload['customer']['name']]);
            }

            $subtotal = 0.0;
            $taxTotal = 0.0;
            $lines = [];

            foreach ($quantities as $productId => $quantity) {
                $product = $products->get($productId);
                $lineSubtotal = round($quantity * (float) $product->price, 2);
                $taxAmount = round($lineSubtotal * ((float) $product->tax_percentage / 100), 2);
                $lineTotal = round($lineSubtotal + $taxAmount, 2);

                $subtotal += $lineSubtotal;
                $taxTotal += $taxAmount;

                $lines[] = [
                    'product' => $product,
                    'quantity' => $quantity,
                    'line_subtotal' => $lineSubtotal,
                    'tax_amount' => $taxAmount,
                    'line_total' => $lineTotal,
                ];
            }

            $subtotal = round($subtotal, 2);
            $taxTotal = round($taxTotal, 2);

            $order = Order::query()->create([
                'customer_id' => $customer->id,
                'subtotal' => $subtotal,
                'tax' => $taxTotal,
                'grand_total' => round($subtotal + $taxTotal, 2),
            ]);

            foreach ($lines as $line) {
                /** @var Product $product */
                $product = $line['product'];

                $order->items()->create([
                    'product_id' => $product->id,
                    'quantity' => $line['quantity'],
                    'unit_price' => $product->price,
                    'tax_percentage' => $product->tax_percentage,
                    'line_subtotal' => $line['line_subtotal'],
                    'tax_amount' => $line['tax_amount'],
                    'line_total' => $line['line_total'],
                ]);

                $product->decrement('stock_quantity', $line['quantity']);

                $product->stockMovements()->create([
                    'order_id' => $order->id,
                    'quantity' => -$line['quantity'],
                    'movement_type' => 'sale',
                ]);
            }

            return $order;
        }, attempts: 3);

        SendOrderConfirmationJob::dispatch($order->id)->afterCommit();

        return $order->load(['customer', 'items.product']);
    }
}
