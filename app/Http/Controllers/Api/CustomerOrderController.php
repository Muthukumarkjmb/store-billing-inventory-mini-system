<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Customer;
use App\Models\Order;
use Illuminate\Http\Request;

class CustomerOrderController extends Controller
{
    public function index(Request $request)
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
        ]);

        $customer = Customer::query()
            ->where('email', mb_strtolower($validated['email']))
            ->first();

        $orders = ($customer?->orders() ?? Order::query()->whereRaw('1 = 0'))
            ->with(['customer', 'items.product'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(10);

        return OrderResource::collection($orders);
    }
}
