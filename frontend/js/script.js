const API_BASE = '/api';

// Check if user is authenticated
async function isAuthenticated() {
    try {
        const response = await fetch(`${API_BASE}/cart/`);
        return response.ok;
    } catch (error) {
        return false;
    }
}

// Show login reminder modal
function showLoginReminder() {
    // Remove existing modal if present
    const existingModal = document.getElementById('login-reminder-modal');
    if (existingModal) {
        existingModal.remove();
    }

    // Create modal
    const modal = document.createElement('div');
    modal.id = 'login-reminder-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.6);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 10000;
        backdrop-filter: blur(4px);
    `;

    modal.innerHTML = `
        <div style="background: white; padding: 32px; border-radius: 16px; max-width: 400px; width: 90%; text-align: center; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);">
            <div style="font-size: 48px; color: #6366f1; margin-bottom: 16px;">
                <i class="fa-solid fa-lock"></i>
            </div>
            <h2 style="margin: 0 0 12px 0; color: #1e293b; font-size: 24px;">Login Required</h2>
            <p style="color: #64748b; margin-bottom: 24px; line-height: 1.6;">You need to be logged in to add items to cart or make purchases. Please login to continue.</p>
            <div style="display: flex; gap: 12px; justify-content: center;">
                <button id="modal-login-btn" style="background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%); color: white; border: none; padding: 12px 24px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px; transition: transform 0.2s;">
                    <i class="fa-solid fa-user"></i> Login
                </button>
                <button id="modal-close-btn" style="background: #f1f5f9; color: #64748b; border: none; padding: 12px 24px; border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 14px;">
                    Cancel
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    // Event listeners
    document.getElementById('modal-login-btn').addEventListener('click', () => {
        window.location.href = '/login/';
    });

    document.getElementById('modal-close-btn').addEventListener('click', () => {
        modal.remove();
    });

    // Close on backdrop click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
}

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

// API: Get product reviews
async function fetchProductReviews(productId) {
    try {
        const response = await fetch(`${API_BASE}/products/${productId}/reviews/`);
        if (!response.ok) throw new Error('Failed to fetch reviews');
        return await response.json();
    } catch (error) {
        console.error(error);
        return { reviews: [], average_rating: 0 };
    }
}

// API: Submit product review
async function submitProductReview(productId, rating, reviewText, imageFile = null) {
    try {
        const formData = new FormData();
        formData.append('rating', rating);
        formData.append('review_text', reviewText);
        
        if (imageFile) {
            formData.append('image', imageFile);
        }
        
        const response = await fetch(`${API_BASE}/products/${productId}/review/`, {
            method: 'POST',
            body: formData
        });
        if (!response.ok) throw new Error('Failed to submit review');
        return await response.json();
    } catch (error) {
        console.error(error);
        return { success: false };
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
    // Initialize Carousel
    initCarousel();
    
    // Initialize Deals Grid
    const dealsGrid = document.getElementById('deals-grid');
    if (dealsGrid) {
        const products = await fetchProducts();
        dealsGrid.innerHTML = '';
        
        if (!products.length) {
            dealsGrid.innerHTML = '<p class="loading">No products found.</p>';
        } else {
            // Display first 4 products as deals
            const dealsList = products.slice(0, 4);
            dealsList.forEach(product => {
                dealsGrid.appendChild(createProductCard(product));
            });
        }
    }
    
    // Navbar search functionality
    const navSearchInput = document.getElementById('nav-search-input');
    const navSearchBtn = document.querySelector('.nav-search-btn');
    
    if (navSearchInput && navSearchBtn) {
        const performSearch = () => {
            const query = navSearchInput.value.trim();
            if (query) {
                window.location.href = `/products/?q=${encodeURIComponent(query)}`;
            }
        };
        
        navSearchBtn.addEventListener('click', performSearch);
        navSearchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                performSearch();
            }
        });
    }
}

