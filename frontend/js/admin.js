// YuvaShop Admin Dashboard JavaScript Logic

const ADMIN_API = '/api/admin';

// Utility: Read CSRF cookie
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

// Request Headers Helper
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

// Format Currency
function formatPrice(amount) {
    return parseFloat(amount).toLocaleString('en-IN', {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2
    });
}

// State caches
let allCategories = [];
let allProducts = [];
let allOrders = [];
let allCustomers = [];

// Router and Initializer
document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    loadDashboardStats();
    loadCategories();
    initModals();
    initForms();
    initSearchFilters();
    initBulkDelete();
    initZoomImages();
});

// 1. Sidebar Tab Swapping
function initTabs() {
    const menuItems = document.querySelectorAll('.sidebar-menu-item');
    const tabContents = document.querySelectorAll('.tab-content');

    menuItems.forEach(item => {
        item.addEventListener('click', () => {
            const selectedTab = item.dataset.tab;
            
            // Toggle sidebar active class
            menuItems.forEach(el => el.classList.remove('active'));
            item.classList.add('active');
            
            // Toggle content visibility
            tabContents.forEach(content => {
                content.classList.remove('active');
                if (content.id === `tab-${selectedTab}`) {
                    content.classList.add('active');
                }
            });

            // Trigger specific tab loading functions
            if (selectedTab === 'dashboard') {
                loadDashboardStats();
            } else if (selectedTab === 'products') {
                loadProductsTable();
            } else if (selectedTab === 'orders') {
                loadOrdersTable();
            } else if (selectedTab === 'customers') {
                loadCustomersTable();
            } else if (selectedTab === 'sellers') {
                loadSellersTable();
            }
        });
    });
}

// 2. Fetch Stats & Generate SVG Sales Chart
async function loadDashboardStats() {
    try {
        const response = await fetch(`${ADMIN_API}/stats/`);
        if (!response.ok) throw new Error('Stats load failed');
        const data = await response.json();

        // Populate card widgets
        document.getElementById('stat-total-sales').textContent = `₹${formatPrice(data.total_sales)}`;
        document.getElementById('stat-total-orders').textContent = data.total_orders;
        document.getElementById('stat-sold-today').textContent = data.products_sold_today;
        document.getElementById('stat-low-stock-count').textContent = data.low_stock_count;

        // Render sales chart
        renderSalesChart(data.daily_sales);

        // Render stock warnings
        loadStockWarnings();
    } catch (err) {
        console.error('Failed to load stats:', err);
    }
}

function renderSalesChart(dailySales) {
    const chartRoot = document.getElementById('sales-chart-root');
    if (!chartRoot) return;

    chartRoot.innerHTML = '';
    
    if (!dailySales || !dailySales.length) {
        chartRoot.innerHTML = '<p class="empty-state-admin">No sales data recorded.</p>';
        return;
    }

    // Find max sales to scale the bar heights
    const maxSales = Math.max(...dailySales.map(d => d.sales), 1000); // default to at least 1000 for height scaling

    dailySales.forEach(day => {
        const heightPct = Math.max((day.sales / maxSales) * 100, 4); // minimum 4% height so it is visible
        
        const wrapper = document.createElement('div');
        wrapper.className = 'chart-bar-wrapper';
        wrapper.innerHTML = `
            <div class="chart-bar-fill" style="height: ${heightPct}%;">
                <div class="chart-bar-tooltip">
                    ₹${formatPrice(day.sales)}<br>
                    ${day.orders} Orders | ${day.items_sold} Items
                </div>
            </div>
            <span class="chart-label">${day.day_name}</span>
        `;
        chartRoot.appendChild(wrapper);
    });
}

// 3. Load categories for product forms dropdown
async function loadCategories() {
    try {
        const res = await fetch(`${ADMIN_API}/categories/`);
        if (!res.ok) throw new Error('Failed to load categories');
        const data = await res.json();
        allCategories = data.categories || [];
        
        // Populate select elements
        const addCatSelect = document.getElementById('add-category');
        const editCatSelect = document.getElementById('edit-category');
        
        const optionsHtml = allCategories.map(cat => `<option value="${cat.id}">${cat.name}</option>`).join('');
        
        if (addCatSelect) addCatSelect.innerHTML = optionsHtml;
        if (editCatSelect) editCatSelect.innerHTML = optionsHtml;
    } catch (err) {
        console.error(err);
    }
}

