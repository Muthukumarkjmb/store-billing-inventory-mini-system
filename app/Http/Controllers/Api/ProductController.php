<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    public function index(Request $request)
    {
        return Product::query()
            ->orderBy('name')
            ->paginate(25);
    }

    public function lowStock(Request $request)
    {
        $threshold = $request->query->has('threshold')
            ? $request->query('threshold')
            : config('inventory.low_stock_threshold', 10);

        if (! is_numeric($threshold) || ! is_finite((float) $threshold) || (float) $threshold < 0) {
            return response()->json([
                'message' => 'The threshold query parameter must be a non-negative number.',
            ], 400);
        }

        $threshold = (float) $threshold;

        return response()->json([
            'threshold' => $threshold,
            'data' => Product::query()
                ->where('stock_quantity', '<', $threshold)
                ->orderBy('stock_quantity')
                ->get(['id', 'name', 'code', 'stock_quantity']),
        ]);
    }
}
