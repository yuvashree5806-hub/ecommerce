const API_BASE = '/api';

// Utility: Read CSRF cookie if needed
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

// Global Headers Helper
function getRequestHeaders() {
    const headers = {
        'Content-Type': 'application/json'
    };
    const csrfToken = getCookie('csrftoken');
    if (csrfToken) {
        headers['X-CSRFToken'] = csrfToken;
    }
    return headers;
}

// Format Currency to Indian Rupees format
function formatPrice(amount) {
    return parseFloat(amount).toLocaleString('en-IN', {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2
    });
}

// API: Fetch products list
async function fetchProducts(query = '') {
    try {
        const response = await fetch(`${API_BASE}/products/?q=${encodeURIComponent(query)}`);
        if (!response.ok) throw new Error('Network response was not ok');
        const data = await response.json();
        return data.products || [];
    } catch (error) {
        console.error('Failed to load products:', error);
        return [];
    }
}

// API: Fetch single product details
async function fetchProductDetail(productId) {
    try {
        const response = await fetch(`${API_BASE}/products/${productId}/`);
        if (!response.ok) throw new Error('Product not found');
        return await response.json();
    } catch (error) {
        console.error('Failed to load product details:', error);
        return null;
    }
}

// API: Fetch cart details
async function fetchCart() {
    try {
        const response = await fetch(`${API_BASE}/cart/`);
        if (!response.ok) throw new Error('Failed to load cart');
        return await response.json();
    } catch (error) {
        console.error('Cart fetch failed:', error);
        return { items: [], total: '0.00' };
    }
}

// API: Add/Update cart quantity
async function updateCartQuantity(productId, qtyChange = 1) {
    try {
        const response = await fetch(`${API_BASE}/cart/add/`, {
            method: 'POST',
            headers: getRequestHeaders(),
            body: JSON.stringify({ product_id: productId, quantity: qtyChange }),
        });
        if (!response.ok) throw new Error('Quantity update failed');
        const data = await response.json();
        await updateCartBadge();
        return data;
    } catch (error) {
        console.error(error);
        alert('Could not update cart quantity.');
        return null;
    }
}

// API: Remove cart item completely
async function removeCartItem(itemId) {
    try {
        const response = await fetch(`${API_BASE}/cart/remove/`, {
            method: 'POST',
            headers: getRequestHeaders(),
            body: JSON.stringify({ item_id: itemId }),
        });
        if (!response.ok) throw new Error('Removal failed');
        await updateCartBadge();
        return await response.json();
    } catch (error) {
        console.error(error);
        alert('Could not remove item from cart.');
        return null;
    }
}

// API: Checkout cart
async function checkoutCart() {
    try {
        const response = await fetch(`${API_BASE}/checkout/`, {
            method: 'POST',
            headers: getRequestHeaders()
        });
        if (!response.ok) throw new Error('Checkout API failed');
        const result = await response.json();
        return result;
    } catch (error) {
        console.error(error);
        alert('Checkout process failed.');
        return { success: false };
    }
}

// API: Get user orders
async function fetchOrders() {
    try {
        const response = await fetch(`${API_BASE}/orders/list/`);
        if (!response.ok) throw new Error('Failed to fetch orders');
        const data = await response.json();
        return data.orders || [];
    } catch (error) {
        console.error(error);
        return [];
    }
}

// Global: Update Navbar Cart Badge
async function updateCartBadge() {
    const badge = document.querySelector('.cart-badge');
    if (!badge) return;
    const data = await fetchCart();
    const count = data.items.reduce((total, item) => total + item.quantity, 0);
    badge.textContent = count;
}