// 4. Load Stock Warning Sidebar List
async function loadStockWarnings() {
    const warningRoot = document.getElementById('stock-warning-root');
    if (!warningRoot) return;

    try {
        const res = await fetch(`${ADMIN_API}/products/`);
        if (!res.ok) throw new Error('Failed to load warnings');
        const data = await res.json();
        
        const products = data.products || [];
        // Filter out stock <= 5
        const lowStock = products.filter(p => p.stock <= 5).sort((a, b) => a.stock - b.stock);
        
        warningRoot.innerHTML = '';
        
        if (!lowStock.length) {
            warningRoot.innerHTML = `
                <div class="empty-state-admin" style="padding: 40px 0; color: var(--success);">
                    <i class="fa-solid fa-circle-check" style="font-size: 30px; color: var(--success); margin-bottom: 8px;"></i>
                    <p style="font-size: 13px; margin: 0;">All inventories healthy!</p>
                </div>
            `;
            return;
        }

        lowStock.forEach(p => {
            const isOut = p.stock === 0;
            const item = document.createElement('div');
            item.className = `warning-item ${isOut ? 'out-of-stock-item' : ''}`;
            item.innerHTML = `
                <img src="${p.image}" class="warning-item-img" onerror="this.src='/static/images/laptop.jpg'">
                <div class="warning-item-info">
                    <h4>${p.name}</h4>
                    <span>Category: ${p.category || 'General'}</span>
                </div>
                <span class="warning-stock-pill ${isOut ? 'out' : ''}">
                    ${isOut ? 'OUT' : `${p.stock} left`}
                </span>
            `;
            warningRoot.appendChild(item);
        });
    } catch (err) {
        console.error(err);
        warningRoot.innerHTML = '<p class="empty-state-admin">Failed to retrieve stock list.</p>';
    }
}

// 5. Manage Products Tab (Read, Create, Edit, Delete)
async function loadProductsTable() {
    const tbody = document.getElementById('products-table-body');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="8" class="empty-state-admin"><i class="fa-solid fa-spinner fa-spin"></i> Loading product table...</td></tr>';
    
    try {
        const res = await fetch(`${ADMIN_API}/products/`);
        if (!res.ok) throw new Error('Failed to load products');
        const data = await res.json();
        allProducts = data.products || [];
        
        renderProducts(allProducts);
    } catch (err) {
        console.error(err);
        tbody.innerHTML = '<tr><td colspan="8" class="empty-state-admin" style="color: var(--danger);">Failed to retrieve product records.</td></tr>';
    }
}

