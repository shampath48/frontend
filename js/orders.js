import { apiRequest, getUser, escapeHtml } from './api.js';

if (!getUser()) window.location.href = 'login.html';

const list = document.getElementById('orders-list');

async function loadOrders() {
  try {
    const orders = await apiRequest('/orders/my');
    if (orders.length === 0) {
      list.innerHTML = '<div class="panel">You have not placed any orders yet.</div>';
      return;
    }

    list.innerHTML = orders
      .map(
        (o) => `
      <div class="panel">
        <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:0.5rem;">
          <strong>Order #${o.id}</strong>
          <span class="role-pill">${escapeHtml(o.status)}</span>
        </div>
        <p style="color:var(--muted); font-size:0.85rem; margin:0.25rem 0;">
          Placed on ${new Date(o.created_at).toLocaleString()} | Payment ID: ${escapeHtml(o.razorpay_payment_id)}
        </p>
        <ul>
          ${o.items
            .map(
              (i) =>
                `<li>${escapeHtml(i.product_name)} × ${i.quantity} — ₹${Number(i.price).toFixed(2)}</li>`
            )
            .join('')}
        </ul>
        <p style="margin-top:0.5rem;"><strong>Total Paid: ₹${Number(o.total_amount).toFixed(2)}</strong></p>
      </div>
    `
      )
      .join('');
  } catch (err) {
    list.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
  }
}

loadOrders();