// Helper: Create product card element
function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'card';
    
    const isOutOfStock = product.stock <= 0;
    const stockClass = isOutOfStock ? 'outofstock' : 'instock';
    const stockText = isOutOfStock ? 'Out of Stock' : 'In Stock';
    const categoryName = product.category || 'Product';
    const brandTag = product.brand_tag || 'YuvaShop';
    
    card.innerHTML = `
        <div class="card-image-wrapper">
            <span class="card-category-badge">${categoryName}</span>
            <span class="card-stock-badge ${stockClass}">${stockText}</span>
            <img src="${product.image}" alt="${product.name}" onerror="this.src='/static/images/laptop.jpg'">
        </div>
        <div class="card-body">
            <span class="card-brand">Brand: ${brandTag}</span>
            <h3>${product.name}</h3>
            <p class="price">₹${formatPrice(product.price)}</p>
            <p class="desc">${product.description}</p>
            <div class="card-actions">
                <button class="btn-card-add" data-product-id="${product.id}" ${isOutOfStock ? 'disabled style="opacity: 0.6; cursor: not-allowed;"' : ''}>
                    <i class="fa-solid fa-cart-plus"></i> Add to Cart
                </button>
                <button class="btn-card-view" data-product-id="${product.id}">
                    <i class="fa-solid fa-eye"></i>
                </button>
            </div>
        </div>
    `;
    return card;
}

// Page: Initialize Home Page (Index)
async function initIndexPage() {
    const grid = document.getElementById('featured-grid');
    if (!grid) return;
    
    // Fetch products
    const products = await fetchProducts();
    grid.innerHTML = '';
    
    if (!products.length) {
        grid.innerHTML = '<p class="loading">No products found in the database.</p>';
        return;
    }
    
    // Display first 8 products
    const featuredList = products.slice(0, 8);
    featuredList.forEach(product => {
        grid.appendChild(createProductCard(product));
    });
}

// Page: Initialize Catalog (Products Page)
let allLoadedProducts = [];
async function initProductsPage() {
    const grid = document.getElementById('catalog-grid');
    if (!grid) return;
    
    const searchBox = document.querySelector('.search-box');
    const pills = document.querySelectorAll('.category-pill');
    
    // Fetch and store products locally for quick filtering
    allLoadedProducts = await fetchProducts();
    
    // Filter helper
    function applyFilters() {
        const query = searchBox ? searchBox.value.trim().toLowerCase() : '';
        const activePill = document.querySelector('.category-pill.active');
        const categoryFilter = activePill ? activePill.dataset.category.toLowerCase() : 'all';
        
        let filtered = allLoadedProducts;
        
        // Apply search query
        if (query) {
            filtered = filtered.filter(p => 
                p.name.toLowerCase().includes(query) || 
                p.description.toLowerCase().includes(query) || 
                (p.category && p.category.toLowerCase().includes(query))
            );
        }
        
        // Apply category pill filter
        if (categoryFilter !== 'all') {
            filtered = filtered.filter(p => p.category && p.category.toLowerCase() === categoryFilter);
        }
        
        renderCatalog(filtered);
    }
    
    function renderCatalog(productsList) {
        grid.innerHTML = '';
        if (!productsList.length) {
            grid.innerHTML = '<p class="loading">No items match your filter criteria.</p>';
            return;
        }
        productsList.forEach(product => {
            grid.appendChild(createProductCard(product));
        });
    }
    
    // Listeners
    if (searchBox) {
        searchBox.addEventListener('input', applyFilters);
    }
    
    pills.forEach(pill => {
        pill.addEventListener('click', () => {
            pills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            applyFilters();
        });
    });
    
    // Initial load
    renderCatalog(allLoadedProducts);
}