function renderProducts(productsList) {
    const tbody = document.getElementById('products-table-body');
    if (!tbody) return;

    tbody.innerHTML = '';
    
    // Reset selection master checkbox
    const selectAllCheckbox = document.getElementById('select-all-products');
    if (selectAllCheckbox) selectAllCheckbox.checked = false;
    updateBulkDeleteButton();
    
    if (!productsList.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="empty-state-admin">No products match your search query.</td></tr>';
        return;
    }

    productsList.forEach(p => {
        const isOutOfStock = p.stock <= 0;
        const badgeClass = isOutOfStock ? 'out-of-stock' : 'in-stock';
        const badgeText = isOutOfStock ? 'Out of Stock' : 'In Stock';
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td style="text-align: center; padding-right: 0;">
                <input type="checkbox" class="product-select-checkbox" data-product-id="${p.id}" style="cursor: pointer; transform: scale(1.15);">
            </td>
            <td>
                <div class="product-row-info">
                    <img src="${p.image}" class="product-row-img" onerror="this.src='/static/images/laptop.jpg'">
                    <div class="product-row-name">
                        <h4>${p.name}</h4>
                        <span class="order-items-summary" title="${p.description}">${p.description}</span>
                    </div>
                </div>
            </td>
            <td>
                <span class="badge" style="background: rgba(99, 102, 241, 0.1); color: #6366f1; border: 1px solid rgba(99, 102, 241, 0.2); font-weight: 600; padding: 3px 8px; font-size: 11px; border-radius: 4px;">
                    ${p.brand_tag || 'YuvaShop'}
                </span>
            </td>
            <td>${p.category || 'Uncategorized'}</td>
            <td>₹${formatPrice(p.price)}</td>
            <td style="font-weight: 600;">${p.stock} units</td>
            <td><span class="badge ${badgeClass}">${badgeText}</span></td>
            <td>
                <div class="actions-cell" style="justify-content: flex-end;">
                    <button class="btn-action delete" data-product-id="${p.id}" title="Delete Product">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });

    // Attach actions event listeners
    tbody.querySelectorAll('.btn-action.delete').forEach(btn => {
        btn.addEventListener('click', () => deleteProduct(btn.dataset.productId));
    });

    // Attach row checkbox click event listeners
    tbody.querySelectorAll('.product-select-checkbox').forEach(chk => {
        chk.addEventListener('change', () => {
            updateBulkDeleteButton();
            // Check if all row checkboxes are selected to toggle master
            const allRowsChecked = Array.from(tbody.querySelectorAll('.product-select-checkbox')).every(c => c.checked);
            if (selectAllCheckbox) selectAllCheckbox.checked = allRowsChecked;
        });
    });
}

// 6. Manage Orders Tab (Read, Update Order status)
async function loadOrdersTable() {
    const tbody = document.getElementById('orders-table-body');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="7" class="empty-state-admin"><i class="fa-solid fa-spinner fa-spin"></i> Fetching orders list...</td></tr>';

    try {
        const res = await fetch(`${ADMIN_API}/orders/`);
        if (!res.ok) throw new Error('Failed to load orders');
        const data = await res.json();
        allOrders = data.orders || [];
        
        renderOrders(allOrders);
    } catch (err) {
        console.error(err);
        tbody.innerHTML = '<tr><td colspan="7" class="empty-state-admin" style="color: var(--danger);">Failed to retrieve orders list.</td></tr>';
    }
}

