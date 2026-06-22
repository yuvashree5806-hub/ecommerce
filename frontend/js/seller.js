// YuvaShop Seller Dashboard JavaScript Logic

const SELLER_API = '/api/seller';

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

// Router and Initializer
document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    loadDashboardStats();
    loadCategories();
    initModals();
    initForms();
    initSearchFilters();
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
            }
        });
    });
}

// 2. Fetch Stats
async function loadDashboardStats() {
    try {
        const response = await fetch(`${SELLER_API}/stats/`);
        if (!response.ok) throw new Error('Stats load failed');
        const data = await response.json();

        // Populate card widgets
        document.getElementById('stat-total-products').textContent = data.total_products;
        document.getElementById('stat-low-stock').textContent = data.low_stock_count;
        document.getElementById('stat-out-of-stock').textContent = data.out_of_stock_count;
    } catch (err) {
        console.error('Failed to load stats:', err);
    }
}

// 3. Load categories for product forms dropdown
async function loadCategories() {
    try {
        const res = await fetch(`/api/categories/`);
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

// 4. Products Catalog Management
async function loadProductsTable() {
    const tbody = document.getElementById('products-table-body');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="6" class="empty-state-admin"><i class="fa-solid fa-spinner fa-spin"></i> Loading product table...</td></tr>';
    
    try {
        const res = await fetch(`${SELLER_API}/products/`);
        if (!res.ok) throw new Error('Failed to load products');
        const data = await res.json();
        allProducts = data.products || [];
        
        renderProducts(allProducts);
    } catch (err) {
        console.error(err);
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state-admin" style="color: var(--danger);">Failed to retrieve product records.</td></tr>';
    }
}

function renderProducts(productsList) {
    const tbody = document.getElementById('products-table-body');
    if (!tbody) return;

    tbody.innerHTML = '';
    
    if (!productsList.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state-admin">No products match your search query.</td></tr>';
        return;
    }

    productsList.forEach(p => {
        const isOutOfStock = p.stock <= 0;
        const badgeClass = isOutOfStock ? 'out-of-stock' : 'in-stock';
        const badgeText = isOutOfStock ? 'Out of Stock' : 'In Stock';
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>
                <div class="product-row-info">
                    <img src="${p.image}" class="product-row-img" onerror="this.src='/static/images/laptop.jpg'">
                    <div class="product-row-name">
                        <h4>${p.name}</h4>
                        <span class="order-items-summary" title="${p.description}">${p.description}</span>
                    </div>
                </div>
            </td>
            <td>${p.category || 'Uncategorized'}</td>
            <td>₹${formatPrice(p.price)}</td>
            <td style="font-weight: 600;">${p.stock} units</td>
            <td><span class="badge ${badgeClass}">${badgeText}</span></td>
            <td>
                <div class="actions-cell" style="justify-content: flex-end;">
                    <button class="btn-action edit" data-product-id="${p.id}" title="Edit Product details">
                        <i class="fa-solid fa-pen-to-square"></i>
                    </button>
                    <button class="btn-action delete" data-product-id="${p.id}" title="Delete Product">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });

    // Attach actions event listeners
    tbody.querySelectorAll('.btn-action.edit').forEach(btn => {
        btn.addEventListener('click', () => openEditProductModal(btn.dataset.productId));
    });
    tbody.querySelectorAll('.btn-action.delete').forEach(btn => {
        btn.addEventListener('click', () => deleteProduct(btn.dataset.productId));
    });
}

// 5. Modals Management
function initModals() {
    const btnAdd = document.getElementById('btn-add-product-modal');
    const modalAdd = document.getElementById('modal-add-product');
    const modalEdit = document.getElementById('modal-edit-product');
    const closeBtns = document.querySelectorAll('[data-close]');

    if (btnAdd && modalAdd) {
        btnAdd.addEventListener('click', () => {
            document.getElementById('form-add-product').reset();
            modalAdd.classList.add('open');
        });
    }

    closeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const modalId = btn.dataset.close;
            const modal = document.getElementById(modalId);
            if (modal) modal.classList.remove('open');
        });
    });

    // Click outside to close
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('admin-modal')) {
            e.target.classList.remove('open');
        }
    });
}

// Edit Modal Loader
function openEditProductModal(productId) {
    const product = allProducts.find(p => p.id == productId);
    if (!product) return;

    const modal = document.getElementById('modal-edit-product');
    if (!modal) return;

    document.getElementById('edit-id').value = product.id;
    document.getElementById('edit-name').value = product.name;
    document.getElementById('edit-description').value = product.description;
    document.getElementById('edit-price').value = product.price;
    document.getElementById('edit-category').value = product.category_id || '';
    document.getElementById('edit-stock').value = product.stock;
    
    // Clear image input
    document.getElementById('edit-image').value = '';

    modal.classList.add('open');
}

// 6. Forms Handlers
function initForms() {
    const formAdd = document.getElementById('form-add-product');
    const formEdit = document.getElementById('form-edit-product');

    if (formAdd) {
        formAdd.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(formAdd);

            try {
                const res = await fetch(`${SELLER_API}/products/`, {
                    method: 'POST',
                    headers: {
                        'X-CSRFToken': getCookie('csrftoken')
                    },
                    body: formData
                });

                if (!res.ok) throw new Error('Create product request failed');
                const data = await res.json();
                if (data.success) {
                    document.getElementById('modal-add-product').classList.remove('open');
                    loadProductsTable();
                    loadDashboardStats();
                } else {
                    alert('Failed to save product: ' + (data.error || 'unknown error'));
                }
            } catch (err) {
                console.error(err);
                alert('An error occurred while creating product.');
            }
        });
    }

    if (formEdit) {
        formEdit.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(formEdit);
            const id = document.getElementById('edit-id').value;

            try {
                const res = await fetch(`${SELLER_API}/products/${id}/update/`, {
                    method: 'POST',
                    headers: {
                        'X-CSRFToken': getCookie('csrftoken')
                    },
                    body: formData
                });

                if (!res.ok) throw new Error('Update request failed');
                const data = await res.json();
                if (data.success) {
                    document.getElementById('modal-edit-product').classList.remove('open');
                    loadProductsTable();
                    loadDashboardStats();
                } else {
                    alert('Failed to update product: ' + (data.error || 'unknown error'));
                }
            } catch (err) {
                console.error(err);
                alert('An error occurred while updating product.');
            }
        });
    }
}

// Delete Handler
async function deleteProduct(productId) {
    if (!confirm('Are you sure you want to permanently delete this product?')) return;

    try {
        const res = await fetch(`${SELLER_API}/products/${productId}/delete/`, {
            method: 'POST',
            headers: getRequestHeaders(),
            body: JSON.stringify({ _method: 'DELETE' })
        });

        if (!res.ok) throw new Error('Delete request failed');
        const data = await res.json();
        if (data.success) {
            loadProductsTable();
            loadDashboardStats();
        } else {
            alert('Failed to delete product: ' + (data.error || 'unknown error'));
        }
    } catch (err) {
        console.error(err);
        alert('An error occurred during deletion.');
    }
}

// 7. Search Filter
function initSearchFilters() {
    const searchInput = document.getElementById('search-products');
    if (!searchInput) return;

    searchInput.addEventListener('input', () => {
        const query = searchInput.value.trim().toLowerCase();
        const filtered = allProducts.filter(p => 
            p.name.toLowerCase().includes(query) || 
            p.description.toLowerCase().includes(query) ||
            (p.category && p.category.toLowerCase().includes(query))
        );
        renderProducts(filtered);
    });
}
