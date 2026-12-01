import { apiRequest, getUser, escapeHtml } from './api.js';
import { updateCartBadge } from './auth-nav.js';

if (!getUser()) window.location.href = 'login.html';

const grid = document.getElementById('wishlist-grid');
const msg = document.getElementById('wish-msg');

async function loadWishlist() {
  try {
    const items = await apiRequest('/wishlist');
    if (items.length === 0) {
      grid.innerHTML = '<p>Your wishlist is empty.</p>';
      return;
    }

    grid.innerHTML = items
      .map(
        (p) => `
      <article class="card">
        <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" />
        <div class="card-body">
          <span class="card-category">${escapeHtml(p.category)}</span>
          <h3 class="card-title">${escapeHtml(p.name)}</h3>
          <p class="card-price">₹${Number(p.price).toFixed(2)}</p>
          <div class="card-actions">
            <button class="btn move-cart-btn" data-id="${p.id}">Add to Cart</button>
            <button class="btn btn-danger remove-wish-btn" data-id="${p.id}">Remove</button>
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
  const moveBtn = e.target.closest('.move-cart-btn');
  const removeBtn = e.target.closest('.remove-wish-btn');

  try {
    if (moveBtn) {
      await apiRequest('/cart', {
        method: 'POST',
        body: JSON.stringify({ productId: Number(moveBtn.dataset.id), quantity: 1 }),
      });
      await updateCartBadge();
      msg.innerHTML = '<div class="alert alert-success">Added to cart!</div>';
    } else if (removeBtn) {
      await apiRequest(`/wishlist/${removeBtn.dataset.id}`, { method: 'DELETE' });
      loadWishlist();
    }
  } catch (err) {
    msg.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
  }
});

loadWishlist();