function renderOrders(ordersList) {
    const tbody = document.getElementById('orders-table-body');
    if (!tbody) return;

    tbody.innerHTML = '';
    
    if (!ordersList.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty-state-admin">No orders match your search query.</td></tr>';
        return;
    }

    ordersList.forEach(o => {
        let statusClass = o.status.toLowerCase();
        
        // Format items summary description
        const itemsSummaryText = o.items.map(item => `${item.name} (${item.quantity})`).join(', ');
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td style="font-weight: 700;">#ORD-00${o.id}</td>
            <td>
                <div style="font-weight: 600;">${o.customer_name}</div>
                <div style="font-size: 11px; color: var(--text-secondary);">${o.customer_email}</div>
            </td>
            <td>${o.created_at}</td>
            <td>
                <div class="order-items-summary" title="${itemsSummaryText}">${itemsSummaryText}</div>
            </td>
            <td style="font-weight: 700; color: #a855f7;">₹${formatPrice(o.total_amount)}</td>
            <td><span class="badge ${statusClass}">${o.status}</span></td>
            <td style="text-align: right;">
                <select class="order-status-select" data-order-id="${o.id}">
                    <option value="Pending" ${o.status === 'Pending' ? 'selected' : ''}>Pending</option>
                    <option value="Shipped" ${o.status === 'Shipped' ? 'selected' : ''}>Shipped</option>
                    <option value="Delivered" ${o.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
                    <option value="Cancelled" ${o.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
                </select>
            </td>
        `;
        tbody.appendChild(row);
    });

    // Auto-update on status dropdown change
    tbody.querySelectorAll('.order-status-select').forEach(select => {
        select.addEventListener('change', async () => {
            const orderId = select.dataset.orderId;
            const newStatus = select.value;
            
            try {
                const response = await fetch(`${ADMIN_API}/orders/${orderId}/update/`, {
                    method: 'POST',
                    headers: getRequestHeaders(),
                    body: JSON.stringify({ status: newStatus })
                });
                
                if (!response.ok) throw new Error('Status update failed');
                
                // Refresh list and dashboard stats
                await loadOrdersTable();
                await loadDashboardStats();
            } catch (err) {
                console.error(err);
                alert('Could not update order status.');
            }
        });
    });
}

// 7. Manage Customers Tab (Read Directory)
async function loadCustomersTable() {
    const tbody = document.getElementById('customers-table-body');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="6" class="empty-state-admin"><i class="fa-solid fa-spinner fa-spin"></i> Loading customer list...</td></tr>';

    try {
        const res = await fetch(`${ADMIN_API}/customers/`);
        if (!res.ok) throw new Error('Failed to load customers');
        const data = await res.json();
        allCustomers = data.customers || [];
        
        renderCustomers(allCustomers);
    } catch (err) {
        console.error(err);
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state-admin" style="color: var(--danger);">Failed to retrieve customer records.</td></tr>';
    }
}

function renderCustomers(customersList) {
    const tbody = document.getElementById('customers-table-body');
    if (!tbody) return;

    tbody.innerHTML = '';
    
    if (!customersList.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state-admin">No customers match your search query.</td></tr>';
        return;
    }

    customersList.forEach(c => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td style="font-weight: 600;">${c.name}</td>
            <td>${c.username}</td>
            <td>${c.email || '<span style="color: var(--text-secondary); italic">No email</span>'}</td>
            <td>${c.date_joined}</td>
            <td style="font-weight: 600;">${c.orders_count} orders</td>
            <td style="font-weight: 700; text-align: right; color: var(--success);">₹${formatPrice(c.total_spent)}</td>
        `;
        tbody.appendChild(row);
    });
}

// 8. Modals Initialization
function initModals() {
    // Modal close binds
    document.querySelectorAll('[data-close]').forEach(btn => {
        btn.addEventListener('click', () => {
            const modalId = btn.dataset.close;
            document.getElementById(modalId).classList.remove('open');
        });
    });

    // Close on click outside container
    document.querySelectorAll('.admin-modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('open');
            }
        });
    });
}

// 8.5. Image Zoom Handler
function initZoomImages() {
    document.addEventListener('click', (e) => {
        const zoomImg = e.target.closest('.product-row-img, .warning-item-img');
        if (zoomImg) {
            const modal = document.getElementById('modal-zoom-image');
            const modalImg = document.getElementById('zoom-modal-img');
            const modalTitle = document.getElementById('zoom-modal-title');
            if (modal && modalImg) {
                modalImg.src = zoomImg.src;
                
                // Get dynamic title text
                let titleText = 'Product Image';
                if (zoomImg.classList.contains('product-row-img')) {
                    const infoContainer = zoomImg.closest('.product-row-info');
                    if (infoContainer) {
                        const h4 = infoContainer.querySelector('.product-row-name h4');
                        if (h4) titleText = h4.textContent;
                    }
                } else if (zoomImg.classList.contains('warning-item-img')) {
                    const infoContainer = zoomImg.closest('.warning-item');
                    if (infoContainer) {
                        const h4 = infoContainer.querySelector('.warning-item-info h4');
                        if (h4) titleText = h4.textContent;
                    }
                }
                
                if (modalTitle) {
                    modalTitle.textContent = titleText;
                }
                modal.classList.add('open');
            }
        }
    });
}

function openEditProductModal(productId) {
    const product = allProducts.find(p => p.id === parseInt(productId));
    if (!product) return;

    document.getElementById('edit-id').value = product.id;
    document.getElementById('edit-name').value = product.name;
    document.getElementById('edit-description').value = product.description;
    document.getElementById('edit-price').value = product.price;
    document.getElementById('edit-category').value = product.category_id || '';
    document.getElementById('edit-stock').value = product.stock;
    
    // Clear file selection
    document.getElementById('edit-image').value = '';

    document.getElementById('modal-edit-product').classList.add('open');
}

