<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'customer' => [
                'id' => $this->customer->id,
                'name' => $this->customer->name,
                'email' => $this->customer->email,
            ],
            'subtotal' => $this->subtotal,
            'tax' => $this->tax,
            'grand_total' => $this->grand_total,
            'items' => $this->items->map(fn ($item) => [
                'product_id' => $item->product_id,
                'product_name' => $item->product->name,
                'quantity' => $item->quantity,
                'unit_price' => $item->unit_price,
                'tax_percentage' => $item->tax_percentage,
                'line_subtotal' => $item->line_subtotal,
                'tax_amount' => $item->tax_amount,
                'line_total' => $item->line_total,
            ]),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
