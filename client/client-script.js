const API_BASE = window.location.origin + '/api';
let clientData = null;
let currentCart = [];
let selectedRestaurantId = null;
let addresses = [];

document.addEventListener('DOMContentLoaded', async () => {
    const clientId = localStorage.getItem('clientId');
    const clientName = localStorage.getItem('clientName');
    
    const isDashboard = window.location.pathname.includes('dashboard.html') || 
                        window.location.pathname.includes('client-dashboard.html');
    
    if (!clientId && isDashboard) {
        window.location.href = '/';
        return;
    }
    
    if (clientId && !isDashboard && !window.location.pathname.includes('client-index.html')) {
        window.location.href = '/dashboard.html';
        return;
    }
    
    if (clientId && isDashboard) {
        document.getElementById('clientName').textContent = clientName;
        await loadClientData();
        await loadRestaurants();
        await loadAddresses();
        await loadCurrentOrders();
        setupEventListeners();
    }
});

function setupEventListeners() {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.clear();
            window.location.href = '/';
        });
    }
    
    const closeCartBtn = document.getElementById('closeCartBtn');
    if (closeCartBtn) {
        closeCartBtn.addEventListener('click', closeCart);
    }
    
    const cartOverlay = document.getElementById('cartOverlay');
    if (cartOverlay) {
        cartOverlay.addEventListener('click', closeCart);
    }
    
    const checkoutBtn = document.getElementById('checkoutBtn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', checkout);
    }
    
    const saveAddressBtn = document.getElementById('saveAddressBtn');
    if (saveAddressBtn) {
        saveAddressBtn.addEventListener('click', addAddress);
    }
    
    setInterval(() => {
        const currentTab = document.querySelector('#current-orders-tab');
        if (currentTab && currentTab.classList.contains('active')) {
            loadCurrentOrders();
        }
    }, 10000);
}

async function loadClientData() {
    const clientId = localStorage.getItem('clientId');
    try {
        const response = await fetch(`${API_BASE}/clients/${clientId}`);
        if (response.ok) {
            clientData = await response.json();
            const profileLogin = document.getElementById('profileLogin');
            const profileName = document.getElementById('profileName');
            const profilePhone = document.getElementById('profilePhone');
            const profileEmail = document.getElementById('profileEmail');
            
            if (profileLogin) profileLogin.value = clientData.user_login || '';
            if (profileName) profileName.value = clientData.user_fname || '';
            if (profilePhone) profilePhone.value = clientData.user_phone_number || '';
            if (profileEmail) profileEmail.value = clientData.user_email || '';
        }
    } catch (error) {
        console.error('Ошибка загрузки данных клиента:', error);
    }
}

