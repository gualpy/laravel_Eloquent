<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    public function index(Request $request)
    {
        $status = $request->query('status', 'paid');
        $perPage = (int) $request->query('per_page', 10);
        $perPage = max(1, min($perPage, 50));

        $query = Order::query()->with('items.product')->orderByDesc('id');

        if ($status !== 'all') {
            if (!in_array($status, ['pending', 'paid'], true)) {
                return response()->json(['message' => 'Invalid status filter.'], 422);
            }

            $query->where('status', $status);
        }

        return $query->paginate($perPage)->appends($request->query());
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id', 'distinct'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
        ]);

        $user = $request->attributes->get('simulated_user');
        $customerId = $user['id'] ?? null;

        $order = DB::transaction(function () use ($data, $customerId) {
            $productIds = collect($data['items'])->pluck('product_id')->unique()->values();
            $products = Product::query()
                ->whereIn('id', $productIds)
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $itemsPayload = [];
            $total = 0;

            foreach ($data['items'] as $item) {
                $product = $products->get($item['product_id']);

                if ($product === null) {
                    throw ValidationException::withMessages([
                        'items' => ['One or more products are invalid.'],
                    ]);
                }

                if ($product->stock < $item['quantity']) {
                    throw ValidationException::withMessages([
                        'items' => ["Insufficient stock for product {$product->id}."],
                    ]);
                }

                $unitPrice = (float) $product->price;
                $subtotal = $unitPrice * $item['quantity'];
                $total += $subtotal;

                $itemsPayload[] = [
                    'product_id' => $product->id,
                    'quantity' => $item['quantity'],
                    'unit_price' => $unitPrice,
                    'subtotal' => $subtotal,
                ];

                $product->decrement('stock', $item['quantity']);
            }

            $order = Order::create([
                'customer_id' => $customerId,
                'status' => 'pending',
                'total' => $total,
            ]);

            $order->items()->createMany($itemsPayload);

            return $order->load('items.product');
        });

        return response()->json($order, 201);
    }

    public function show(Request $request, Order $order)
    {
        $user = $request->attributes->get('simulated_user');
        $customerId = $user['id'] ?? null;

        if ($order->customer_id !== $customerId) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        return $order->load('items.product');
    }

    public function checkout(Request $request, Order $order)
    {
        $user = $request->attributes->get('simulated_user');
        $customerId = $user['id'] ?? null;

        if ($order->customer_id !== $customerId) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        if ($order->status !== 'pending') {
            return response()->json(['message' => 'Order is not pending'], 409);
        }

        $order->update([
            'status' => 'paid',
        ]);

        return $order->fresh()->load('items.product');
    }
}