// 9. Forms submissions handler (AJAX Create, Update, Delete)
function initForms() {
    const formAdd = document.getElementById('form-add-product');
    const formEdit = document.getElementById('form-edit-product');

    if (formAdd) {
        formAdd.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(formAdd);
            
            try {
                const response = await fetch(`${ADMIN_API}/products/`, {
                    method: 'POST',
                    headers: {
                        'X-CSRFToken': getCookie('csrftoken')
                    },
                    body: formData
                });
                
                const result = await response.json();
                
                if (result.success) {
                    formAdd.reset();
                    document.getElementById('modal-add-product').classList.remove('open');
                    await loadProductsTable();
                    await loadDashboardStats();
                } else {
                    alert(result.error || 'Failed to save product details.');
                }
            } catch (err) {
                console.error(err);
                alert('An error occurred while saving.');
            }
        });
    }

    if (formEdit) {
        formEdit.addEventListener('submit', async (e) => {
            e.preventDefault();
            const productId = document.getElementById('edit-id').value;
            const formData = new FormData(formEdit);

            try {
                const response = await fetch(`${ADMIN_API}/products/${productId}/update/`, {
                    method: 'POST',
                    headers: {
                        'X-CSRFToken': getCookie('csrftoken')
                    },
                    body: formData
                });

                const result = await response.json();

                if (result.success) {
                    formEdit.reset();
                    document.getElementById('modal-edit-product').classList.remove('open');
                    await loadProductsTable();
                    await loadDashboardStats();
                } else {
                    alert(result.error || 'Failed to update product details.');
                }
            } catch (err) {
                console.error(err);
                alert('An error occurred while updating.');
            }
        });
    }
}

async function deleteProduct(productId) {
    if (!confirm('Are you absolutely sure you want to delete this product from the store? This action cannot be undone.')) {
        return;
    }

    try {
        const response = await fetch(`${ADMIN_API}/products/${productId}/delete/`, {
            method: 'POST',
            headers: getRequestHeaders(),
            body: JSON.stringify({ _method: 'DELETE' })
        });

        const result = await response.json();

        if (result.success) {
            await loadProductsTable();
            await loadDashboardStats();
        } else {
            alert(result.error || 'Failed to delete product.');
        }
    } catch (err) {
        console.error(err);
        alert('An error occurred during deletion.');
    }
}

// 10. Search filtering listeners
function initSearchFilters() {
    const searchProdInput = document.getElementById('search-products');
    const searchOrderInput = document.getElementById('search-orders');
    const searchCustInput = document.getElementById('search-customers');

    if (searchProdInput) {
        searchProdInput.addEventListener('input', () => {
            const query = searchProdInput.value.trim().toLowerCase();
            const filtered = allProducts.filter(p => 
                p.name.toLowerCase().includes(query) || 
                p.description.toLowerCase().includes(query) ||
                (p.category && p.category.toLowerCase().includes(query))
            );
            renderProducts(filtered);
        });
    }

    if (searchOrderInput) {
        searchOrderInput.addEventListener('input', () => {
            const query = searchOrderInput.value.trim().toLowerCase();
            const filtered = allOrders.filter(o => 
                o.id.toString().includes(query) ||
                o.customer_name.toLowerCase().includes(query) || 
                o.customer_email.toLowerCase().includes(query) || 
                o.status.toLowerCase().includes(query)
            );
            renderOrders(filtered);
        });
    }

    if (searchCustInput) {
        searchCustInput.addEventListener('input', () => {
            const query = searchCustInput.value.trim().toLowerCase();
            const filtered = allCustomers.filter(c => 
                c.name.toLowerCase().includes(query) || 
                c.username.toLowerCase().includes(query) ||
                (c.email && c.email.toLowerCase().includes(query))
            );
            renderCustomers(filtered);
        });
    }

    const searchSellInput = document.getElementById('search-sellers');
    if (searchSellInput) {
        searchSellInput.addEventListener('input', () => {
            const query = searchSellInput.value.trim().toLowerCase();
            const filtered = allSellers.filter(s => 
                s.brand_name.toLowerCase().includes(query) || 
                s.name.toLowerCase().includes(query) ||
                s.email.toLowerCase().includes(query)
            );
            renderSellers(filtered);
        });
    }
}

