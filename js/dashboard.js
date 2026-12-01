import { apiRequest, getUser, escapeHtml } from './api.js';

const user = getUser();
if (!user || (user.role !== 'admin' && user.role !== 'sales_person')) {
  window.location.href = 'index.html';
}

const msgBox = document.getElementById('dash-msg');
const productForm = document.getElementById('product-form');
const editIdInput = document.getElementById('edit-product-id');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const saveProductBtn = document.getElementById('save-product-btn');
const formTitle = document.getElementById('product-form-title');

const isAdmin = user?.role === 'admin';
document.getElementById('dash-title').textContent = isAdmin
  ? 'Admin Dashboard'
  : 'Sales Person Dashboard';
document.getElementById('dash-subtitle').textContent = isAdmin
  ? 'Full control: manage all products, platform orders, sales stats, and user roles.'
  : 'Seller control: add, edit, or delete your own products and track orders containing them.';
document.getElementById('manage-products-title').textContent = isAdmin
  ? 'Manage All Platform Products'
  : 'Manage My Products';
document.getElementById('sales-orders-title').textContent = isAdmin
  ? 'Orders Containing Products I Listed'
  : 'Orders Containing My Products';

function showMsg(text, type = 'success') {
  msgBox.innerHTML = `<div class="alert alert-${type}">${escapeHtml(text)}</div>`;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

let cachedProducts = [];
let cachedSalesOrders = [];

function renderSellerStats() {
  if (isAdmin) return;
  const statsSection = document.getElementById('stats-section');
  statsSection.classList.remove('hidden');

  const activeItems = cachedSalesOrders.filter((r) => r.status !== 'cancelled');
  const unitsSold = activeItems.reduce((sum, r) => sum + Number(r.quantity), 0);
  const revenue = activeItems.reduce(
    (sum, r) => sum + Number(r.price_at_purchase) * Number(r.quantity),
    0
  );
  const distinctOrders = new Set(cachedSalesOrders.map((r) => r.order_id)).size;

  document.getElementById('stats-grid').innerHTML = `
    <div class="stat-card"><div>My Revenue</div><div class="stat-value">₹${revenue.toFixed(2)}</div></div>
    <div class="stat-card"><div>Orders Received</div><div class="stat-value">${distinctOrders}</div></div>
    <div class="stat-card"><div>Units Sold</div><div class="stat-value">${unitsSold}</div></div>
    <div class="stat-card"><div>My Listed Products</div><div class="stat-value">${cachedProducts.length}</div></div>
  `;
}

async function loadManageProducts() {
  try {
    cachedProducts = await apiRequest('/products/manage');
    const container = document.getElementById('manage-products-table');
    if (cachedProducts.length === 0) {
      container.innerHTML = '<p>No products yet.</p>';
      renderSellerStats();
      return;
    }

    container.innerHTML = `
      <table>
        <thead>
          <tr><th>Image</th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Seller</th><th>Actions</th></tr>
        </thead>
        <tbody>
          ${cachedProducts
            .map(
              (p) => `
            <tr>
              <td><img src="${escapeHtml(p.image_url)}" width="48" height="48" style="object-fit:cover;border-radius:4px;" /></td>
              <td>${escapeHtml(p.name)}</td>
              <td>${escapeHtml(p.category)}</td>
              <td>₹${Number(p.price).toFixed(2)}</td>
              <td>${p.stock}</td>
              <td>${escapeHtml(p.seller_name || 'N/A')}</td>
              <td>
                <button class="btn btn-outline edit-prod-btn" data-id="${p.id}">Edit</button>
                <button class="btn btn-danger del-prod-btn" data-id="${p.id}">Delete</button>
              </td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    `;
    renderSellerStats();
  } catch (err) {
    showMsg(err.message, 'error');
  }
}

async function loadSalesOrders() {
  try {
    cachedSalesOrders = await apiRequest('/orders/sales');
    const container = document.getElementById('sales-orders-table');
    if (cachedSalesOrders.length === 0) {
      container.innerHTML = '<p>No orders for your products yet.</p>';
      renderSellerStats();
      return;
    }

    container.innerHTML = `
      <table>
        <thead>
          <tr><th>Order #</th><th>Date</th><th>Product</th><th>Qty</th><th>Line Total</th><th>Buyer</th><th>Status</th></tr>
        </thead>
        <tbody>
          ${cachedSalesOrders
            .map(
              (r) => `
            <tr>
              <td>#${r.order_id}</td>
              <td>${new Date(r.created_at).toLocaleDateString()}</td>
              <td>${escapeHtml(r.product_name)}</td>
              <td>${r.quantity}</td>
              <td>₹${(Number(r.price_at_purchase) * Number(r.quantity)).toFixed(2)}</td>
              <td>${escapeHtml(r.buyer_name || 'Guest')}</td>
              <td><span class="role-pill">${escapeHtml(r.status)}</span></td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    `;
    renderSellerStats();
  } catch (err) {
    showMsg(err.message, 'error');
  }
}

async function loadAdminSections() {
  if (!isAdmin) return;

  document.getElementById('stats-section').classList.remove('hidden');
  document.getElementById('admin-orders-section').classList.remove('hidden');
  document.getElementById('admin-users-section').classList.remove('hidden');

  try {
    const { orders, stats } = await apiRequest('/orders/admin/all');
    document.getElementById('stats-grid').innerHTML = `
      <div class="stat-card"><div>Total Revenue</div><div class="stat-value">₹${Number(stats.total_revenue).toFixed(2)}</div></div>
      <div class="stat-card"><div>Total Orders</div><div class="stat-value">${stats.total_orders}</div></div>
      <div class="stat-card"><div>Total Products</div><div class="stat-value">${stats.total_products}</div></div>
      <div class="stat-card"><div>Total Users</div><div class="stat-value">${stats.total_users}</div></div>
    `;

    document.getElementById('admin-orders-table').innerHTML = orders.length
      ? `<table>
          <thead><tr><th>ID</th><th>Date</th><th>Buyer</th><th>Items</th><th>Total</th><th>Status</th><th>Update</th></tr></thead>
          <tbody>
            ${orders
              .map((o) => {
                const itemsHtml = Array.isArray(o.items) && o.items.length
                  ? o.items
                      .map((i) => `${escapeHtml(i.product_name)} × ${i.quantity}`)
                      .join('<br />')
                  : '—';
                return `
              <tr>
                <td>#${o.id}</td>
                <td>${new Date(o.created_at).toLocaleDateString()}</td>
                <td>${escapeHtml(o.buyer_name || 'N/A')}<br /><small style="color:var(--muted);">${escapeHtml(o.buyer_email || '')}</small></td>
                <td>${itemsHtml}</td>
                <td>₹${Number(o.total_amount).toFixed(2)}</td>
                <td>
                  <select id="status-${o.id}">
                    ${['paid', 'processing', 'shipped', 'delivered', 'cancelled']
                      .map((s) => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`)
                      .join('')}
                  </select>
                </td>
                <td><button class="btn update-order-btn" data-id="${o.id}">Save</button></td>
              </tr>
            `;
              })
              .join('')}
          </tbody>
        </table>`
      : '<p>No orders placed yet.</p>';

    const users = await apiRequest('/users');
    document.getElementById('admin-users-table').innerHTML = `
      <table>
        <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Update</th></tr></thead>
        <tbody>
          ${users
            .map((u) => {
              const isSelf = u.id === user.id;
              return `
            <tr>
              <td>${u.id}</td>
              <td>${escapeHtml(u.name)} ${isSelf ? '<small>(You)</small>' : ''}</td>
              <td>${escapeHtml(u.email)}</td>
              <td>
                <select id="role-${u.id}" ${isSelf ? 'disabled' : ''}>
                  ${['user', 'sales_person', 'admin']
                    .map((r) => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${r}</option>`)
                    .join('')}
                </select>
              </td>
              <td>
                ${
                  isSelf
                    ? '<small style="color:var(--muted);">Own account</small>'
                    : `<button class="btn update-role-btn" data-id="${u.id}">Save Role</button>`
                }
              </td>
            </tr>
          `;
            })
            .join('')}
        </tbody>
      </table>
    `;
  } catch (err) {
    showMsg(err.message, 'error');
  }
}

productForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const editId = editIdInput.value;
  const imageFile = document.getElementById('p-image').files[0];

  if (!editId && !imageFile) {
    showMsg('Please select a product image to upload', 'error');
    return;
  }

  const formData = new FormData();
  formData.append('name', document.getElementById('p-name').value);
  formData.append('category', document.getElementById('p-category').value);
  formData.append('price', document.getElementById('p-price').value);
  formData.append('stock', document.getElementById('p-stock').value);
  formData.append('description', document.getElementById('p-desc').value);
  if (imageFile) formData.append('image', imageFile);

  saveProductBtn.disabled = true;
  saveProductBtn.textContent = editId ? 'Updating...' : 'Uploading & Saving...';

  try {
    if (editId) {
      await apiRequest(`/products/${editId}`, { method: 'PUT', body: formData });
      showMsg('Product updated!');
    } else {
      await apiRequest('/products', { method: 'POST', body: formData });
      showMsg('Product created and uploaded to Cloudinary!');
    }
    resetProductForm();
    await loadManageProducts();
    await loadAdminSections();
  } catch (err) {
    showMsg(err.message, 'error');
  } finally {
    saveProductBtn.disabled = false;
    saveProductBtn.textContent = 'Save Product';
  }
});

function resetProductForm() {
  productForm.reset();
  editIdInput.value = '';
  formTitle.textContent = 'Add New Product';
  cancelEditBtn.classList.add('hidden');
}

cancelEditBtn.addEventListener('click', resetProductForm);

document.addEventListener('click', async (e) => {
  const editBtn = e.target.closest('.edit-prod-btn');
  const delBtn = e.target.closest('.del-prod-btn');
  const orderBtn = e.target.closest('.update-order-btn');
  const roleBtn = e.target.closest('.update-role-btn');

  try {
    if (editBtn) {
      const prod = cachedProducts.find((p) => p.id === Number(editBtn.dataset.id));
      if (!prod) return;
      editIdInput.value = prod.id;
      document.getElementById('p-name').value = prod.name;
      document.getElementById('p-category').value = prod.category;
      document.getElementById('p-price').value = prod.price;
      document.getElementById('p-stock').value = prod.stock;
      document.getElementById('p-desc').value = prod.description || '';
      formTitle.textContent = `Edit Product #${prod.id}`;
      cancelEditBtn.classList.remove('hidden');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (delBtn) {
      if (!confirm('Delete this product?')) return;
      await apiRequest(`/products/${delBtn.dataset.id}`, { method: 'DELETE' });
      showMsg('Product deleted.');
      await loadManageProducts();
      await loadAdminSections();
    } else if (orderBtn) {
      const status = document.getElementById(`status-${orderBtn.dataset.id}`).value;
      await apiRequest(`/orders/${orderBtn.dataset.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showMsg('Order status updated!');
      await loadSalesOrders();
      await loadAdminSections();
    } else if (roleBtn) {
      const role = document.getElementById(`role-${roleBtn.dataset.id}`).value;
      await apiRequest(`/users/${roleBtn.dataset.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      showMsg('User role updated!');
      await loadAdminSections();
    }
  } catch (err) {
    showMsg(err.message, 'error');
  }
});

loadManageProducts();
loadSalesOrders();
loadAdminSections();
