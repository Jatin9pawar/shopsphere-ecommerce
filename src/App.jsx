import React, { useState, useEffect, useMemo } from 'react';

export default function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortOrder, setSortOrder] = useState('default');
  const [cartOpen, setCartOpen] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('shopsphere_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('shopsphere_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    async function fetchCatalog() {
      try {
        setLoading(true);
        const res = await fetch('https://fakestoreapi.com/products');
        if (!res.ok) throw new Error('Failed to load catalog');
        const data = await res.json();
        setProducts(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchCatalog();
  }, []);

  const categories = useMemo(() => {
    const unique = new Set(products.map((item) => item.category));
    return ['all', ...Array.from(unique)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products
      .filter((item) => {
        const matchesCategory =
          selectedCategory === 'all' || item.category === selectedCategory;
        const matchesSearch = item.title
          .toLowerCase()
          .includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
      })
      .sort((a, b) => {
        if (sortOrder === 'price_asc') return a.price - b.price;
        if (sortOrder === 'price_desc') return b.price - a.price;
        return 0;
      });
  }, [products, selectedCategory, searchQuery, sortOrder]);

  const addToCart = (product) => {
    setOrderSuccess(false);
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, qty: item.qty + delta } : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  const handleCheckout = () => {
    setCart([]);
    setOrderSuccess(true);
  };

  return (
    <div>
      <header className="navbar_wrapper">
        <div className="brand_logo">ShopSphere</div>
        <div className="nav_actions">
          <button
            className="cart_toggle_btn"
            onClick={() => setCartOpen(true)}
          >
            Cart ({totalItems})
          </button>
        </div>
      </header>

      <main className="main_container">
        <section className="filter_toolbar">
          <input
            type="text"
            className="search_input"
            placeholder="Search products by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <select
            className="filter_select"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'all' ? 'All Categories' : cat.toUpperCase()}
              </option>
            ))}
          </select>

          <select
            className="filter_select"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          >
            <option value="default">Sort By: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </section>

        {loading && <div className="status_banner">Loading catalog...</div>}
        {error && <div className="status_banner">Error: {error}</div>}

        {!loading && !error && (
          <section className="products_grid">
            {filteredProducts.map((product) => (
              <article key={product.id} className="product_card">
                <div>
                  <div className="product_image_box">
                    <img src={product.image} alt={product.title} />
                  </div>
                  <div className="product_category">{product.category}</div>
                  <h2 className="product_title">{product.title}</h2>
                </div>
                <div className="product_footer">
                  <span className="product_price">
                    ${product.price.toFixed(2)}
                  </span>
                  <button
                    className="add_cart_btn"
                    onClick={() => addToCart(product)}
                  >
                    + Add to Cart
                  </button>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>

      {cartOpen && (
        <div
          className="cart_drawer_overlay"
          onClick={() => setCartOpen(false)}
        >
          <aside
            className="cart_drawer_panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="cart_header">
                <h3>Your Shopping Cart</h3>
                <button
                  className="close_btn"
                  onClick={() => setCartOpen(false)}
                >
                  &times;
                </button>
              </div>

              <div className="cart_items_list">
                {orderSuccess && (
                  <div style={{ color: '#059669', fontWeight: 600 }}>
                    Order placed successfully!
                  </div>
                )}
                {cart.length === 0 && !orderSuccess && (
                  <p style={{ color: '#6b7280' }}>Your cart is empty.</p>
                )}
                {cart.map((item) => (
                  <div key={item.id} className="cart_item_row">
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '13px', fontWeight: 600 }}>
                        {item.title.slice(0, 34)}...
                      </div>
                      <div style={{ fontSize: '13px', color: '#059669' }}>
                        ${(item.price * item.qty).toFixed(2)}
                      </div>
                    </div>
                    <div className="qty_controls">
                      <button
                        className="qty_btn"
                        onClick={() => updateQty(item.id, -1)}
                      >
                        -
                      </button>
                      <span>{item.qty}</span>
                      <button
                        className="qty_btn"
                        onClick={() => updateQty(item.id, 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {cart.length > 0 && (
              <div className="checkout_box">
                <div className="total_row">
                  <span>Total:</span>
                  <span>${totalPrice.toFixed(2)}</span>
                </div>
                <button
                  className="checkout_submit_btn"
                  onClick={handleCheckout}
                >
                  Proceed to Checkout
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