// Bulk Selection and Deletion Logic
function initBulkDelete() {
    const selectAllCheckbox = document.getElementById('select-all-products');
    const btnBulkDelete = document.getElementById('btn-bulk-delete');

    if (selectAllCheckbox) {
        selectAllCheckbox.addEventListener('change', () => {
            const rowCheckboxes = document.querySelectorAll('.product-select-checkbox');
            rowCheckboxes.forEach(chk => chk.checked = selectAllCheckbox.checked);
            updateBulkDeleteButton();
        });
    }

    if (btnBulkDelete) {
        btnBulkDelete.addEventListener('click', async () => {
            const checkedBoxes = document.querySelectorAll('.product-select-checkbox:checked');
            const productIds = Array.from(checkedBoxes).map(chk => parseInt(chk.dataset.productId));

            if (!productIds.length) return;

            if (!confirm(`Are you sure you want to delete the ${productIds.length} selected products? This action cannot be undone.`)) {
                return;
            }

            try {
                btnBulkDelete.disabled = true;
                btnBulkDelete.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Deleting...`;

                const response = await fetch(`${ADMIN_API}/products/bulk-delete/`, {
                    method: 'POST',
                    headers: getRequestHeaders(),
                    body: JSON.stringify({ product_ids: productIds })
                });

                const result = await response.json();

                if (result.success) {
                    await loadProductsTable();
                    await loadDashboardStats();
                } else {
                    alert(result.error || 'Failed to delete selected products.');
                }
            } catch (err) {
                console.error(err);
                alert('An error occurred during bulk deletion.');
            } finally {
                btnBulkDelete.disabled = false;
                updateBulkDeleteButton();
            }
        });
    }
}

function updateBulkDeleteButton() {
    const btnBulkDelete = document.getElementById('btn-bulk-delete');
    const selectedCountSpan = document.getElementById('selected-count');
    
    if (!btnBulkDelete || !selectedCountSpan) return;

    const checkedBoxes = document.querySelectorAll('.product-select-checkbox:checked');
    const count = checkedBoxes.length;

    selectedCountSpan.textContent = count;

    if (count > 0) {
        btnBulkDelete.style.display = 'flex';
    } else {
        btnBulkDelete.style.display = 'none';
    }
}

// 12. Sellers Management APIs & Directory
let allSellers = [];

async function loadSellersTable() {
    const tbody = document.getElementById('sellers-table-body');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="8" class="empty-state-admin"><i class="fa-solid fa-spinner fa-spin"></i> Loading sellers directory...</td></tr>';
    
    try {
        const res = await fetch(`${ADMIN_API}/sellers/`);
        if (!res.ok) throw new Error('Failed to load sellers');
        const data = await res.json();
        allSellers = data.sellers || [];
        
        renderSellers(allSellers);
    } catch (err) {
        console.error(err);
        tbody.innerHTML = '<tr><td colspan="8" class="empty-state-admin" style="color: var(--danger);">Failed to retrieve seller records.</td></tr>';
    }
}

function renderSellers(sellersList) {
    const tbody = document.getElementById('sellers-table-body');
    if (!tbody) return;

    tbody.innerHTML = '';
    
    if (!sellersList.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty-state-admin">No sellers match your search query.</td></tr>';
        return;
    }

    sellersList.forEach(s => {
        const row = document.createElement('tr');
        
        // Determine status badges
        let statusHtml = '';
        if (s.is_banned) {
            statusHtml = '<span class="badge" style="background: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.2);">Banned</span>';
        } else if (s.is_verified) {
            statusHtml = '<span class="badge" style="background: rgba(16, 185, 129, 0.1); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.2);">Verified</span>';
        } else {
            statusHtml = '<span class="badge" style="background: rgba(245, 158, 11, 0.1); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.2);">Pending</span>';
        }
        
        // Actions buttons
        let actionsHtml = '';
        if (s.is_banned) {
            actionsHtml = `
                <button class="btn-action unban" data-seller-id="${s.id}" title="Unban Seller" style="background: var(--success);">
                    <i class="fa-solid fa-user-check"></i>
                </button>
            `;
        } else {
            if (s.is_verified) {
                actionsHtml = `
                    <button class="btn-action ban" data-seller-id="${s.id}" title="Ban Seller" style="background: var(--danger);">
                        <i class="fa-solid fa-ban"></i>
                    </button>
                `;
            } else {
                actionsHtml = `
                    <button class="btn-action verify" data-seller-id="${s.id}" title="Verify Seller" style="background: var(--success);">
                        <i class="fa-solid fa-check"></i>
                    </button>
                    <button class="btn-action ban" data-seller-id="${s.id}" title="Ban Seller" style="background: var(--danger);">
                        <i class="fa-solid fa-ban"></i>
                    </button>
                `;
            }
        }
        
        row.innerHTML = `
            <td style="font-weight: 700; color: #6366f1; min-width: 150px;"><i class="fa-solid fa-store" style="margin-right: 6px;"></i> ${s.brand_name}</td>
            <td style="min-width: 120px;">${s.name}</td>
            <td style="min-width: 180px;">${s.email}</td>
            <td style="min-width: 120px;">${s.phone || 'N/A'}</td>
            <td style="font-weight: 600; color: #a855f7; min-width: 150px;">${s.seller_unique_id || '<span style="color: var(--text-secondary); font-style: italic;">Not Generated</span>'}</td>
            <td style="min-width: 120px;">${s.date_joined}</td>
            <td style="min-width: 100px;">${statusHtml}</td>
            <td style="text-align: right; min-width: 150px;">
                <div class="actions-cell" style="justify-content: flex-end;">
                    ${actionsHtml}
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
    
    // Attach action event listeners
    tbody.querySelectorAll('.btn-action.verify').forEach(btn => {
        btn.addEventListener('click', () => verifySeller(btn.dataset.sellerId));
    });
    tbody.querySelectorAll('.btn-action.ban').forEach(btn => {
        btn.addEventListener('click', () => banSeller(btn.dataset.sellerId));
    });
    tbody.querySelectorAll('.btn-action.unban').forEach(btn => {
        btn.addEventListener('click', () => unbanSeller(btn.dataset.sellerId));
    });
}

// Verify seller and assign unique ID
async function verifySeller(sellerId) {
    if (!confirm('Are you sure you want to verify this seller? This will assign a unique seller ID and allow them to login.')) {
        return;
    }
    
    try {
        const response = await fetch(`${ADMIN_API}/sellers/${sellerId}/verify/`, {
            method: 'POST',
            headers: getRequestHeaders()
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert(`Seller verified successfully! Unique ID: ${result.seller_unique_id}`);
            await loadSellersTable();
        } else {
            alert(result.error || 'Failed to verify seller.');
        }
    } catch (err) {
        console.error(err);
        alert('An error occurred while verifying the seller.');
    }
}

// Ban seller
async function banSeller(sellerId) {
    if (!confirm('Are you sure you want to ban this seller? They will not be able to login or manage their products.')) {
        return;
    }
    
    try {
        const response = await fetch(`${ADMIN_API}/sellers/${sellerId}/ban/`, {
            method: 'POST',
            headers: getRequestHeaders(),
            body: JSON.stringify({ ban: true })
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('Seller has been banned.');
            await loadSellersTable();
        } else {
            alert(result.error || 'Failed to ban seller.');
        }
    } catch (err) {
        console.error(err);
        alert('An error occurred while banning the seller.');
    }
}

// Unban seller
async function unbanSeller(sellerId) {
    if (!confirm('Are you sure you want to unban this seller? They will be able to login again.')) {
        return;
    }
    
    try {
        const response = await fetch(`${ADMIN_API}/sellers/${sellerId}/ban/`, {
            method: 'POST',
            headers: getRequestHeaders(),
            body: JSON.stringify({ ban: false })
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('Seller has been unbanned.');
            await loadSellersTable();
        } else {
            alert(result.error || 'Failed to unban seller.');
        }
    } catch (err) {
        console.error(err);
        alert('An error occurred while unbanning the seller.');
    }
}
