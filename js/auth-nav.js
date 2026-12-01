import { apiRequest, getUser, getToken, logout, escapeHtml } from './api.js';

function drawNavbar(user) {
  const nav = document.getElementById('navbar');
  if (!nav) return;

  const isAdmin = user && user.role === 'admin';
  const isSales = user && user.role === 'sales_person';
  const isStaff = isAdmin || isSales;

  nav.innerHTML = `
    <a href="index.html" class="brand">ShopSphere</a>
    <div class="nav-links">
      <a href="index.html">Products</a>
      ${user ? `<a href="wishlist.html">Wishlist</a>` : ''}
      ${user ? `<a href="cart.html">Cart <span id="cart-count" class="badge">0</span></a>` : ''}
      ${user ? `<a href="orders.html">My Orders</a>` : ''}
      ${isStaff ? `<a href="dashboard.html#add-product">Add Product</a>` : ''}
      ${isAdmin ? `<a href="dashboard.html">Admin Dashboard</a>` : ''}
      ${isSales ? `<a href="dashboard.html">Seller Dashboard</a>` : ''}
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

export async function renderNavbar() {
  let user = getUser();
  drawNavbar(user);

  // Sync user role/profile with backend so role changes made by Admin reflect immediately
  if (getToken()) {
    try {
      const freshUser = await apiRequest('/auth/me');
      const changed =
        !user ||
        user.role !== freshUser.role ||
        user.name !== freshUser.name ||
        user.email !== freshUser.email;
      localStorage.setItem('user', JSON.stringify(freshUser));
      if (changed) {
        drawNavbar(freshUser);
      }
    } catch {
      if (!getToken()) {
        drawNavbar(null);
      }
    }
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
