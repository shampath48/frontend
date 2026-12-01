import { apiRequest, getUser, escapeHtml } from './api.js';
import { updateCartBadge } from './auth-nav.js';

const grid = document.getElementById('products-grid');
const filterForm = document.getElementById('filter-form');
const statusMsg = document.getElementById('status-msg');

function showMessage(text, type = 'success') {
  statusMsg.innerHTML = `<div class="alert alert-${type}">${escapeHtml(text)}</div>`;
  setTimeout(() => (statusMsg.innerHTML = ''), 3000);
}

async function loadProducts() {
  const params = new URLSearchParams();
  const keyword = document.getElementById('keyword').value.trim();
  const category = document.getElementById('category').value;
  const minPrice = document.getElementById('minPrice').value;
  const maxPrice = document.getElementById('maxPrice').value;

  if (keyword) params.append('keyword', keyword);
  if (category) params.append('category', category);
  if (minPrice) params.append('minPrice', minPrice);
  if (maxPrice) params.append('maxPrice', maxPrice);

  try {
    grid.innerHTML = '<p>Loading products...</p>';
    const products = await apiRequest(`/products?${params.toString()}`);

    if (products.length === 0) {
      grid.innerHTML = '<p>No products found matching your criteria.</p>';
      return;
    }

    grid.innerHTML = products
      .map(
        (p) => `
      <article class="card">
        <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" />
        <div class="card-body">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
            <span class="card-category">${escapeHtml(p.category)}</span>
            <span class="stock-tag ${p.stock <= 0 ? 'out-of-stock' : ''}">
              ${p.stock > 0 ? `In stock: ${p.stock}` : 'Out of stock'}
            </span>
          </div>
          <h3 class="card-title">${escapeHtml(p.name)}</h3>
          <p class="card-desc">${escapeHtml(p.description)}</p>
          <p style="font-size:0.8rem; color:var(--muted);">Seller: ${escapeHtml(p.seller_name || 'ShopSphere')}</p>
          <p class="card-price">₹${Number(p.price).toFixed(2)}</p>
          <div class="card-actions">
            <button class="btn add-cart-btn" data-id="${p.id}" ${p.stock <= 0 ? 'disabled' : ''}>
              ${p.stock > 0 ? 'Add to Cart' : 'Sold Out'}
            </button>
            <button class="btn btn-outline add-wish-btn" data-id="${p.id}">♡ Wishlist</button>
          </div>
        </div>
      </article>
    `
      )
      .join('');
  } catch (err) {
    grid.innerHTML = `<p class="alert alert-error">${escapeHtml(err.message)}</p>`;
  }
}

grid.addEventListener('click', async (e) => {
  const cartBtn = e.target.closest('.add-cart-btn');
  const wishBtn = e.target.closest('.add-wish-btn');
  if (!cartBtn && !wishBtn) return;

  if (!getUser()) {
    window.location.href = 'login.html';
    return;
  }

  try {
    if (cartBtn) {
      await apiRequest('/cart', {
        method: 'POST',
        body: JSON.stringify({ productId: Number(cartBtn.dataset.id), quantity: 1 }),
      });
      await updateCartBadge();
      showMessage('Product added to cart!');
    } else if (wishBtn) {
      await apiRequest('/wishlist', {
        method: 'POST',
        body: JSON.stringify({ productId: Number(wishBtn.dataset.id) }),
      });
      showMessage('Added to wishlist!');
    }
  } catch (err) {
    showMessage(err.message, 'error');
  }
});

filterForm.addEventListener('submit', (e) => {
  e.preventDefault();
  loadProducts();
});

document.getElementById('reset-filters').addEventListener('click', () => {
  filterForm.reset();
  loadProducts();
});

loadProducts();
