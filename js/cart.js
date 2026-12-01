import { apiRequest, getUser, escapeHtml } from './api.js';
import { updateCartBadge } from './auth-nav.js';

if (!getUser()) window.location.href = 'login.html';

const container = document.getElementById('cart-container');
const msgBox = document.getElementById('cart-msg');

async function loadCart() {
  try {
    const cart = await apiRequest('/cart');
    if (cart.items.length === 0) {
      container.innerHTML = '<p style="margin-top:1rem;">Your cart is empty. <a href="index.html">Browse products</a>.</p>';
      return;
    }

    container.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Price</th>
              <th>Quantity</th>
              <th>Subtotal</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${cart.items
              .map(
                (item) => `
              <tr>
                <td>${escapeHtml(item.name)}</td>
                <td>₹${Number(item.price).toFixed(2)}</td>
                <td>
                  <button class="btn btn-outline qty-btn" data-id="${item.product_id}" data-qty="${item.quantity - 1}">-</button>
                  <span style="margin:0 0.5rem;">${item.quantity}</span>
                  <button class="btn btn-outline qty-btn" data-id="${item.product_id}" data-qty="${item.quantity + 1}" ${item.quantity >= item.stock ? 'disabled' : ''}>+</button>
                </td>
                <td>₹${(Number(item.price) * item.quantity).toFixed(2)}</td>
                <td>
                  <button class="btn btn-danger remove-btn" data-id="${item.product_id}">Remove</button>
                </td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
      <div style="margin-top:1.5rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
        <h3>Total: ₹${Number(cart.totalAmount).toFixed(2)}</h3>
        <button id="checkout-btn" class="btn">Pay with Razorpay (Test Mode)</button>
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<p class="alert alert-error">${escapeHtml(err.message)}</p>`;
  }
}

container.addEventListener('click', async (e) => {
  const qtyBtn = e.target.closest('.qty-btn');
  const removeBtn = e.target.closest('.remove-btn');
  const checkoutBtn = e.target.closest('#checkout-btn');

  try {
    if (qtyBtn) {
      await apiRequest(`/cart/${qtyBtn.dataset.id}`, {
        method: 'PUT',
        body: JSON.stringify({ quantity: Number(qtyBtn.dataset.qty) }),
      });
      await loadCart();
      await updateCartBadge();
    } else if (removeBtn) {
      await apiRequest(`/cart/${removeBtn.dataset.id}`, { method: 'DELETE' });
      await loadCart();
      await updateCartBadge();
    } else if (checkoutBtn) {
      startRazorpayCheckout(checkoutBtn);
    }
  } catch (err) {
    msgBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
  }
});

async function startRazorpayCheckout(checkoutBtn) {
  checkoutBtn.disabled = true;
  checkoutBtn.textContent = 'Starting Checkout...';

  try {
    const orderData = await apiRequest('/orders/create-razorpay-order', { method: 'POST' });
    const user = getUser();

    const options = {
      key: orderData.keyId,
      amount: orderData.amount,
      currency: orderData.currency,
      name: 'ShopSphere',
      description: 'Order Checkout (Test Mode)',
      order_id: orderData.orderId,
      prefill: { name: user.name, email: user.email },
      modal: {
        ondismiss: function () {
          checkoutBtn.disabled = false;
          checkoutBtn.textContent = 'Pay with Razorpay (Test Mode)';
        },
      },
      handler: async function (response) {
        try {
          await apiRequest('/orders/verify-payment', {
            method: 'POST',
            body: JSON.stringify(response),
          });
          alert('Payment verified! Your order has been placed.');
          window.location.href = 'orders.html';
        } catch (err) {
          msgBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
          checkoutBtn.disabled = false;
          checkoutBtn.textContent = 'Pay with Razorpay (Test Mode)';
        }
      },
    };

    const rzp = new Razorpay(options);
    rzp.on('payment.failed', function (response) {
      msgBox.innerHTML = `<div class="alert alert-error">Payment failed: ${escapeHtml(response.error.description)}</div>`;
      checkoutBtn.disabled = false;
      checkoutBtn.textContent = 'Pay with Razorpay (Test Mode)';
    });
    rzp.open();
  } catch (err) {
    msgBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    checkoutBtn.disabled = false;
    checkoutBtn.textContent = 'Pay with Razorpay (Test Mode)';
  }
}

loadCart();