async function loadRestaurants() {
    try {
        const response = await fetch(`${API_BASE}/restaurants`);
        const restaurants = await response.json();
        
        const container = document.getElementById('restaurantsList');
        if (!container) return;
        
        if (restaurants.length === 0) {
            container.innerHTML = `<div class="empty-state"><i class="bi bi-shop"></i><p>Нет доступных ресторанов</p></div>`;
            return;
        }
        
        container.innerHTML = restaurants.map(restaurant => `
            <div class="col-md-4 mb-4">
                <div class="card restaurant-card" onclick="showRestaurantMenu(${restaurant.restaurant_id}, '${restaurant.restaurant_name.replace(/'/g, "\\'")}')">
                    <div class="restaurant-header text-center">
                        <i class="bi bi-shop" style="font-size: 40px;"></i>
                        <h5 class="mt-2">${escapeHtml(restaurant.restaurant_name)}</h5>
                    </div>
                    <div class="card-body">
                        <p class="card-text small text-muted">
                            <i class="bi bi-telephone"></i> ${formatPhone(restaurant.restaurant_phone_number)}<br>
                            <i class="bi bi-clock"></i> ${restaurant.restaurant_opening_hours} - ${restaurant.restaurant_closing_hours}
                        </p>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Ошибка загрузки ресторанов:', error);
        const container = document.getElementById('restaurantsList');
        if (container) {
            container.innerHTML = `<div class="col-12 text-center text-danger">Ошибка загрузки ресторанов</div>`;
        }
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

window.showRestaurantMenu = async function(restaurantId, restaurantName) {
    selectedRestaurantId = restaurantId;
    const menuRestaurantName = document.getElementById('menuRestaurantName');
    if (menuRestaurantName) menuRestaurantName.textContent = restaurantName;
    
    try {
        const response = await fetch(`${API_BASE}/restaurants/${restaurantId}/menu`);
        const dishes = await response.json();
        
        const container = document.getElementById('menuList');
        if (!container) return;
        
        if (dishes.length === 0) {
            container.innerHTML = '<div class="text-center text-muted">Меню пусто</div>';
        } else {
            container.innerHTML = `
                <div class="row">
                    ${dishes.map(dish => `
                        <div class="col-md-6 mb-3">
                            <div class="dish-item d-flex justify-content-between align-items-start">
                                <div class="flex-grow-1">
                                    <h6 class="mb-1">${escapeHtml(dish.dish_name)}</h6>
                                    <p class="small text-muted mb-1">${escapeHtml(dish.dish_content)}</p>
                                    <span class="badge bg-secondary">${escapeHtml(dish.dish_type)}</span>
                                    <span class="badge bg-info ms-1">${escapeHtml(dish.dish_nationality)}</span>
                                    <div class="mt-2">
                                        <strong>${dish.dish_price} ₽</strong>
                                        <small class="text-muted ms-2">⏱ ${dish.dish_cooking_time}</small>
                                    </div>
                                </div>
                                <div class="ms-3">
                                    <div class="d-flex align-items-center">
                                        <div class="quantity-btn me-2" onclick="updateCart(${dish.dish_id}, '${escapeHtml(dish.dish_name)}', ${dish.dish_price}, ${restaurantId}, -1)">
                                            <i class="bi bi-dash"></i>
                                        </div>
                                        <span id="cartCount_${dish.dish_id}" class="fw-bold">${getCartItemCount(dish.dish_id)}</span>
                                        <div class="quantity-btn ms-2" onclick="updateCart(${dish.dish_id}, '${escapeHtml(dish.dish_name)}', ${dish.dish_price}, ${restaurantId}, 1)">
                                            <i class="bi bi-plus"></i>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
                <hr>
                <div class="text-center">
                    <button class="btn btn-gradient" data-bs-dismiss="modal" onclick="openCart()">
                        <i class="bi bi-cart-fill"></i> Перейти в корзину (${getCartTotalCount()})
                    </button>
                </div>
            `;
        }
        
        const modal = new bootstrap.Modal(document.getElementById('restaurantMenuModal'));
        modal.show();
    } catch (error) {
        console.error('Ошибка загрузки меню:', error);
    }
};

function getCartItemCount(dishId) {
    const item = currentCart.find(i => i.dish_id === dishId);
    return item ? item.count : 0;
}

function getCartTotalCount() {
    return currentCart.reduce((sum, item) => sum + item.count, 0);
}

window.updateCart = function(dishId, dishName, price, restaurantId, delta) {
    const existingIndex = currentCart.findIndex(i => i.dish_id === dishId);
    
    if (existingIndex >= 0) {
        const newCount = currentCart[existingIndex].count + delta;
        if (newCount <= 0) {
            currentCart.splice(existingIndex, 1);
        } else {
            currentCart[existingIndex].count = newCount;
        }
    } else if (delta > 0) {
        currentCart.push({ 
            dish_id: dishId, 
            dish_name: dishName, 
            price: price, 
            count: 1,
            restaurant_id: restaurantId
        });
    }
    
    const countSpan = document.getElementById(`cartCount_${dishId}`);
    if (countSpan) {
        countSpan.textContent = getCartItemCount(dishId);
    }
    
    const menuModal = document.getElementById('restaurantMenuModal');
    if (menuModal && menuModal.classList.contains('show')) {
        const cartBtn = menuModal.querySelector('.btn-gradient');
        if (cartBtn) {
            cartBtn.innerHTML = `<i class="bi bi-cart-fill"></i> Перейти в корзину (${getCartTotalCount()})`;
        }
    }
    
    updateCartSidebar();
};

async function updateCartSidebar() {
    const cartBody = document.getElementById('cartBody');
    const cartFooter = document.getElementById('cartFooter');
    
    if (!cartBody) return;
    
    if (currentCart.length === 0) {
        cartBody.innerHTML = `
            <div class="text-center text-muted">
                <i class="bi bi-basket" style="font-size: 50px;"></i>
                <p>Корзина пуста</p>
            </div>
        `;
        if (cartFooter) cartFooter.style.display = 'none';
        return;
    }
    
    const uniqueRestaurantIds = [...new Set(currentCart.map(item => item.restaurant_id))];
    const restaurantNames = {};
    
    for (const restaurantId of uniqueRestaurantIds) {
        try {
            const response = await fetch(`${API_BASE}/restaurants/${restaurantId}`);
            if (response.ok) {
                const restaurant = await response.json();
                restaurantNames[restaurantId] = restaurant.restaurant_name;
            } else {
                restaurantNames[restaurantId] = `Ресторан #${restaurantId}`;
            }
        } catch (error) {
            restaurantNames[restaurantId] = `Ресторан #${restaurantId}`;
        }
    }
    
    const groupedByRestaurant = {};
    for (const item of currentCart) {
        if (!groupedByRestaurant[item.restaurant_id]) {
            groupedByRestaurant[item.restaurant_id] = [];
        }
        groupedByRestaurant[item.restaurant_id].push(item);
    }
    
    let html = '';
    for (const [restaurantId, items] of Object.entries(groupedByRestaurant)) {
        const restaurantName = restaurantNames[restaurantId] || `Ресторан #${restaurantId}`;
        html += `<div class="mb-2"><strong class="text-primary-custom">${escapeHtml(restaurantName)}</strong><hr class="my-1"></div>`;
        
        items.forEach((item, idx) => {
            const originalIndex = currentCart.findIndex(i => i.dish_id === item.dish_id && i.restaurant_id === item.restaurant_id);
            html += `
                <div class="d-flex justify-content-between align-items-center mb-2">
                    <div>
                        <strong>${escapeHtml(item.dish_name)}</strong>
                        <div class="small">${item.price} ₽ × ${item.count}</div>
                    </div>
                    <div class="d-flex align-items-center">
                        <div class="quantity-btn me-2" onclick="updateCart(${item.dish_id}, '${escapeHtml(item.dish_name)}', ${item.price}, ${item.restaurant_id}, -1)">
                            <i class="bi bi-dash"></i>
                        </div>
                        <span class="mx-2">${item.count}</span>
                        <div class="quantity-btn ms-2" onclick="updateCart(${item.dish_id}, '${escapeHtml(item.dish_name)}', ${item.price}, ${item.restaurant_id}, 1)">
                            <i class="bi bi-plus"></i>
                        </div>
                        <button class="btn btn-sm btn-link text-danger ms-2" onclick="removeCartItem(${originalIndex})">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        });
    }
    
    cartBody.innerHTML = html;
    
    const total = currentCart.reduce((sum, item) => sum + (item.price * item.count), 0);
    const cartTotal = document.getElementById('cartTotal');
    if (cartTotal) cartTotal.textContent = `${total} ₽`;
    
    updateAddressSelect();
    
    if (cartFooter) cartFooter.style.display = 'block';
}

window.removeCartItem = function(index) {
    currentCart.splice(index, 1);
    updateCartSidebar();
    
    // Обновляем меню если открыто
    const menuModal = document.getElementById('restaurantMenuModal');
    if (menuModal && menuModal.classList.contains('show')) {
        currentCart.forEach(item => {
            const countSpan = document.getElementById(`cartCount_${item.dish_id}`);
            if (countSpan) countSpan.textContent = item.count;
        });
        const cartBtn = menuModal.querySelector('.btn-gradient');
        if (cartBtn) cartBtn.innerHTML = `<i class="bi bi-cart-fill"></i> Перейти в корзину (${getCartTotalCount()})`;
    }
};

window.openCart = function() {
    updateCartSidebar();
    const cartSidebar = document.getElementById('cartSidebar');
    const cartOverlay = document.getElementById('cartOverlay');
    if (cartSidebar) cartSidebar.classList.add('open');
    if (cartOverlay) cartOverlay.classList.add('show');
};

function closeCart() {
    const cartSidebar = document.getElementById('cartSidebar');
    const cartOverlay = document.getElementById('cartOverlay');
    if (cartSidebar) cartSidebar.classList.remove('open');
    if (cartOverlay) cartOverlay.classList.remove('show');
}

async function loadAddresses() {
    const clientId = localStorage.getItem('clientId');
    try {
        const response = await fetch(`${API_BASE}/clients/${clientId}/addresses`);
        if (response.ok) {
            addresses = await response.json();
            displayAddresses();
        }
    } catch (error) {
        console.error('Ошибка загрузки адресов:', error);
    }
}

function displayAddresses() {
    const container = document.getElementById('addressesList');
    if (!container) return;
    
    if (addresses.length === 0) {
        container.innerHTML = '<p class="text-muted">Нет сохраненных адресов</p>';
        return;
    }
    
    container.innerHTML = addresses.map(addr => `
        <div class="address-card" onclick="selectAddress(${addr.address_id})">
            <div class="d-flex justify-content-between">
                <div>
                    <strong>${escapeHtml(addr.address_town)}, ул. ${escapeHtml(addr.address_street)}, д. ${escapeHtml(addr.address_house)}</strong>
                    ${addr.address_apartment ? `<br><small>кв. ${addr.address_apartment}</small>` : ''}
                    ${addr.address_description ? `<br><small class="text-muted">${escapeHtml(addr.address_description)}</small>` : ''}
                </div>
                <button class="btn btn-sm btn-link text-danger" onclick="event.stopPropagation(); deleteAddress(${addr.address_id})">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function updateAddressSelect() {
    const select = document.getElementById('cartAddressSelect');
    if (!select) return;
    
    if (addresses.length === 0) {
        select.innerHTML = '<option value="">Нет адресов, добавьте в профиле...</option>';
    } else {
        select.innerHTML = '<option value="">Выберите адрес...</option>' + 
            addresses.map(addr => `
                <option value="${addr.address_id}">${escapeHtml(addr.address_town)}, ул. ${escapeHtml(addr.address_street)}, д. ${escapeHtml(addr.address_house)}${addr.address_apartment ? `, кв. ${addr.address_apartment}` : ''}</option>
            `).join('');
    }
}

async function addAddress() {
    const clientId = localStorage.getItem('clientId');
    const addressData = {
        city: document.getElementById('addrCity').value,
        street: document.getElementById('addrStreet').value,
        house: document.getElementById('addrHouse').value,
        apartment: document.getElementById('addrApartment').value || null,
        description: document.getElementById('addrDescription').value || null
    };
    
    try {
        const response = await fetch(`${API_BASE}/clients/${clientId}/addresses`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(addressData)
        });
        
        if (response.ok) {
            await loadAddresses();
            const modal = bootstrap.Modal.getInstance(document.getElementById('addAddressModal'));
            if (modal) modal.hide();
            document.getElementById('addAddressForm').reset();
        } else {
            alert('Ошибка добавления адреса');
        }
    } catch (error) {
        console.error('Ошибка:', error);
    }
}

window.deleteAddress = async function(addressId) {
    const clientId = localStorage.getItem('clientId');
    if (!confirm('Удалить этот адрес?')) return;
    
    try {
        const response = await fetch(`${API_BASE}/clients/${clientId}/addresses/${addressId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            await loadAddresses();
        } else {
            alert('Ошибка удаления адреса');
        }
    } catch (error) {
        console.error('Ошибка:', error);
    }
};

async function checkout() {
    const addressSelect = document.getElementById('cartAddressSelect');
    const addressId = addressSelect ? addressSelect.value : null;
    
    if (!addressId) {
        alert('Выберите адрес доставки');
        return;
    }
    
    if (currentCart.length === 0) {
        alert('Корзина пуста');
        return;
    }
    
    // Группируем блюда по ресторанам
    const ordersByRestaurant = {};
    for (const item of currentCart) {
        if (!ordersByRestaurant[item.restaurant_id]) {
            ordersByRestaurant[item.restaurant_id] = [];
        }
        ordersByRestaurant[item.restaurant_id].push(item);
    }
    
    const clientId = localStorage.getItem('clientId');
    let successCount = 0;
    let errorCount = 0;
    const errorMessages = [];
    
    // Для каждого ресторана создаём отдельный заказ
    for (const [restaurantId, dishes] of Object.entries(ordersByRestaurant)) {
        const orderData = {
            client_id: parseInt(clientId),
            restaurant_id: parseInt(restaurantId),
            address_id: parseInt(addressId),
            dishes: dishes.map(item => ({
                dish_id: item.dish_id,
                count: item.count,
                price: item.price
            }))
        };
        
        try {
            const response = await fetch(`${API_BASE}/orders/create`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(orderData)
            });
            
            if (response.ok) {
                const result = await response.json();
                console.log(`Заказ #${result.order_id} создан для ресторана ${restaurantId}`);
                successCount++;
            } else {
                const error = await response.json();
                console.error(`Ошибка создания заказа для ресторана ${restaurantId}:`, error.error);
                errorCount++;
                const restaurantResponse = await fetch(`${API_BASE}/restaurants/${restaurantId}`);
                const restaurantData = await restaurantResponse.json();
                errorMessages.push(`Ресторан ${restaurantData.restaurant_name}: ${error.error}`);
            }
        } catch (error) {
            console.error(`Ошибка:`, error);
            errorCount++;
            const restaurantResponse = await fetch(`${API_BASE}/restaurants/${restaurantId}`);
            const restaurantData = await restaurantResponse.json();
            errorMessages.push(`Ресторан ${restaurantData.restaurant_name}: Ошибка соединения с сервером`);
        }
    }
    
    if (successCount > 0) {
        alert(`Создано заказов: ${successCount}. ${errorCount > 0 ? `Неудач: ${errorCount}` : ''}`);
        if (successCount !== 0){
            alert(`Подробности ошибок:\n${errorMessages.join('\n')}`);
        }
        currentCart = [];
        closeCart();
        await loadCurrentOrders();
        
        // Переключаемся на вкладку текущих заказов
        const currentOrdersTab = document.getElementById('current-orders-tab');
        if (currentOrdersTab) {
            const tab = new bootstrap.Tab(currentOrdersTab);
            tab.show();
        }
    } else {
        alert('Не удалось создать ни одного заказа');
        alert(`Подробности ошибок:\n${errorMessages.join('\n')}`);
    }
}

async function loadCurrentOrders() {
    const clientId = localStorage.getItem('clientId');
    try {
        const response = await fetch(`${API_BASE}/clients/${clientId}/orders/current`);
        const orders = await response.json();
        
        const container = document.getElementById('currentOrdersList');
        const badge = document.getElementById('currentOrdersBadge');
        
        if (!container) return;
        
        if (orders.length === 0) {
            container.innerHTML = `<div class="empty-state"><i class="bi bi-inbox"></i><p>Нет активных заказов</p></div>`;
            if (badge) badge.style.display = 'none';
            return;
        }
        
        if (badge) {
            badge.style.display = 'inline-block';
            badge.textContent = orders.length;
        }
        
        container.innerHTML = orders.map(order => `
            <div class="order-card p-3">
                <div class="d-flex justify-content-between align-items-start">
                    <div>
                        <h6 class="mb-1">Заказ #${order.order_id}</h6>
                        <p class="small text-muted mb-1">${formatOrderDateTime(order.order_date, order.order_time_confirm)}</p>
                        <p class="mb-1"><strong>Ресторан:</strong> ${escapeHtml(order.restaurant_name)}</p>
                        <p class="mb-1"><strong>Сумма:</strong> ${order.order_total_cost} ₽</p>
                    </div>
                    <div>
                        <span class="status-badge status-${order.order_status}">
                            ${getStatusText(order.order_status)}
                        </span>
                    </div>
                </div>
                <div class="mt-2">
                    <button class="btn btn-sm btn-outline-secondary" onclick="viewOrderDetails(${order.order_id})">
                        <i class="bi bi-eye"></i> Детали
                    </button>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Ошибка загрузки заказов:', error);
    }
}

async function loadHistoryOrders() {
    const clientId = localStorage.getItem('clientId');
    try {
        const response = await fetch(`${API_BASE}/clients/${clientId}/orders/history`);
        const orders = await response.json();
        
        const container = document.getElementById('historyOrdersList');
        if (!container) return;
        
        if (orders.length === 0) {
            container.innerHTML = `<div class="empty-state"><i class="bi bi-archive"></i><p>История заказов пуста</p></div>`;
            return;
        }
        
        container.innerHTML = orders.map(order => `
            <div class="order-card p-3">
                <div class="d-flex justify-content-between align-items-start">
                    <div>
                        <h6 class="mb-1">Заказ #${order.order_id}</h6>
                        <p class="small text-muted mb-1">${formatOrderDateTime(order.order_date, order.order_time_confirm)}</p>
                        <p class="mb-1"><strong>Ресторан:</strong> ${escapeHtml(order.restaurant_name)}</p>
                        <p class="mb-1"><strong>Сумма:</strong> ${order.order_total_cost} ₽</p>
                    </div>
                    <div>
                        <span class="status-badge status-${order.order_status}">
                            ${getStatusText(order.order_status)}
                        </span>
                    </div>
                </div>
                <div class="mt-2">
                    <button class="btn btn-sm btn-outline-secondary" onclick="viewOrderDetails(${order.order_id})">
                        <i class="bi bi-eye"></i> Детали
                    </button>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Ошибка загрузки истории:', error);
    }
}

window.viewOrderDetails = async function(orderId) {
    try {
        const response = await fetch(`${API_BASE}/orders/${orderId}`);
        const order = await response.json();
        
        let dishesText = 'нет';
        if (order.dishes && order.dishes.length > 0) {
            dishesText = order.dishes.map(d => `${d.dish_name} × ${d.position_incount}`).join(', ');
        }
        
        alert(`
Заказ #${order.order_id}
Статус: ${getStatusText(order.order_status)}
Дата: ${order.order_date} ${order.order_time_confirm}
Сумма: ${order.order_total_cost} ₽
Блюда: ${dishesText}
        `);
    } catch (error) {
        console.error('Ошибка:', error);
        alert('Ошибка получения деталей заказа');
    }
};

const historyTab = document.getElementById('history-tab');
if (historyTab) {
    historyTab.addEventListener('shown.bs.tab', () => {
        loadHistoryOrders();
    });
}

const currentOrdersTab = document.getElementById('current-orders-tab');
if (currentOrdersTab) {
    currentOrdersTab.addEventListener('shown.bs.tab', () => {
        loadCurrentOrders();
    });
}

function getStatusText(status) {
    const statusMap = {
        'pending': 'Ожидает подтверждения',
        'cooking': 'Готовится',
        'cookingDelay': 'Задержка готовки',
        'ready': 'Готов к выдаче',
        'delivering': 'В доставке',
        'delivered': 'Доставлен',
        'cancelled': 'Отменен'
    };
    return statusMap[status] || status;
}

function formatOrderDateTime(orderDate, orderTime) {
    let formattedDate = '';
    let formattedTime = '';
    
    if (orderDate) {
        if (typeof orderDate === 'string' && orderDate.includes('T')) {
            formattedDate = orderDate.split('T')[0];
        } else {
            formattedDate = orderDate;
        }
    }
    
    if (orderTime) {
        let timeStr = orderTime.toString();
        if (timeStr.includes('.')) {
            timeStr = timeStr.split('.')[0];
        }
        formattedTime = timeStr;
    }
    
    return `${formattedDate} ${formattedTime}`;
}

function formatPhone(phone) {
    if (!phone) return '-';
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 10) {
        return `+7 (${cleaned.slice(0,3)}) ${cleaned.slice(3,6)}-${cleaned.slice(6,8)}-${cleaned.slice(8)}`;
    }
    return phone;
}