// Carousel functionality
function initCarousel() {
    const slides = document.querySelectorAll('.carousel-slide');
    const dots = document.querySelectorAll('.carousel-dot');
    const prevBtn = document.querySelector('.carousel-prev');
    const nextBtn = document.querySelector('.carousel-next');
    
    if (!slides.length) return;
    
    let currentSlide = 0;
    const totalSlides = slides.length;
    
    function showSlide(index) {
        slides.forEach((slide, i) => {
            slide.classList.remove('active');
            dots[i].classList.remove('active');
        });
        
        slides[index].classList.add('active');
        dots[index].classList.add('active');
        currentSlide = index;
    }
    
    function nextSlide() {
        const next = (currentSlide + 1) % totalSlides;
        showSlide(next);
    }
    
    function prevSlide() {
        const prev = (currentSlide - 1 + totalSlides) % totalSlides;
        showSlide(prev);
    }
    
    if (prevBtn) {
        prevBtn.addEventListener('click', prevSlide);
    }
    
    if (nextBtn) {
        nextBtn.addEventListener('click', nextSlide);
    }
    
    dots.forEach((dot, index) => {
        dot.addEventListener('click', () => {
            showSlide(index);
        });
    });
    
    // Auto-advance carousel every 5 seconds
    setInterval(nextSlide, 5000);
}

// Create masonry grid item
function createMasonryItem(product, index) {
    const item = document.createElement('div');
    
    // Add size classes based on index for variety
    const sizeClasses = ['featured-large', 'featured-tall', 'featured-wide', '', '', ''];
    const sizeClass = sizeClasses[index % sizeClasses.length];
    
    item.className = `masonry-item ${sizeClass}`;
    
    item.innerHTML = `
        <img src="${product.image}" alt="${product.name}" class="masonry-image" onerror="this.src='/static/images/laptop.jpg'">
        <div class="masonry-content">
            <span class="masonry-category">${product.category || 'General'}</span>
            <h3 class="masonry-title">${product.name}</h3>
            <div class="masonry-price">₹${parseFloat(product.price).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <div class="masonry-actions">
                <button class="masonry-btn masonry-btn-secondary" onclick="window.location.href='/product-details/?id=${product.id}'">
                    <i class="fa-solid fa-eye"></i> View
                </button>
                <button class="masonry-btn masonry-btn-primary btn-card-add" data-product-id="${product.id}">
                    <i class="fa-solid fa-cart-plus"></i> Add
                </button>
            </div>
        </div>
    `;
    
    return item;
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
            // Check authentication first
            const authenticated = await isAuthenticated();
            if (!authenticated) {
                showLoginReminder();
                return;
            }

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
            // Check authentication first
            const authenticated = await isAuthenticated();
            if (!authenticated) {
                showLoginReminder();
                return;
            }

            const qty = parseInt(qtyInput.value) || 1;
            const res = await updateCartQuantity(product.id, qty);
            if (res && res.success) {
                window.location.href = '/checkout/';
            }
        });
    }
    
    // Load reviews
    window.currentProductSeller = product.seller_id; // Store seller ID for reply functionality
    await loadProductReviews(productId);
    
    // Add event listeners for seller reply buttons
    initSellerReplyButtons();
}