// Page: Initialize Product Details
async function initProductDetailsPage() {
    const detailsRoot = document.getElementById('details-root');
    if (!detailsRoot) return;
    
    // Get product ID from URL query param (?id=X)
    const params = new URLSearchParams(window.location.search);
    const productId = params.get('id');
    
    if (!productId) {
        detailsRoot.innerHTML = '<p class="loading">Product ID missing. Please return to catalog.</p>';
        return;
    }
    
    const product = await fetchProductDetail(productId);
    if (!product) {
        detailsRoot.innerHTML = '<p class="loading">Unable to load product information.</p>';
        return;
    }
    
    // Set dynamic page title
    document.title = `${product.name} - YuvaShop`;
    
    const isOutOfStock = product.stock <= 0;
    const stockClass = isOutOfStock ? 'outofstock' : 'instock';
    const stockText = isOutOfStock ? 'Out of Stock' : `In Stock (${product.stock} left)`;
    const categoryName = product.category || 'Product';
    
    detailsRoot.innerHTML = `
        <div class="details-grid">
            <div class="details-image-wrapper">
                <img src="${product.image}" alt="${product.name}" onerror="this.src='/static/images/laptop.jpg'">
            </div>
            
            <div class="details-info">
                <span class="details-category">${categoryName}</span>
                <span class="details-brand-tag" style="font-size: 13px; font-weight: 600; color: var(--text-muted); margin-bottom: 8px; display: block; text-transform: uppercase; letter-spacing: 0.5px;">Brand: <span style="color: var(--primary);">${product.brand_tag || 'YuvaShop'}</span></span>
                <h1>${product.name}</h1>
                
                <div class="details-status-row">
                    <span class="card-stock-badge ${stockClass}">${stockText}</span>
                </div>
                
                <span class="details-price">₹${formatPrice(product.price)}</span>
                
                <p class="details-desc">${product.description}</p>
                
                <div class="details-actions">
                    <span class="quantity-control-label">Select Quantity:</span>
                    <div class="quantity-selector-wrapper">
                        <button class="qty-btn qty-minus" ${isOutOfStock ? 'disabled' : ''}>-</button>
                        <input type="number" class="qty-input" value="1" min="1" max="${product.stock}" ${isOutOfStock ? 'disabled' : ''} readonly>
                        <button class="qty-btn qty-plus" ${isOutOfStock ? 'disabled' : ''}>+</button>
                    </div>
                    
                    <div class="details-buttons">
                        <button class="btn btn-primary btn-add-details" data-product-id="${product.id}" ${isOutOfStock ? 'disabled' : ''}>
                            <i class="fa-solid fa-cart-plus"></i> Add To Cart
                        </button>
                        <button class="btn btn-buy-now btn-buy-details" data-product-id="${product.id}" ${isOutOfStock ? 'disabled' : ''}>
                            <i class="fa-solid fa-bolt"></i> Buy Now
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Quantities increase / decrease event logic
    const qtyInput = detailsRoot.querySelector('.qty-input');
    const btnPlus = detailsRoot.querySelector('.qty-plus');
    const btnMinus = detailsRoot.querySelector('.qty-minus');
    
    if (btnPlus && btnMinus && qtyInput) {
        btnPlus.addEventListener('click', () => {
            let val = parseInt(qtyInput.value);
            if (val < product.stock) {
                qtyInput.value = val + 1;
            }
        });
        
        btnMinus.addEventListener('click', () => {
            let val = parseInt(qtyInput.value);
            if (val > 1) {
                qtyInput.value = val - 1;
            }
        });
    }
    
    // Add to cart detail page binding
    const btnAdd = detailsRoot.querySelector('.btn-add-details');
    if (btnAdd) {
        btnAdd.addEventListener('click', async () => {
            const qty = parseInt(qtyInput.value) || 1;
            const res = await updateCartQuantity(product.id, qty);
            if (res && res.success) {
                alert(`Added ${qty} unit(s) of ${product.name} to your cart.`);
            }
        });
    }
    
    // Buy details page binding
    const btnBuy = detailsRoot.querySelector('.btn-buy-details');
    if (btnBuy) {
        btnBuy.addEventListener('click', async () => {
            const qty = parseInt(qtyInput.value) || 1;
            const res = await updateCartQuantity(product.id, qty);
            if (res && res.success) {
                window.location.href = '/checkout/';
            }
        });
    }
}

// Page: Initialize Cart Page
async function initCartPage() {
    const itemsList = document.getElementById('cart-items-list');
    if (!itemsList) return;
    
    const subtotalEl = document.getElementById('invoice-subtotal');
    const shippingEl = document.getElementById('invoice-shipping');
    const taxEl = document.getElementById('invoice-tax');
    const totalEl = document.getElementById('invoice-total');
    
    async function loadCartData() {
        itemsList.innerHTML = '<p class="loading">Fetching your cart items...</p>';
        const data = await fetchCart();
        itemsList.innerHTML = '';
        
        if (!data.items.length) {
            itemsList.innerHTML = `
                <div class="empty-cart-state">
                    <i class="fa-solid fa-cart-flatbed"></i>
                    <p>Your shopping cart is empty.</p>
                    <a href="/products/" class="btn btn-primary" style="margin-top: 20px;">Shop Catalog Now</a>
                </div>
            `;
            subtotalEl.textContent = '0.00';
            shippingEl.textContent = '₹0.00';
            taxEl.textContent = '0.00';
            totalEl.textContent = '0.00';
            
            const checkoutBtn = document.querySelector('.btn-checkout');
            if (checkoutBtn) {
                checkoutBtn.style.opacity = '0.5';
                checkoutBtn.style.pointerEvents = 'none';
            }
            return;
        }
        
        const checkoutBtn = document.querySelector('.btn-checkout');
        if (checkoutBtn) {
            checkoutBtn.style.opacity = '1';
            checkoutBtn.style.pointerEvents = 'auto';
        }
        
        // Calculate items subtotal
        let itemsSubtotal = 0;
        
        data.items.forEach(item => {
            itemsSubtotal += parseFloat(item.line_total);
            
            const row = document.createElement('div');
            row.className = 'cart-item';
            row.innerHTML = `
                <img src="${item.image}" alt="${item.name}" onerror="this.src='/static/images/laptop.jpg'">
                <div class="cart-details">
                    <h3>${item.name}</h3>
                    <p class="price">₹${formatPrice(item.price)}</p>
                    <div class="cart-item-qty">
                        <button class="qty-btn cart-qty-minus" data-prod-id="${item.product_id}">-</button>
                        <input type="number" class="qty-input" value="${item.quantity}" readonly style="width: 44px; height: 30px;">
                        <button class="qty-btn cart-qty-plus" data-prod-id="${item.product_id}">+</button>
                    </div>
                </div>
                <div class="cart-item-line-total">
                    ₹${formatPrice(item.line_total)}
                </div>
                <button class="remove-btn cart-remove-item" data-item-id="${item.id}" title="Remove Item">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            `;
            itemsList.appendChild(row);
        });
        
        // Invoice breakdowns
        // Free shipping on order total > ₹1,000, else ₹99.00
        const shippingFee = itemsSubtotal > 1000 ? 0 : 99.00;
        const gstTax = itemsSubtotal * 0.18;
        const grandTotal = itemsSubtotal + shippingFee + gstTax;
        
        subtotalEl.textContent = formatPrice(itemsSubtotal);
        shippingEl.textContent = shippingFee === 0 ? 'Free' : `₹${formatPrice(shippingFee)}`;
        taxEl.textContent = formatPrice(gstTax);
        totalEl.textContent = formatPrice(grandTotal);
    }
    
    // Quantity click listeners inside cart list
    itemsList.addEventListener('click', async (e) => {
        const plusBtn = e.target.closest('.cart-qty-plus');
        const minusBtn = e.target.closest('.cart-qty-minus');
        const removeBtn = e.target.closest('.cart-remove-item');
        
        if (plusBtn) {
            const prodId = plusBtn.dataset.prodId;
            await updateCartQuantity(prodId, 1);
            await loadCartData();
        }
        
        if (minusBtn) {
            const prodId = minusBtn.dataset.prodId;
            await updateCartQuantity(prodId, -1);
            await loadCartData();
        }
        
        if (removeBtn) {
            const itemId = removeBtn.dataset.itemId;
            if (confirm('Are you sure you want to remove this item?')) {
                await removeCartItem(itemId);
                await loadCartData();
            }
        }
    });
    
    await loadCartData();
}

// Page: Initialize Checkout Page
async function initCheckoutPage() {
    const itemsList = document.getElementById('checkout-items-list');
    if (!itemsList) return;
    
    const subtotalEl = document.getElementById('checkout-subtotal');
    const shippingEl = document.getElementById('checkout-shipping');
    const taxEl = document.getElementById('checkout-tax');
    const totalEl = document.getElementById('checkout-total');
    
    const checkoutBtn = document.getElementById('btn-submit-order');
    const shippingForm = document.getElementById('shipping-form');
    
    itemsList.innerHTML = '<p class="loading">Loading order details...</p>';
    const cartData = await fetchCart();
    itemsList.innerHTML = '';
    
    if (!cartData.items.length) {
        itemsList.innerHTML = '<p class="loading">Your cart is empty. Redirecting to cart...</p>';
        setTimeout(() => {
            window.location.href = '/cart/';
        }, 1500);
        return;
    }
    
    let subtotalSum = 0;
    cartData.items.forEach(item => {
        subtotalSum += parseFloat(item.line_total);
        
        const row = document.createElement('div');
        row.className = 'checkout-summary-item';
        row.innerHTML = `
            <span class="item-title">${item.name}</span>
            <span class="item-qty">x${item.quantity}</span>
            <span class="item-price">₹${formatPrice(item.line_total)}</span>
        `;
        itemsList.appendChild(row);
    });
    
    const shippingFee = subtotalSum > 1000 ? 0 : 99.00;
    const gstTax = subtotalSum * 0.18;
    const grandTotal = subtotalSum + shippingFee + gstTax;
    
    subtotalEl.textContent = formatPrice(subtotalSum);
    shippingEl.textContent = shippingFee === 0 ? 'Free' : `₹${formatPrice(shippingFee)}`;
    taxEl.textContent = formatPrice(gstTax);
    totalEl.textContent = formatPrice(grandTotal);
    
    // Handle Place Order Submit Button Click
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', async () => {
            // Check form inputs validation
            const name = document.getElementById('checkout-fullname').value.trim();
            const phone = document.getElementById('checkout-phone').value.trim();
            const address = document.getElementById('checkout-address').value.trim();
            const city = document.getElementById('checkout-city').value.trim();
            const state = document.getElementById('checkout-state').value.trim();
            const pincode = document.getElementById('checkout-pincode').value.trim();
            
            if (!name || !phone || !address || !city || !state || !pincode) {
                alert('Please fill out all the shipping details before placing the order.');
                return;
            }
            
            checkoutBtn.disabled = true;
            checkoutBtn.innerHTML = 'Processing Order <i class="fa-solid fa-spinner fa-spin"></i>';
            
            const res = await checkoutCart();
            if (res && res.success) {
                window.location.href = '/order-success/';
            } else {
                checkoutBtn.disabled = false;
                checkoutBtn.innerHTML = 'Place Order <i class="fa-solid fa-lock"></i>';
                alert(res.message || 'Payment processing failed. Please try again.');
            }
        });
    }
}

// Page: Initialize Order History Listing
async function initOrdersPage() {
    const listRoot = document.getElementById('orders-list-root');
    if (!listRoot) return;
    
    listRoot.innerHTML = '<p class="loading">Retrieving your order history...</p>';
    const orders = await fetchOrders();
    listRoot.innerHTML = '';
    
    if (!orders.length) {
        listRoot.innerHTML = `
            <div class="empty-cart-state">
                <i class="fa-solid fa-clipboard-list" style="font-size: 50px; color: #cbd5e1; margin-bottom: 16px;"></i>
                <p>You have not placed any orders yet.</p>
                <a href="/products/" class="btn btn-primary" style="margin-top: 20px;">Browse Catalog</a>
            </div>
        `;
        return;
    }
    
    orders.forEach(order => {
        const card = document.createElement('div');
        card.className = 'order-group-card';
        
        let statusClass = 'pending';
        if (order.status.toLowerCase() === 'shipped') statusClass = 'shipped';
        if (order.status.toLowerCase() === 'delivered') statusClass = 'delivered';
        if (order.status.toLowerCase() === 'cancelled') statusClass = 'cancelled';
        
        let itemsHtml = '';
        order.items.forEach(item => {
            itemsHtml += `
                <div class="order-item-row">
                    <img src="${item.image}" alt="${item.name}" onerror="this.src='/static/images/laptop.jpg'">
                    <div class="order-item-details">
                        <h4>${item.name}</h4>
                        <p>Quantity: ${item.quantity} | Unit Price: ₹${formatPrice(item.price)}</p>
                    </div>
                    <div class="order-item-price">
                        ₹${formatPrice(item.line_total)}
                    </div>
                </div>
            `;
        });
        
        card.innerHTML = `
            <div class="order-card-header">
                <div class="order-header-cell">
                    <span class="order-cell-label">Order Placed</span>
                    <span class="order-cell-val">${order.created_at}</span>
                </div>
                <div class="order-header-cell">
                    <span class="order-cell-label">Total Amount</span>
                    <span class="order-cell-val" style="font-weight: 700; color: var(--primary);">₹${formatPrice(order.total_amount)}</span>
                </div>
                <div class="order-header-cell">
                    <span class="order-cell-label">Order Status</span>
                    <span class="status-pill ${statusClass}">${order.status}</span>
                </div>
                <div class="order-header-cell" style="text-align: right;">
                    <span class="order-cell-label">Order Reference</span>
                    <span class="order-cell-val order-id">#ORD-00${order.id}</span>
                </div>
            </div>
            <div class="order-card-body">
                <div class="order-items-grid">
                    ${itemsHtml}
                </div>
            </div>
        `;
        listRoot.appendChild(card);
    });
}

// Global: Set click actions for Add to Cart and view actions on listings
function initGlobalActions() {
    document.addEventListener('click', async event => {
        // Add to cart click
        const addBtn = event.target.closest('.btn-card-add');
        if (addBtn) {
            const prodId = addBtn.dataset.productId;
            addBtn.disabled = true;
            const originalHtml = addBtn.innerHTML;
            addBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Adding...';
            
            const res = await updateCartQuantity(prodId, 1);
            if (res && res.success) {
                alert('Added product to your cart.');
            }
            
            addBtn.disabled = false;
            addBtn.innerHTML = originalHtml;
            return;
        }

        // View product detail click
        const viewBtn = event.target.closest('.btn-card-view');
        if (viewBtn) {
            const prodId = viewBtn.dataset.productId;
            window.location.href = `/product-details/?id=${prodId}`;
        }
    });
}

// Router and Initializer
document.addEventListener('DOMContentLoaded', async () => {
    // 1. Update nav badge
    await updateCartBadge();
    
    // 2. Initialize click listener
    initGlobalActions();
    
    // 3. Page specific routers
    const path = window.location.pathname;
    
    if (path === '/' || path === '/index.html') {
        initIndexPage();
    } else if (path.includes('/products/')) {
        initProductsPage();
    } else if (path.includes('/product-details/')) {
        initProductDetailsPage();
    } else if (path.includes('/cart/')) {
        initCartPage();
    } else if (path.includes('/checkout/')) {
        initCheckoutPage();
    } else if (path.includes('/orders/')) {
        initOrdersPage();
    }
});
