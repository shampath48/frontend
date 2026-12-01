import { apiRequest, getUser, logout, escapeHtml } from './api.js';

export async function renderNavbar() {
  const nav = document.getElementById('navbar');
  if (!nav) return;

  const user = getUser();
  const isStaff = user && (user.role === 'admin' || user.role === 'sales_person');

  nav.innerHTML = `
    <a href="index.html" class="brand">ShopSphere</a>
    <div class="nav-links">
      <a href="index.html">Products</a>
      ${user ? `<a href="wishlist.html">Wishlist</a>` : ''}
      ${user ? `<a href="cart.html">Cart <span id="cart-count" class="badge">0</span></a>` : ''}
      ${user ? `<a href="orders.html">My Orders</a>` : ''}
      ${isStaff ? `<a href="dashboard.html">${user.role === 'admin' ? 'Admin Dashboard' : 'Add Product / Seller Hub'}</a>` : ''}
      ${
        user
          ? `<span class="role-pill">${escapeHtml(user.role.replace('_', ' '))}</span>
             <span>Hi, ${escapeHtml(user.name)}</span>
             <button id="logout-btn" class="btn btn-outline">Logout</button>`
          : `<a href="login.html" class="btn">Login / Register</a>`
      }
    </div>
  `;

  if (user) {
    document.getElementById('logout-btn').addEventListener('click', logout);
    updateCartBadge();
  }
}

export async function updateCartBadge() {
  const badge = document.getElementById('cart-count');
  if (!badge) return;
  try {
    const cart = await apiRequest('/cart');
    badge.textContent = cart.totalCount || 0;
  } catch {
    badge.textContent = 0;
  }
}

renderNavbar();