// Load and display product reviews
async function loadProductReviews(productId) {
    const reviewsList = document.getElementById('reviews-list');
    const reviewFormContainer = document.getElementById('review-form-container');
    const avgRatingStars = document.getElementById('avg-rating-stars');
    const avgRatingText = document.getElementById('avg-rating-text');
    const reviewCount = document.getElementById('review-count');
    
    if (!reviewsList) return;
    
    const data = await fetchProductReviews(productId);
    const reviews = data.reviews || [];
    const avgRating = data.average_rating || 0;
    
    // Display average rating
    const fullStars = Math.floor(avgRating);
    const hasHalfStar = avgRating - fullStars >= 0.5;
    let starsHtml = '';
    for (let i = 0; i < 5; i++) {
        if (i < fullStars) {
            starsHtml += '<span style="color: #fbbf24;">★</span>';
        } else if (i === fullStars && hasHalfStar) {
            starsHtml += '<span style="color: #fbbf24;">★</span>';
        } else {
            starsHtml += '<span style="color: #cbd5e1;">★</span>';
        }
    }
    avgRatingStars.innerHTML = starsHtml;
    avgRatingText.textContent = avgRating.toFixed(1);
    reviewCount.textContent = `(${reviews.length} review${reviews.length !== 1 ? 's' : ''})`;
    
    // Show review form only if user is logged in and is a customer (not seller)
    try {
        const cartResponse = await fetch(`${API_BASE}/cart/`);
        const cartData = await cartResponse.json();
        
        // Check if cart request succeeded and user is not a seller
        if (cartResponse.ok && !cartData.error) {
            reviewFormContainer.style.display = 'block';
        } else {
            // User is a seller or not logged in, hide review form
            reviewFormContainer.style.display = 'none';
        }
    } catch (e) {
        // User not logged in, hide review form
        reviewFormContainer.style.display = 'none';
    }
    
    // Display reviews
    reviewsList.innerHTML = '';
    
    if (!reviews.length) {
        reviewsList.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 20px;">No reviews yet. Be the first to review this product!</p>';
        return;
    }
    
    reviews.forEach(review => {
        const reviewCard = document.createElement('div');
        reviewCard.style.cssText = 'background: #f8fafc; padding: 20px; border-radius: 12px; margin-bottom: 16px;';
        
        const stars = '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);
        
        let imageHtml = '';
        if (review.image) {
            imageHtml = `<img src="${review.image}" alt="Review image" style="max-width: 200px; max-height: 200px; border-radius: 8px; margin-top: 12px; cursor: pointer;" onclick="window.open('${review.image}', '_blank')">`;
        }
        
        // Check if current user is the seller of this product
        const isSeller = window.currentProductSeller === review.product_seller;
        let replySection = '';
        
        if (review.replies && review.replies.length > 0) {
            replySection = '<div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid #e2e8f0;">';
            review.replies.forEach(reply => {
                replySection += `
                    <div style="background: #e0e7ff; padding: 12px; border-radius: 8px; margin-bottom: 8px;">
                        <div style="font-weight: 600; color: var(--primary); font-size: 14px;">
                            <i class="fa-solid fa-store"></i> ${reply.seller_brand || reply.seller}
                            <span style="font-weight: 400; color: var(--text-secondary); font-size: 12px; margin-left: 8px;">${reply.created_at}</span>
                        </div>
                        <p style="color: var(--text-secondary); margin: 8px 0 0 0; font-size: 14px;">${reply.reply_text}</p>
                    </div>
                `;
            });
            replySection += '</div>';
        }
        
        let sellerReplyButton = '';
        if (isSeller) {
            sellerReplyButton = `
                <button class="btn-reply" data-review-id="${review.id}" style="margin-top: 12px; padding: 8px 16px; background: var(--primary); color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 14px;">
                    <i class="fa-solid fa-reply"></i> Reply
                </button>
                <div class="reply-form-container" data-review-id="${review.id}" style="display: none; margin-top: 12px;">
                    <textarea class="reply-textarea" rows="2" placeholder="Write your reply..." style="width: 100%; padding: 8px; border: 1px solid #e2e8f0; border-radius: 6px; margin-bottom: 8px;"></textarea>
                    <button class="btn-submit-reply" data-review-id="${review.id}" style="padding: 8px 16px; background: var(--primary); color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 14px;">Submit Reply</button>
                </div>
            `;
        }
        
        reviewCard.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
                <div>
                    <div style="font-weight: 600; color: var(--primary);">${review.user}</div>
                    <div style="color: #fbbf24; font-size: 18px; margin-top: 4px;">${stars}</div>
                </div>
                <div style="font-size: 12px; color: var(--text-secondary);">${review.created_at}</div>
            </div>
            <p style="color: var(--text-secondary); line-height: 1.6;">${review.review_text}</p>
            ${imageHtml}
            ${replySection}
            ${sellerReplyButton}
        `;
        reviewsList.appendChild(reviewCard);
    });
    
    // Initialize review form
    initReviewForm(productId);
}

// Initialize seller reply buttons
function initSellerReplyButtons() {
    document.querySelectorAll('.btn-reply').forEach(btn => {
        btn.addEventListener('click', () => {
            const reviewId = btn.dataset.reviewId;
            const replyForm = document.querySelector(`.reply-form-container[data-review-id="${reviewId}"]`);
            if (replyForm) {
                replyForm.style.display = replyForm.style.display === 'none' ? 'block' : 'none';
            }
        });
    });
    
    document.querySelectorAll('.btn-submit-reply').forEach(btn => {
        btn.addEventListener('click', async () => {
            const reviewId = btn.dataset.reviewId;
            const replyTextarea = document.querySelector(`.reply-textarea[data-review-id="${reviewId}"]`);
            const replyText = replyTextarea.value.trim();
            
            if (!replyText) {
                alert('Please enter a reply.');
                return;
            }
            
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';
            
            const result = await submitSellerReply(reviewId, replyText);
            
            if (result.success) {
                alert('Reply submitted successfully!');
                // Reload reviews to show the new reply
                const productId = new URLSearchParams(window.location.search).get('id');
                await loadProductReviews(productId);
                // Re-initialize reply buttons
                initSellerReplyButtons();
            } else {
                alert(result.error || 'Failed to submit reply. Please try again.');
            }
            
            btn.disabled = false;
            btn.innerHTML = 'Submit Reply';
        });
    });
}

// Submit seller reply
async function submitSellerReply(reviewId, replyText) {
    try {
        const response = await fetch(`${API_BASE}/reviews/${reviewId}/reply/`, {
            method: 'POST',
            headers: getRequestHeaders(),
            body: JSON.stringify({ reply_text: replyText })
        });
        if (!response.ok) throw new Error('Failed to submit reply');
        return await response.json();
    } catch (error) {
        console.error(error);
        return { success: false };
    }
}

// Initialize review form with star rating
function initReviewForm(productId) {
    const reviewForm = document.getElementById('review-form');
    const starRatingInput = document.getElementById('star-rating-input');
    const ratingInput = document.getElementById('rating-input');
    
    if (!reviewForm || !starRatingInput) return;
    
    // Star rating click handler
    starRatingInput.querySelectorAll('.star').forEach(star => {
        star.style.color = '#cbd5e1';
        star.addEventListener('click', () => {
            const rating = parseInt(star.dataset.rating);
            ratingInput.value = rating;
            
            // Update star colors
            starRatingInput.querySelectorAll('.star').forEach((s, index) => {
                if (index < rating) {
                    s.style.color = '#fbbf24';
                } else {
                    s.style.color = '#cbd5e1';
                }
            });
        });
    });
    
    // Form submission
    reviewForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const rating = parseInt(ratingInput.value);
        const reviewText = document.getElementById('review-text').value.trim();
        const reviewImage = document.getElementById('review-image').files[0];
        
        if (!rating || !reviewText) {
            alert('Please provide both rating and review text.');
            return;
        }
        
        const submitBtn = reviewForm.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';
        
        const result = await submitProductReview(productId, rating, reviewText, reviewImage);
        
        if (result.success) {
            alert('Review submitted successfully!');
            reviewForm.reset();
            ratingInput.value = '';
            starRatingInput.querySelectorAll('.star').forEach(s => s.style.color = '#cbd5e1');
            await loadProductReviews(productId); // Reload reviews
        } else {
            alert(result.error || 'Failed to submit review. Please try again.');
        }
        
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'Submit Review';
    });
}

// Page: Initialize Cart Page
async function initCartPage() {
    const itemsList = document.getElementById('cart-items-list');
    if (!itemsList) return;

    // Check authentication
    const authenticated = await isAuthenticated();
    if (!authenticated) {
        showLoginReminder();
        return;
    }
    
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
        // Delivery charge: ₹40 if order < ₹500, else free
        const deliveryCharge = itemsSubtotal < 500 ? 40 : 0;
        const grandTotal = itemsSubtotal + deliveryCharge;
        
        subtotalEl.textContent = formatPrice(itemsSubtotal);
        shippingEl.textContent = deliveryCharge === 0 ? 'Free' : `₹${formatPrice(deliveryCharge)}`;
        taxEl.textContent = '0.00';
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

    // Check authentication
    const authenticated = await isAuthenticated();
    if (!authenticated) {
        showLoginReminder();
        return;
    }
    
    const subtotalEl = document.getElementById('checkout-subtotal');
    const shippingEl = document.getElementById('checkout-shipping');
    const arrivalEl = document.getElementById('checkout-arrival');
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
    
    // Delivery charge: ₹40 if order < ₹500, else free
    const deliveryCharge = subtotalSum < 500 ? 40 : 0;
    const grandTotal = subtotalSum + deliveryCharge;
    
    // Calculate estimated arrival date (7 days from now)
    const arrivalDate = new Date();
    arrivalDate.setDate(arrivalDate.getDate() + 7);
    const arrivalDateStr = arrivalDate.toLocaleDateString('en-IN', { 
        weekday: 'short', 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    });
    
    subtotalEl.textContent = formatPrice(subtotalSum);
    shippingEl.textContent = deliveryCharge === 0 ? 'Free' : `₹${formatPrice(deliveryCharge)}`;
    arrivalEl.textContent = arrivalDateStr;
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
        
        // Cancel button HTML if order can be cancelled
        let cancelBtnHtml = '';
        if (order.can_cancel) {
            cancelBtnHtml = `
                <button class="btn-cancel-order" data-order-id="${order.id}" style="background: var(--danger); color: white; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-size: 13px; margin-top: 12px;display: inline-flex; align-items: center; gap: 6px;">
                    <i class="fa-solid fa-times"></i> Cancel Order
                </button>
            `;
        }
        
        card.innerHTML = `
            <div class="order-card-header">
                <div class="order-header-cell">
                    <span class="order-cell-label">Order Placed</span>
                    <span class="order-cell-val">${order.created_at}</span>
                </div>
                <div class="order-header-cell">
                    <span class="order-cell-label">Total Amount</span>
                    <span class="order-cell-val" style="font-weight: 700; color: var(--primary);">₹${formatPrice(order.final_amount || order.total_amount)}</span>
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
                <div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
                    <div style="font-size: 13px; color: var(--text-secondary);">
                        <span style="display: block;">Delivery Charge: ₹${formatPrice(order.delivery_charge)}</span>
                        ${order.estimated_arrival_date ? `<span style="display: block; margin-top: 4px; color: var(--success);"><i class="fa-solid fa-truck"></i> Est. Arrival: ${order.estimated_arrival_date}</span>` : ''}
                        ${order.can_cancel_until ? `<span style="display: block; margin-top: 4px; font-size: 12px;">Can cancel until: ${order.can_cancel_until}</span>` : ''}
                    </div>
                    ${cancelBtnHtml}
                </div>
            </div>
        `;
        listRoot.appendChild(card);
    });
    
    // Add cancel button event listeners
    listRoot.querySelectorAll('.btn-cancel-order').forEach(btn => {
        btn.addEventListener('click', async () => {
            const orderId = btn.dataset.orderId;
            if (!confirm('Are you sure you want to cancel this order?')) {
                return;
            }
            
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Cancelling...';
            
            try {
                const response = await fetch(`${API_BASE}/orders/${orderId}/cancel/`, {
                    method: 'POST',
                    headers: getRequestHeaders()
                });
                
                const result = await response.json();
                
                if (result.success) {
                    alert('Order cancelled successfully.');
                    await initOrdersPage(); // Reload orders
                } else {
                    alert(result.error || 'Failed to cancel order.');
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fa-solid fa-times"></i> Cancel Order';
                }
            } catch (err) {
                console.error(err);
                alert('An error occurred while cancelling the order.');
                btn.disabled = false;
                btn.innerHTML = '<i class="fa-solid fa-times"></i> Cancel Order';
            }
        });
    });
}

// Global: Set click actions for Add to Cart and view actions on listings
function initGlobalActions() {
    document.addEventListener('click', async event => {
        // Add to cart click
        const addBtn = event.target.closest('.btn-card-add');
        if (addBtn) {
            // Check authentication first
            const authenticated = await isAuthenticated();
            if (!authenticated) {
                showLoginReminder();
                return;
            }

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
