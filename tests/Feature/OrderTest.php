<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrderTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_can_create_order_and_decrements_stock(): void
    {
        $product = Product::create([
            'name' => 'Keyboard',
            'sku' => 'K-1',
            'price' => 50.00,
            'stock' => 5,
        ]);

        $response = $this->postJson('/api/orders', [
            'items' => [
                ['product_id' => $product->id, 'quantity' => 2],
            ],
        ], [
            'Authorization' => 'Bearer client-token',
        ]);

        $response
            ->assertStatus(201)
            ->assertJsonFragment(['status' => 'pending'])
            ->assertJsonFragment(['total' => '100.00']);

        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'stock' => 3,
        ]);
    }

    public function test_client_cannot_view_other_orders(): void
    {
        $order = Order::create([
            'customer_id' => 999,
            'status' => 'pending',
            'total' => 10,
        ]);

        $response = $this->getJson("/api/orders/{$order->id}", [
            'Authorization' => 'Bearer client-token',
        ]);

        $response->assertStatus(403);
    }

    public function test_checkout_marks_order_as_paid(): void
    {
        $order = Order::create([
            'customer_id' => 2,
            'status' => 'pending',
            'total' => 10,
        ]);

        $response = $this->postJson("/api/orders/{$order->id}/checkout", [], [
            'Authorization' => 'Bearer client-token',
        ]);

        $response
            ->assertOk()
            ->assertJsonFragment(['status' => 'paid']);
    }

    public function test_order_rejects_insufficient_stock(): void
    {
        $product = Product::create([
            'name' => 'Mouse',
            'sku' => 'M-1',
            'price' => 25.00,
            'stock' => 1,
        ]);

        $response = $this->postJson('/api/orders', [
            'items' => [
                ['product_id' => $product->id, 'quantity' => 2],
            ],
        ], [
            'Authorization' => 'Bearer client-token',
        ]);

        $response->assertStatus(422);
    }

    public function test_admin_can_list_paid_orders(): void
    {
        Order::create([
            'customer_id' => 2,
            'status' => 'paid',
            'total' => 100,
        ]);

        Order::create([
            'customer_id' => 2,
            'status' => 'pending',
            'total' => 50,
        ]);

        $response = $this->getJson('/api/orders?status=paid', [
            'Authorization' => 'Bearer admin-token',
        ]);

        $response
            ->assertOk()
            ->assertJsonFragment(['status' => 'paid'])
            ->assertJsonMissing(['status' => 'pending']);
    }
}
