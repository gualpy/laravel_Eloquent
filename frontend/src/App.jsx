import { useEffect, useMemo, useState } from 'react';
import './App.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const initialLogin = {
  role: 'client',
  email: 'client@example.com',
  password: 'client123',
};

const initialProduct = {
  name: '',
  sku: '',
  price: '',
  stock: '',
};

const formatMoney = (value) =>
  new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'USD',
  }).format(Number(value || 0));

function App() {
  const [auth, setAuth] = useState(() => {
    const stored = localStorage.getItem('simAuth');
    return stored ? JSON.parse(stored) : null;
  });
  const [loginForm, setLoginForm] = useState(initialLogin);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('price_asc');
  const [cart, setCart] = useState({});
  const [order, setOrder] = useState(null);
  const [productForm, setProductForm] = useState(initialProduct);
  const [editingProductId, setEditingProductId] = useState(null);
  const [paidOrders, setPaidOrders] = useState([]);
  const [status, setStatus] = useState({ loading: false, error: '' });

  const role = auth?.user?.role;

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .map(([id, qty]) => {
        const product = products.find((item) => item.id === Number(id));
        if (!product) return null;
        return {
          ...product,
          quantity: qty,
          subtotal: Number(product.price) * qty,
        };
      })
      .filter(Boolean);
  }, [cart, products]);

  const cartTotal = cartItems.reduce((sum, item) => sum + item.subtotal, 0);

  const apiFetch = async (path, options = {}) => {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    };

    if (auth?.token) {
      headers.Authorization = `Bearer ${auth.token}`;
    }

    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      const message = payload?.message || 'Error en la solicitud';
      throw new Error(message);
    }

    return payload;
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setStatus({ loading: true, error: '' });

    try {
      const data = await apiFetch('/login', {
        method: 'POST',
        body: JSON.stringify(loginForm),
        headers: {},
      });

      setAuth(data);
      localStorage.setItem('simAuth', JSON.stringify(data));
      setStatus({ loading: false, error: '' });
    } catch (error) {
      setStatus({ loading: false, error: error.message });
    }
  };

  const handleLogout = () => {
    setAuth(null);
    localStorage.removeItem('simAuth');
    setCart({});
    setOrder(null);
  };

  const loadProducts = async () => {
    if (!auth?.token) return;
    setStatus((prev) => ({ ...prev, loading: true, error: '' }));

    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (sort) params.set('sort', sort);

    try {
      const data = await apiFetch(`/products?${params.toString()}`);
      setProducts(data.data || []);
      setStatus((prev) => ({ ...prev, loading: false }));
    } catch (error) {
      setStatus({ loading: false, error: error.message });
    }
  };

  const loadPaidOrders = async () => {
    if (!auth?.token || role !== 'admin') return;
    setStatus((prev) => ({ ...prev, loading: true, error: '' }));

    try {
      const data = await apiFetch('/orders?status=paid');
      setPaidOrders(data.data || []);
      setStatus((prev) => ({ ...prev, loading: false }));
    } catch (error) {
      setStatus({ loading: false, error: error.message });
    }
  };

  const handleAddToCart = (productId) => {
    setCart((prev) => ({
      ...prev,
      [productId]: (prev[productId] || 0) + 1,
    }));
  };

  const handleCartQuantity = (productId, value) => {
    const quantity = Math.max(0, Number(value));
    setCart((prev) => {
      const next = { ...prev };
      if (quantity === 0) {
        delete next[productId];
      } else {
        next[productId] = quantity;
      }
      return next;
    });
  };

  const handleCreateOrder = async () => {
    if (!cartItems.length) return;

    setStatus((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const payload = {
        items: cartItems.map((item) => ({
          product_id: item.id,
          quantity: item.quantity,
        })),
      };

      const data = await apiFetch('/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setOrder(data);
      setCart({});
      setStatus((prev) => ({ ...prev, loading: false }));
    } catch (error) {
      setStatus({ loading: false, error: error.message });
    }
  };

  const handleCheckout = async () => {
    if (!order) return;

    setStatus((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const data = await apiFetch(`/orders/${order.id}/checkout`, {
        method: 'POST',
      });
      setOrder(data);
      setStatus((prev) => ({ ...prev, loading: false }));
    } catch (error) {
      setStatus({ loading: false, error: error.message });
    }
  };

  const handleCreateProduct = async (event) => {
    event.preventDefault();
    setStatus((prev) => ({ ...prev, loading: true, error: '' }));

    try {
      const payload = {
        ...productForm,
        price: Number(productForm.price),
        stock: Number(productForm.stock),
      };

      if (editingProductId) {
        await apiFetch(`/products/${editingProductId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      setProductForm(initialProduct);
      setEditingProductId(null);
      await loadProducts();
      setStatus((prev) => ({ ...prev, loading: false }));
    } catch (error) {
      setStatus({ loading: false, error: error.message });
    }
  };

  const handleEditProduct = (product) => {
    setEditingProductId(product.id);
    setProductForm({
      name: product.name,
      sku: product.sku,
      price: product.price,
      stock: product.stock,
    });
  };

  const handleCancelEdit = () => {
    setEditingProductId(null);
    setProductForm(initialProduct);
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('¿Eliminar este producto?')) return;

    setStatus((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      await apiFetch(`/products/${productId}`, { method: 'DELETE' });
      await loadProducts();
      setStatus((prev) => ({ ...prev, loading: false }));
    } catch (error) {
      setStatus({ loading: false, error: error.message });
    }
  };

  useEffect(() => {
    if (auth?.token) {
      loadProducts();
      if (role === 'admin') {
        loadPaidOrders();
      }
    }
  }, [auth?.token, role, search, sort]);

  if (!auth) {
    return (
      <div className="app">
        <div className="login-shell">
          <div className="brand">
            <span className="brand-dot" />
            <div>
              <p className="brand-title">PedidoFlow</p>
              <p className="brand-sub">MVP: pedidos + pagos simulados</p>
            </div>
          </div>

          <form className="card" onSubmit={handleLogin}>
            <h1>Login simulado</h1>
            <p className="muted">Usa las credenciales sugeridas para entrar.</p>

            <label>
              Rol
              <select
                value={loginForm.role}
                onChange={(event) =>
                  setLoginForm((prev) => ({
                    ...prev,
                    role: event.target.value,
                    email:
                      event.target.value === 'admin'
                        ? 'admin@example.com'
                        : 'client@example.com',
                    password:
                      event.target.value === 'admin'
                        ? 'admin123'
                        : 'client123',
                  }))
                }
              >
                <option value="client">Cliente</option>
                <option value="admin">Admin</option>
              </select>
            </label>

            <label>
              Email
              <input
                type="email"
                value={loginForm.email}
                onChange={(event) =>
                  setLoginForm((prev) => ({
                    ...prev,
                    email: event.target.value,
                  }))
                }
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={loginForm.password}
                onChange={(event) =>
                  setLoginForm((prev) => ({
                    ...prev,
                    password: event.target.value,
                  }))
                }
              />
            </label>

            {status.error && <p className="error">{status.error}</p>}

            <button type="submit" disabled={status.loading}>
              {status.loading ? 'Ingresando...' : 'Entrar'}
            </button>
          </form>

          <div className="hint">
            <p>Admin: admin@example.com / admin123</p>
            <p>Cliente: client@example.com / client123</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-dot" />
          <div>
            <p className="brand-title">PedidoFlow</p>
            <p className="brand-sub">Dashboard {role === 'admin' ? 'Admin' : 'Cliente'}</p>
          </div>
        </div>
        <div className="user-panel">
          <span className="pill">{auth.user.email}</span>
          <button className="ghost" onClick={handleLogout}>
            Cerrar sesión
          </button>
        </div>
      </header>

      <main className="grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Catálogo</h2>
              <p className="muted">Explora productos y stock en tiempo real.</p>
            </div>
            <div className="filters">
              <input
                type="search"
                placeholder="Buscar por nombre o SKU"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="price_asc">Precio ascendente</option>
                <option value="price_desc">Precio descendente</option>
                <option value="name_asc">Nombre A-Z</option>
                <option value="name_desc">Nombre Z-A</option>
              </select>
            </div>
          </div>

          {status.error && <p className="error">{status.error}</p>}

          <div className="catalog">
            {products.map((product) => (
              <article className="catalog-card" key={product.id}>
                <div>
                  <h3>{product.name}</h3>
                  <p className="muted">SKU: {product.sku}</p>
                </div>
                <div className="catalog-meta">
                  <span>{formatMoney(product.price)}</span>
                  <span className={product.stock > 0 ? 'stock' : 'stock danger'}>
                    {product.stock > 0 ? `${product.stock} en stock` : 'Sin stock'}
                  </span>
                </div>
                {role === 'admin' && (
                  <p className="muted">Stock actual: {product.stock}</p>
                )}
                {role === 'client' && (
                  <button
                    className="ghost"
                    onClick={() => handleAddToCart(product.id)}
                    disabled={product.stock === 0}
                  >
                    Agregar al carrito
                  </button>
                )}
                {role === 'admin' && (
                  <div className="actions">
                    <button className="ghost" onClick={() => handleEditProduct(product)}>
                      Editar
                    </button>
                    <button className="danger" onClick={() => handleDeleteProduct(product.id)}>
                      Eliminar
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        <aside className="panel side">
          {role === 'admin' ? (
            <div>
              <div className="panel-header">
                <div>
                  <h2>{editingProductId ? 'Editar producto' : 'Crear producto'}</h2>
                  <p className="muted">Solo admins simulados.</p>
                </div>
              </div>

              <form className="stack" onSubmit={handleCreateProduct}>
                <label>
                  Nombre
                  <input
                    value={productForm.name}
                    onChange={(event) =>
                      setProductForm((prev) => ({ ...prev, name: event.target.value }))
                    }
                    required
                  />
                </label>
                <label>
                  SKU
                  <input
                    value={productForm.sku}
                    onChange={(event) =>
                      setProductForm((prev) => ({ ...prev, sku: event.target.value }))
                    }
                    required
                  />
                </label>
                <label>
                  Precio
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={productForm.price}
                    onChange={(event) =>
                      setProductForm((prev) => ({ ...prev, price: event.target.value }))
                    }
                    required
                  />
                </label>
                <label>
                  Stock
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={productForm.stock}
                    onChange={(event) =>
                      setProductForm((prev) => ({ ...prev, stock: event.target.value }))
                    }
                    required
                  />
                </label>

                <div className="actions">
                  <button type="submit" disabled={status.loading}>
                    {status.loading
                      ? 'Guardando...'
                      : editingProductId
                        ? 'Actualizar producto'
                        : 'Crear producto'}
                  </button>
                  {editingProductId && (
                    <button className="ghost" type="button" onClick={handleCancelEdit}>
                      Cancelar
                    </button>
                  )}
                </div>
              </form>

              <div className="order-detail">
                <div className="panel-header compact">
                  <div>
                    <h2>Órdenes pagadas</h2>
                    <p className="muted">Listado de pedidos confirmados.</p>
                  </div>
                </div>
                <div className="order-list">
                  {paidOrders.length === 0 ? (
                    <p className="muted">No hay órdenes pagadas todavía.</p>
                  ) : (
                    paidOrders.map((paidOrder) => (
                      <div className="order-card" key={paidOrder.id}>
                        <div>
                          <strong>Pedido #{paidOrder.id}</strong>
                          <p className="muted">Cliente #{paidOrder.customer_id}</p>
                        </div>
                        <div className="order-meta">
                          <span className="pill paid">paid</span>
                          <span>{formatMoney(paidOrder.total)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div>
              <div className="panel-header">
                <div>
                  <h2>Carrito</h2>
                  <p className="muted">Revisa totales y confirma pedido.</p>
                </div>
              </div>

              <div className="cart">
                {cartItems.length === 0 ? (
                  <p className="muted">No hay productos en el carrito.</p>
                ) : (
                  cartItems.map((item) => (
                    <div className="cart-row" key={item.id}>
                      <div>
                        <strong>{item.name}</strong>
                        <p className="muted">{formatMoney(item.price)}</p>
                      </div>
                      <input
                        type="number"
                        min="0"
                        value={item.quantity}
                        onChange={(event) => handleCartQuantity(item.id, event.target.value)}
                      />
                      <span>{formatMoney(item.subtotal)}</span>
                    </div>
                  ))
                )}
              </div>

              <div className="cart-summary">
                <div>
                  <p>Total</p>
                  <h3>{formatMoney(cartTotal)}</h3>
                </div>
                <button
                  onClick={handleCreateOrder}
                  disabled={!cartItems.length || status.loading}
                >
                  Crear pedido
                </button>
              </div>

              {order && (
                <div className="order-detail">
                  <div className="panel-header compact">
                    <div>
                      <h2>Pedido #{order.id}</h2>
                      <p className="muted">Estado: {order.status}</p>
                    </div>
                    <span className={`pill ${order.status}`}>{order.status}</span>
                  </div>
                  <div className="stack">
                    {order.items?.map((item) => (
                      <div className="cart-row" key={item.id}>
                        <div>
                          <strong>{item.product?.name}</strong>
                          <p className="muted">Qty: {item.quantity}</p>
                        </div>
                        <span>{formatMoney(item.subtotal)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="cart-summary">
                    <div>
                      <p>Total</p>
                      <h3>{formatMoney(order.total)}</h3>
                    </div>
                    <button
                      onClick={handleCheckout}
                      disabled={order.status !== 'pending' || status.loading}
                    >
                      {order.status === 'paid' ? 'Pagado' : 'Checkout'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}

export default App;
