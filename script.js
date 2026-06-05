
const config = {
    apiUrl: window.location.origin + '/api',
    restaurantId: null,
    restaurantName: null
};

let allOrdersData = [];
let currentPage = 1;
const ordersPerPage = 5;
let filteredOrders = [];
let isAdmin = false;
let reportData = [];
let currentReport = [];
const STORAGE_KEY_PAGE = 'allOrdersCurrentPage';


document.addEventListener('DOMContentLoaded', function() {

    const restaurantId = localStorage.getItem('restaurantId');
    const restaurantName = localStorage.getItem('restaurantName');
    
    if (restaurantId && restaurantName && window.location.pathname.includes('index.html')) {
        window.location.href = 'dashboard.html';
    }
    
    
    if (document.getElementById('loginForm')) {
        document.getElementById('loginForm').addEventListener('submit', handleLogin);
    }
    
    if (document.getElementById('registrationForm')) {
        document.getElementById('registrationForm').addEventListener('submit', handleRegistration);
    }
    
    
    if (document.getElementById('dashboard')) {
        loadDashboardData();
        setupEventListeners();
    }

    
    const allTab = document.getElementById('all-tab');
    if (allTab) {
        allTab.addEventListener('click', function() {
            
            if (allOrdersData.length === 0) {
                loadAllOrders();
            }
        });
    }
    const reportTab = document.querySelector('a[href="#report"]');
    if (reportTab) {
        reportTab.addEventListener('shown.bs.tab', function() {
            initReportPage();
        });
    }
});


function showRegistration() {
    const modal = new bootstrap.Modal(document.getElementById('registrationModal'));
    modal.show();
}


async function handleLogin(e) {
    e.preventDefault();
    
    const restaurantName = document.getElementById('restaurantName').value;
    const password = document.getElementById('password').value;
    
    try {
        const response = await fetch(`${config.apiUrl}/restaurants/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                restaurantName: restaurantName,
                password: password
            })
        });
        
        if (response.ok) {
            const data = await response.json();
            localStorage.setItem('restaurantId', data.restaurantId);
            localStorage.setItem('restaurantName', data.restaurantName);
            localStorage.setItem('managerRole', data.managerRole);
            window.location.href = 'dashboard.html';
        } else {
            alert('Неверные учетные данные');
        }
    } catch (error) {
        console.error('Ошибка входа:', error);
        alert('Ошибка соединения с сервером');
    }
}


async function handleRegistration(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());
    
    try {
        const response = await fetch(`${config.apiUrl}/restaurants/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        if (response.ok) {
            const result = await response.json();
            
            bootstrap.Modal.getInstance(document.getElementById('registrationModal')).hide();
            
            document.getElementById('newRestaurantName').textContent = data.restaurantName;
            document.getElementById('autoPassword').textContent = data.password;
            
            window.tempRestaurantId = result.restaurantId;
            window.tempPassword = data.password;
            
            const changePasswordModal = new bootstrap.Modal(document.getElementById('changePasswordModal'));
            changePasswordModal.show();
            
            document.getElementById('registrationForm').reset();
        } else {
            const error = await response.json();
            alert(error.error || 'Ошибка регистрации');
        }
    } catch (error) {
        console.error('Ошибка регистрации:', error);
        alert('Ошибка соединения с сервером');
    }
}


function showAdminVerifyModal() {
    const verifyModal = new bootstrap.Modal(document.getElementById('adminVerifyModal'));
    verifyModal.show();
}

const verifyAdminBtn = document.getElementById('verifyAdminBtn');
if (verifyAdminBtn) {
    verifyAdminBtn.addEventListener('click', async function() {
        const login = document.getElementById('adminLogin').value;
        const password = document.getElementById('adminPassword').value;

        if (!login || !password) {
            alert('Пожалуйста, введите логин и пароль администратора');
            return;
        }

        try {
            const response = await fetch('/api/admin/verify', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ login, password })
            });

            if (response.ok) {
                bootstrap.Modal.getInstance(document.getElementById('adminVerifyModal')).hide();
                document.getElementById('adminLogin').value = '';
                document.getElementById('adminPassword').value = '';
                const regModal = new bootstrap.Modal(document.getElementById('registrationModal'));
                regModal.show();
            } else {
                const error = await response.json();
                alert(error.error || 'Ошибка проверки прав администратора');
            }
        } catch (error) {
            console.error('Ошибка:', error);
            alert('Ошибка соединения с сервером');
        }
    });
}

document.addEventListener('DOMContentLoaded', function() {
    const savePasswordBtn = document.getElementById('saveNewPasswordBtn');
    if (savePasswordBtn) {
        savePasswordBtn.addEventListener('click', async function() {
            const newPassword = document.getElementById('newManagerPassword').value;
            const confirmPassword = document.getElementById('confirmManagerPassword').value;
            
            if (!newPassword || !confirmPassword) {
                alert('Пожалуйста, заполните оба поля');
                return;
            }
            
            if (newPassword !== confirmPassword) {
                alert('Пароли не совпадают');
                return;
            }
            
            if (newPassword.length < 4) {
                alert('Пароль должен содержать минимум 4 символа');
                return;
            }
            
            try {
                const response = await fetch(`${config.apiUrl}/manager/change-password`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        restaurantId: window.tempRestaurantId,
                        newPassword: newPassword
                    })
                });
                
                if (response.ok) {
                    alert('Пароль успешно изменён!');
                    bootstrap.Modal.getInstance(document.getElementById('changePasswordModal')).hide();
                    document.getElementById('changePasswordForm').reset();
                } else {
                    const error = await response.json();
                    alert(error.error || 'Ошибка смены пароля');
                }
            } catch (error) {
                console.error('Ошибка:', error);
                alert('Ошибка соединения с сервером');
            }
        });
    }
    
    const skipPasswordBtn = document.getElementById('skipPasswordBtn');
    if (skipPasswordBtn) {
        skipPasswordBtn.addEventListener('click', function() {
            bootstrap.Modal.getInstance(document.getElementById('changePasswordModal')).hide();
            document.getElementById('changePasswordForm').reset();
            alert(`Ресторан зарегистрирован! Пароль для входа: ${window.tempPassword}`);
        });
    }
});

async function loadDashboardData() {
    const restaurantId = localStorage.getItem('restaurantId');
    
    if (!restaurantId) {
        window.location.href = 'index.html';
        return;
    }
    
    config.restaurantId = restaurantId;
    config.restaurantName = localStorage.getItem('restaurantName');
    
    document.getElementById('restaurantName').textContent = config.restaurantName;

    await checkManagerRole();
    
    await Promise.all([
        loadMenu(),
        loadOrders()
    ]);
}

async function checkManagerRole() {
    const savedRole = localStorage.getItem('managerRole');
    
    if (savedRole) {
        isAdmin = savedRole === 'admin' || savedRole === 'mainadmin';
    } else {
        const login = localStorage.getItem('restaurantName');
        try {
            const response = await fetch(`${config.apiUrl}/managers/role`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    restaurantId: config.restaurantId,
                    login: login 
                })
            });
            
            if (response.ok) {
                const data = await response.json();
                isAdmin = data.role === 'admin' || data.role === 'mainadmin';
                localStorage.setItem('managerRole', data.role);
            }
        } catch (error) {
            console.error('Ошибка проверки роли:', error);
            isAdmin = false;
        }
    }
    
    const managersMenuItem = document.querySelector('a[href="#managers"]');
    if (managersMenuItem) {
        managersMenuItem.style.display = isAdmin ? 'block' : 'none';
    }
}

async function loadMenu() {
    try {
        const response = await fetch(`${config.apiUrl}/restaurants/${config.restaurantId}/menu`);
        const dishes = await response.json();
        
        const menuTable = document.getElementById('menuTable');
        menuTable.innerHTML = dishes.map(dish => `
            <tr id="dish-${dish.dish_id}">
                <td>${dish.dish_name}</td>
                <td>${dish.dish_content}</td>
                <td>${dish.dish_price} ₽</td>
                <td>${dish.dish_type}</td>
                <td>${dish.dish_nationality}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-2" onclick="editDish(${dish.dish_id})">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteDish(${dish.dish_id})">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Ошибка загрузки меню:', error);
    }
}


async function loadOrders() {
    try {
        const response = await fetch(`${config.apiUrl}/restaurants/${config.restaurantId}/orders`);
        const orders = await response.json();
        
        const newOrders = orders.filter(o => o.order_status === 'pending');
        const inProgressOrders = orders.filter(o => 
            o.order_status === 'cooking' || o.order_status === 'cookingDelay'
        );
        const readyOrders = orders.filter(o => o.order_status === 'ready');
        const completedOrders = orders.filter(o => 
            o.order_status === 'delivered' || 
            o.order_status === 'delivProblem' || 
            o.order_status === 'delivering' || 
            o.order_status === 'cancelled'
        );
        
        if (document.getElementById('newOrdersCount')) {
            document.getElementById('newOrdersCount').textContent = newOrders.length;
        }
        if (document.getElementById('inProgressOrdersCount')) {
            document.getElementById('inProgressOrdersCount').textContent = inProgressOrders.length;
        }
        if (document.getElementById('readyOrdersCount')) {
            document.getElementById('readyOrdersCount').textContent = readyOrders.length;
        }
        if (document.getElementById('completedOrdersCount')) {
            document.getElementById('completedOrdersCount').textContent = completedOrders.length;
        }
        
        
        updateOrderBadges();
        
        // Отображаем заказы
        if (document.getElementById('newOrdersContainer')) {
            displayOrdersByStatus('new', newOrders);
        }
        if (document.getElementById('inProgressOrdersContainer')) {
            displayOrdersByStatus('inProgress', inProgressOrders);
        }
        if (document.getElementById('readyOrdersContainer')) {
            displayOrdersByStatus('ready', readyOrders);
        }
        if (document.getElementById('completedOrdersContainer')) {
            displayOrdersByStatus('completed', completedOrders);
        }
        
        
        if (document.getElementById('newOrders')) {
            displayOrdersByStatus('new-dashboard', newOrders, 'newOrders');
        }
        if (document.getElementById('inProgressOrders')) {
            displayOrdersByStatus('in-progress-dashboard', inProgressOrders, 'inProgressOrders');
        }
        if (document.getElementById('allOrdersTable') && document.getElementById('all-tab')?.classList.contains('active')) {
            loadAllOrders(true);
        }
        
    } catch (error) {
        console.error('Ошибка загрузки заказов:', error);
        
        const containers = [
            'newOrdersContainer', 'inProgressOrdersContainer',
            'readyOrdersContainer', 'completedOrdersContainer',
            'newOrders', 'inProgressOrders'
        ];
        
        containers.forEach(containerId => {
            const container = document.getElementById(containerId);
            if (container) {
                container.innerHTML = '<div class="alert alert-danger">Ошибка загрузки заказов</div>';
            }
        });
    }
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


function displayOrdersByStatus(statusType, orders, containerId = null) {
    const container = containerId ? 
        document.getElementById(containerId) : 
        document.getElementById(`${statusType}OrdersContainer`);
    
    if (!container) return;
    
    if (!orders || orders.length === 0) {
        container.innerHTML = '<div class="alert alert-info">Заказов нет</div>';
        return;
    }
    
    container.innerHTML = orders.map(order => `
        <div class="card order-card mb-3 ${getStatusClass(order.order_status)}">
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-start">
                    <div>
                        <h6 class="card-title">Заказ #${order.order_id}</h6>
                        <p class="card-text mb-1">
                            <small>Время: ${formatOrderDateTime(order.order_date, order.order_time_confirm)}</small>
                        </p>
                        <p class="card-text mb-1">
                            <strong>Сумма:</strong> ${order.order_total_cost} ₽
                        </p>
                        <p class="card-text mb-1">
                            <strong>Статус:</strong> 
                            <span class="badge ${getStatusBadgeColor(order.order_status)}">
                                ${getStatusText(order.order_status)}
                            </span>
                        </p>
                    </div>
                    <div>
                        <span class="badge ${getStatusBadgeColor(order.order_status)}">
                            ${getStatusText(order.order_status)}
                        </span>
                    </div>
                </div>
                
                <div class="mt-3">
                    <h6>Блюда:</h6>
                    ${order.dishes && order.dishes.length > 0 ? `
                        <ul class="list-group list-group-flush">
                            ${order.dishes.map(dish => `
                                <li class="list-group-item py-1">
                                    ${dish.position_incount || 1} × ${dish.dish_name || 'Неизвестное блюдо'} - ${dish.position_dish_intime_price || 0} ₽
                                </li>
                            `).join('')}
                        </ul>
                    ` : '<p class="text-muted">Информация о блюдах отсутствует</p>'}
                </div>
                
                ${!isCompletedStatus(order.order_status) ? `
                <div class="mt-3">
                    <h6>Действия:</h6>
                    <div class="btn-group" role="group">
                        ${getActionButtons(order.order_status, order.order_id)}
                    </div>
                </div>
                ` : ''}
            </div>
        </div>
    `).join('');
}

function isCompletedStatus(status) {
    const completedStatuses = [
        'delivering',
        'delivered',      
        'delivProblem',   
        'cancelled'       
    ];
    return completedStatuses.includes(status);
}

function getActionButtons(status, orderId) {
    switch(status) {
        case 'pending':
            return `
                <button class="btn btn-sm btn-success me-2" onclick="updateOrderStatus(${orderId}, 'cooking')">
                    <i class="bi bi-check-circle"></i> Принять в работу
                </button>
                <button class="btn btn-sm btn-danger me-2" onclick="updateOrderStatus(${orderId}, 'cancelled')">
                    <i class="bi bi-x-circle"></i> Отменить
                </button>
            `;
        
        case 'cooking':
            return `
                <button class="btn btn-sm btn-warning me-2" onclick="updateOrderStatus(${orderId}, 'cookingDelay')">
                    <i class="bi bi-clock"></i> Задержка готовки
                </button>
                <button class="btn btn-sm btn-primary me-2" onclick="updateOrderStatus(${orderId}, 'ready')">
                    <i class="bi bi-check-lg"></i> Готово
                </button>
            `;
        
        case 'cookingDelay':
            return `
                <button class="btn btn-sm btn-primary me-2" onclick="updateOrderStatus(${orderId}, 'cooking')">
                    <i class="bi bi-arrow-clockwise"></i> Возобновить готовку
                </button>
                <button class="btn btn-sm btn-success me-2" onclick="updateOrderStatus(${orderId}, 'ready')">
                    <i class="bi bi-check-lg"></i> Готово
                </button>
            `;
        
        case 'ready':
            return `
                <button class="btn btn-sm btn-success me-2" onclick="updateOrderStatus(${orderId}, 'delivering')">
                    <i class="bi bi-truck"></i> Передать курьеру
                </button>
            `;
        
        case 'delivering':
            return `
                <button class="btn btn-sm btn-success me-2" onclick="updateOrderStatus(${orderId}, 'delivered')">
                    <i class="bi bi-check2-all"></i> Доставлено
                </button>
                <button class="btn btn-sm btn-danger me-2" onclick="updateOrderStatus(${orderId}, 'delivProblem')">
                    <i class="bi bi-exclamation-triangle"></i> Проблема с доставкой
                </button>
            `;
        
        case 'delivProblem':
            return `
                <button class="btn btn-sm btn-warning me-2" onclick="updateOrderStatus(${orderId}, 'delivering')">
                    <i class="bi bi-arrow-repeat"></i> Возобновить доставку
                </button>
                <button class="btn btn-sm btn-danger me-2" onclick="updateOrderStatus(${orderId}, 'cancelled')">
                    <i class="bi bi-x-circle"></i> Отменить заказ
                </button>
            `;
        
        default:
            return '';
    }
}



async function addDish() {
    const dishData = {
        dish_name: document.getElementById('newDishName').value,
        dish_content: document.getElementById('newDishContent').value,
        dish_price: parseFloat(document.getElementById('newDishPrice').value),
        dish_cooking_time: document.getElementById('newDishCookingTime').value,
        dish_type: document.getElementById('newDishType').value,
        dish_nationality: document.getElementById('newDishNationality').value
    };
    
    try {
        const response = await fetch(`${config.apiUrl}/restaurants/${config.restaurantId}/menu`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(dishData)
        });
        
        if (response.ok) {
            await loadMenu();
            document.getElementById('addDishForm').reset();
            bootstrap.Modal.getInstance(document.getElementById('addDishModal')).hide();
        } else {
            alert('Ошибка добавления блюда');
        }
    } catch (error) {
        console.error('Ошибка:', error);
    }
}


async function editDish(dishId) {
    try {
        const response = await fetch(`${config.apiUrl}/dishes/${dishId}`);
        
        if (!response.ok) {
            throw new Error('Блюдо не найдено');
        }
        
        const dish = await response.json();
        
        
        document.getElementById('editDishId').value = dish.dish_id;
        document.getElementById('editDishName').value = dish.dish_name;
        document.getElementById('editDishContent').value = dish.dish_content;
        document.getElementById('editDishPrice').value = dish.dish_price;
        
        
        let cookingTime = dish.dish_cooking_time;
        
        
        if (cookingTime) {
            
            if (typeof cookingTime === 'object' && cookingTime !== null) {
                
                const hours = String(cookingTime.hours || 0).padStart(2, '0');
                const minutes = String(cookingTime.minutes || 0).padStart(2, '0');
                cookingTime = `${hours}:${minutes}`;
            } 
            
            else if (typeof cookingTime === 'string') {
                
                const timeMatch = cookingTime.match(/(\d{1,2}):(\d{2})/);
                if (timeMatch) {
                    const hours = String(timeMatch[1]).padStart(2, '0');
                    const minutes = String(timeMatch[2]).padStart(2, '0');
                    cookingTime = `${hours}:${minutes}`;
                }
            }
        } else {
            cookingTime = '00:00'; 
        }
        
        document.getElementById('editDishCookingTime').value = cookingTime;
        document.getElementById('editDishType').value = dish.dish_type;
        document.getElementById('editDishNationality').value = dish.dish_nationality;
        
        
        new bootstrap.Modal(document.getElementById('editDishModal')).show();
    } catch (error) {
        console.error('Ошибка:', error);
        alert('Не удалось загрузить данные блюда');
    }
}


async function saveDishChanges() {
    const dishId = document.getElementById('editDishId').value;
    const dishData = {
        dish_name: document.getElementById('editDishName').value,
        dish_content: document.getElementById('editDishContent').value,
        dish_price: parseFloat(document.getElementById('editDishPrice').value),
        dish_cooking_time: document.getElementById('editDishCookingTime').value,
        dish_type: document.getElementById('editDishType').value,
        dish_nationality: document.getElementById('editDishNationality').value
    };
    
    try {
        const response = await fetch(`${config.apiUrl}/dishes/${dishId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(dishData)
        });
        
        if (response.ok) {
            await loadMenu();
            bootstrap.Modal.getInstance(document.getElementById('editDishModal')).hide();
        } else {
            alert('Ошибка обновления блюда');
        }
    } catch (error) {
        console.error('Ошибка:', error);
    }
}

async function deleteDish(dishId) {
    if (!confirm('Вы уверены, что хотите удалить это блюдо?')) return;
    
    try {
        const response = await fetch(`${config.apiUrl}/dishes/${dishId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            await loadMenu();
        } else {
            alert('Не удалось удалить блюдо (возможно, оно есть в активных заказах)');
        }
    } catch (error) {
        console.error('Ошибка:', error);
    }
}

async function updateOrderStatus(orderId, newStatus) {
    if (!confirm('Вы уверены, что хотите изменить статус заказа?')) return;
    
    try {
        const response = await fetch(`${config.apiUrl}/orders/${orderId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: newStatus })
        });
        
        if (response.ok) {
            await loadOrders();
            showNotification(`Статус заказа #${orderId} изменен на: ${getStatusText(newStatus)}`, 'success');
        } else {
            const errorData = await response.json();
            showNotification(`Ошибка: ${errorData.error || 'Не удалось изменить статус'}`, 'error');
        }
    } catch (error) {
        console.error('Ошибка обновления статуса:', error);
        showNotification('Ошибка соединения с сервером', 'error');
    }
}

function showNotification(message, type = 'info') {
    
    const notification = document.createElement('div');
    notification.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
    notification.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    let styles = {};
    if (type === 'error') {
        styles = {
            background: '#fff',
            color: '#dc3545',
            borderBottom: '4px solid #dc3545'
        };
    } else if (type === 'success') {
        styles = {
            background: '#fff',
            color: '#28a745',
            borderBottom: '4px solid #28a745'
        };
    } else if (type === 'warning') {
        styles = {
            background: '#fff',
            color: '#ffc107',
            borderBottom: '4px solid #ffc107'
        };
    } else {
        styles = {
            background: '#fff',
            color: '#17a2b8',
            borderBottom: '4px solid #17a2b8'
        };
    }

    notification.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 9999;
        width: auto;
        max-width: 500px;
        min-width: 300px;
        pointer-events: none;
        background: ${styles.background};
        color: ${styles.color};
        border-bottom: ${styles.borderBottom};
    `;

    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

function updateOrderBadges() {
    const counters = {
        'newOrdersBadge': document.getElementById('newOrdersCount')?.textContent || '0',
        'inProgressBadge': document.getElementById('inProgressOrdersCount')?.textContent || '0',
        'readyBadge': document.getElementById('readyOrdersCount')?.textContent || '0',
        'completedBadge': document.getElementById('completedOrdersCount')?.textContent || '0'
    };
    
    for (const [badgeId, count] of Object.entries(counters)) {
        const badge = document.getElementById(badgeId);
        if (badge) {
            badge.textContent = count;
        }
    }
}

async function viewOrderDetails(orderId) {
    try {
        const response = await fetch(`${config.apiUrl}/orders/${orderId}`);
        const order = await response.json();
        
        document.getElementById('orderDetails').innerHTML = `
            <h5>Заказ #${order.order_id}</h5>
            <p><strong>Статус:</strong> ${getStatusText(order.order_status)}</p>
            <p><strong>Дата:</strong> ${order.order_date} ${order.order_time_confirm}</p>
            <p><strong>Общая сумма:</strong> ${order.order_total_cost} ₽</p>
            <p><strong>Клиент:</strong> ${order.client_name} (${order.client_phone})</p>
            <p><strong>Адрес доставки:</strong> ${order.address_street}, д. ${order.address_house}</p>
            
            <h6 class="mt-3">Состав заказа:</h6>
            <ul>
                ${order.dishes.map(dish => `
                    <li>${dish.position_incount} × ${dish.dish_name} - ${dish.position_dish_intime_price} ₽</li>
                `).join('')}
            </ul>
        `;
        
        new bootstrap.Modal(document.getElementById('orderDetailsModal')).show();
    } catch (error) {
        console.error('Ошибка:', error);
    }
}

function getStatusColor(status) {
    switch(status) {
        case 'NEW': return 'warning';
        case 'IN_PROGRESS': return 'primary';
        case 'ready': return 'success';
        case 'COMPLETED': return 'secondary';
        default: return 'light';
    }
}

function getStatusText(status) {
    const statusMap = {
        'pending': 'Ожидает подтверждения',
        'cooking': 'Готовится',
        'cookingDelay': 'Задержка готовки',
        'ready': 'Готов к выдаче',
        'delivering': 'В доставке',
        'delivered': 'Доставлен',
        'delivProblem': 'Проблема с доставкой',
        'cancelled': 'Отменен'
    };
    return statusMap[status] || status;
}

function getStatusBadgeColor(status) {
    switch(status) {
        case 'pending': return 'bg-warning';
        case 'cooking': return 'bg-primary';
        case 'cookingDelay': return 'bg-warning';
        case 'ready': return 'bg-success';
        case 'delivering': return 'bg-info';
        case 'delivered': return 'bg-success';
        case 'delivProblem': return 'bg-danger';
        case 'cancelled': return 'bg-secondary';
        default: return 'bg-light text-dark';
    }
}

function getStatusClass(status) {
    switch(status) {
        case 'pending': return 'order-status-new';
        case 'cooking': 
        case 'cookingDelay': 
            return 'order-status-in-progress';
        case 'ready': return 'order-status-ready';
        case 'delivering':
        case 'delivered':
        case 'delivProblem':
        case 'cancelled':
            return 'order-status-completed';
        default: return '';
    }
}

function setupEventListeners() {
    setInterval(loadOrders, 30000);
    
    document.getElementById('saveNewDishBtn').addEventListener('click', addDish);
    
    document.getElementById('saveDishChangesBtn').addEventListener('click', saveDishChanges);
    
    document.getElementById('logoutBtn').addEventListener('click', function() {
        localStorage.clear();
        window.location.href = 'index.html';
    });

    const saveManagerBtn = document.getElementById('saveManagerBtn');
    if (saveManagerBtn) {
        saveManagerBtn.addEventListener('click', addManager);
    }

    const managersTab = document.querySelector('a[href="#managers"]');
    if (managersTab) {
        managersTab.addEventListener('shown.bs.tab', function() {
            loadManagers();
        });
    }

}

async function loadAllOrders(keepFilters = true) {
    try {
        const tableBody = document.getElementById('allOrdersTable');
        if (tableBody) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="12" class="text-center">
                        <div class="spinner-border text-primary" role="status">
                            <span class="visually-hidden">Загрузка...</span>
                        </div>
                    </td>
                </tr>
            `;
        }
        
        const statusFilter = document.getElementById('statusFilter');
        const dateFilter = document.getElementById('dateFilter');
        let savedStatus = null;
        let savedDate = null;
        
        if (keepFilters) {
            savedStatus = statusFilter ? statusFilter.value : '';
            savedDate = dateFilter ? dateFilter.value : '';
        }
        
        const response = await fetch(`${config.apiUrl}/restaurants/${config.restaurantId}/orders`);
        allOrdersData = await response.json();
        
        const courierPromises = allOrdersData
            .filter(order => order.kourier_id)
            .map(async (order) => {
                try {
                    const courierResponse = await fetch(`${config.apiUrl}/couriers/${order.kourier_id}`);
                    if (courierResponse.ok) {
                        const courier = await courierResponse.json();
                        order.courierPhone = courier.phone || `Курьер #${order.kourier_id}`;
                    } else {
                        order.courierPhone = `Курьер #${order.kourier_id}`;
                    }
                } catch (error) {
                    order.courierPhone = `Курьер #${order.kourier_id}`;
                }
                return order;
            });
        
        await Promise.allSettled(courierPromises);
        
        if (document.getElementById('allOrdersBadge')) {
            document.getElementById('allOrdersBadge').textContent = allOrdersData.length;
        }
        
        if (!keepFilters) {
            if (statusFilter) statusFilter.value = '';
            if (dateFilter) dateFilter.value = '';
            sessionStorage.removeItem(STORAGE_KEY_PAGE);
        }
        
        filteredOrders = [...allOrdersData];
        
        filteredOrders.sort((a, b) => {
            const dateA = new Date(`${a.order_date}T${a.order_time_confirm}`);
            const dateB = new Date(`${b.order_date}T${b.order_time_confirm}`);
            return dateB - dateA;
        });
        
        if (keepFilters && (savedStatus || savedDate)) {
            filteredOrders = filteredOrders.filter(order => {
                let statusMatch = true;
                let dateMatch = true;
                
                if (savedStatus) {
                    statusMatch = order.order_status === savedStatus;
                }
                
                if (savedDate) {
                    const orderDate = order.order_date.split('T')[0];
                    dateMatch = orderDate === savedDate;
                }
                
                return statusMatch && dateMatch;
            });
        }
        
        const savedPage = sessionStorage.getItem(STORAGE_KEY_PAGE);
        const totalPages = Math.ceil(filteredOrders.length / ordersPerPage);
        
        if (keepFilters && savedPage && parseInt(savedPage) <= totalPages) {
            currentPage = parseInt(savedPage);
        } else {
            currentPage = 1;
            sessionStorage.removeItem(STORAGE_KEY_PAGE);
        }
        
        updateAllOrdersPagination();
        displayAllOrdersPage(currentPage);
        
        const infoDiv = document.getElementById('allOrdersInfo');
        if (infoDiv) {
            const currentStatus = statusFilter ? statusFilter.value : '';
            const currentDate = dateFilter ? dateFilter.value : '';
            
            if (currentStatus || currentDate) {
                const filterText = [];
                if (currentStatus) filterText.push(`статус: ${getStatusText(currentStatus)}`);
                if (currentDate) filterText.push(`дата: ${currentDate}`);
                infoDiv.innerHTML = `Фильтр: ${filterText.join(', ')} | Показано <span id="shownOrders">1-${Math.min(ordersPerPage, filteredOrders.length)}</span> из <span id="totalOrdersCount">${filteredOrders.length}</span> заказов`;
            } else {
                infoDiv.innerHTML = `Показано <span id="shownOrders">1-${Math.min(ordersPerPage, filteredOrders.length)}</span> из <span id="totalOrdersCount">${filteredOrders.length}</span> заказов`;
            }
        }
        
    } catch (error) {
        console.error('Ошибка загрузки всех заказов:', error);
        const tableBody = document.getElementById('allOrdersTable');
        if (tableBody) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="12" class="text-center text-danger">
                        <i class="bi bi-exclamation-triangle"></i> Ошибка загрузки заказов
                    </td>
                </tr>
            `;
        }
        showNotification('Ошибка обновления таблицы заказов', 'error');
    }
}


function displayAllOrdersPage(page) {
    const startIndex = (page - 1) * ordersPerPage;
    const endIndex = Math.min(startIndex + ordersPerPage, filteredOrders.length);
    const pageOrders = filteredOrders.slice(startIndex, endIndex);
    
    const tableBody = document.getElementById('allOrdersTable');
    
    if (pageOrders.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="12" class="text-center text-muted">
                    <i class="bi bi-inbox"></i> Заказы не найдены
                </td>
            </tr>
        `;
        updatePaginationInfo(startIndex, endIndex);
        return;
    }
    
    tableBody.innerHTML = pageOrders.map(order => {
        const hasDishes = order.dishes && 
                         Array.isArray(order.dishes) && 
                         order.dishes.length > 0 &&
                         order.dishes.some(dish => dish && dish.dish_name);
        
        const courierInfo = order.courierPhone || (order.kourier_id ? `Курьер #${order.kourier_id}` : 'Не назначен');
        
        return `
        <tr>
            <td>${formatDate(order.order_date)}</td>
            <td>${order.order_time_confirm}</td>
            <td>
                <span class="badge ${getStatusBadgeColor(order.order_status)}">
                    ${getStatusText(order.order_status)}
                </span>
            </td>
            <td><strong>${order.order_total_cost || 0} ₽</strong></td>
            <td>${order.client_name || 'Не указан'}</td>
            <td>${formatPhone(order.client_phone)}</td>
            <td>${formatAddress(order)}</td>
            <td>${hasDishes ? formatDishes(order.dishes) : '<span class="text-muted">Нет блюд</span>'}</td>
            <td>${hasDishes ? countDishes(order.dishes) : '0'}</td>
            <td>${hasDishes ? formatDishPrices(order.dishes) : '0 ₽'}</td>
            <td>${courierInfo}</td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="editAllOrder(${order.order_id})" title="Редактировать">
                    <i class="bi bi-pencil"></i> Редактировать
                </button>
            </td>
        </tr>
        `;
    }).join('');
    
    updatePaginationInfo(startIndex, endIndex);
}

function formatAddress(order) {
    let address = '';
    if (order.address_street) address += `ул. ${order.address_street}`;
    if (order.address_house) address += `, д. ${order.address_house}`;
    return address || 'Адрес не указан';
}

function formatDishes(dishes) {
    if (!dishes || !Array.isArray(dishes) || dishes.length === 0) {
        return '<span class="text-muted">Нет данных</span>';
    }
    
    return dishes.map(dish => 
        dish.dish_name || 'Нет блюд'
    ).join(', ');
}

function countDishes(dishes) {
    if (!dishes || !Array.isArray(dishes) || dishes.length === 0) {
        return '0';
    }
    
    return dishes.reduce((total, dish) => {
        return total + (parseInt(dish.position_incount) || 1);
    }, 0);
}

function formatDishPrices(dishes) {
    if (!dishes || !Array.isArray(dishes) || dishes.length === 0) {
        return '0 ₽';
    }
    
    const prices = dishes.map(dish => {
        const price = dish.position_dish_intime_price || 0;
        const count = dish.position_incount || 1;
        return price * count;
    });
    
    if (prices.length === 1) {
        return `${prices[0]} ₽`;
    } else {
        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);
        return `${minPrice}-${maxPrice} ₽`;
    }
}


function updateAllOrdersPagination() {
    const totalPages = Math.ceil(filteredOrders.length / ordersPerPage);
    const pagination = document.getElementById('allOrdersPagination');
    
    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }
    
    let paginationHTML = `
        <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="changeAllOrdersPage(${currentPage - 1})">Предыдущая</a>
        </li>
    `;
    
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, startPage + 4);
    
    for (let i = startPage; i <= endPage; i++) {
        paginationHTML += `
            <li class="page-item ${i === currentPage ? 'active' : ''}">
                <a class="page-link" href="#" onclick="changeAllOrdersPage(${i})">${i}</a>
            </li>
        `;
    }
    
    paginationHTML += `
        <li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="changeAllOrdersPage(${currentPage + 1})">Следующая</a>
        </li>
    `;
    
    pagination.innerHTML = paginationHTML;
}

function changeAllOrdersPage(page) {
    if (page < 1 || page > Math.ceil(filteredOrders.length / ordersPerPage)) return;
    
    currentPage = page;
    sessionStorage.setItem(STORAGE_KEY_PAGE, currentPage);
    
    displayAllOrdersPage(page);
    updateAllOrdersPagination();
    
    document.querySelector('.table-responsive').scrollTop = 0;
}

function updatePaginationInfo(start, end) {
    const shownSpan = document.getElementById('shownOrders');
    const totalSpan = document.getElementById('totalOrdersCount');
    
    if (shownSpan) shownSpan.textContent = `${start + 1}-${end}`;
    if (totalSpan) totalSpan.textContent = filteredOrders.length;
    
    const statusFilter = document.getElementById('statusFilter');
    const dateFilter = document.getElementById('dateFilter');
    const infoDiv = document.getElementById('allOrdersInfo');
    
    if (infoDiv && (statusFilter?.value || dateFilter?.value)) {
        const filterText = [];
        if (statusFilter?.value) filterText.push(`статус: ${getStatusText(statusFilter.value)}`);
        if (dateFilter?.value) filterText.push(`дата: ${dateFilter.value}`);
        if (filterText.length > 0) {
            infoDiv.innerHTML = `Фильтр: ${filterText.join(', ')} | Показано <span id="shownOrders">${start + 1}-${end}</span> из <span id="totalOrdersCount">${filteredOrders.length}</span> заказов`;
            return;
        }
    }
    
    if (infoDiv && !(statusFilter?.value || dateFilter?.value)) {
        infoDiv.innerHTML = `Показано <span id="shownOrders">${start + 1}-${end}</span> из <span id="totalOrdersCount">${filteredOrders.length}</span> заказов`;
    }
}


function filterAllOrders() {
    const statusFilter = document.getElementById('statusFilter').value;
    const dateFilter = document.getElementById('dateFilter').value;
    
    filteredOrders = allOrdersData.filter(order => {
        let statusMatch = true;
        let dateMatch = true;
        
        if (statusFilter) {
            statusMatch = order.order_status === statusFilter;
        }
        
        if (dateFilter) {
            const orderDate = order.order_date.split('T')[0];
            dateMatch = orderDate === dateFilter;
        }
        
        return statusMatch && dateMatch;
    });
    
    filteredOrders.sort((a, b) => {
        const dateA = new Date(`${a.order_date}T${a.order_time_confirm}`);
        const dateB = new Date(`${b.order_date}T${b.order_time_confirm}`);
        return dateB - dateA;
    });
    
    currentPage = 1;
    sessionStorage.removeItem(STORAGE_KEY_PAGE);
    
    updateAllOrdersPagination();
    displayAllOrdersPage(currentPage);
    
    const infoDiv = document.getElementById('allOrdersInfo');
    if (infoDiv) {
        const filterText = [];
        if (statusFilter) filterText.push(`статус: ${getStatusText(statusFilter)}`);
        if (dateFilter) filterText.push(`дата: ${dateFilter}`);
        if (filterText.length > 0) {
            infoDiv.innerHTML = `Фильтр: ${filterText.join(', ')} | Показано <span id="shownOrders">${(currentPage-1)*ordersPerPage+1}-${Math.min(currentPage*ordersPerPage, filteredOrders.length)}</span> из <span id="totalOrdersCount">${filteredOrders.length}</span> заказов`;
        } else {
            infoDiv.innerHTML = `Показано <span id="shownOrders">${(currentPage-1)*ordersPerPage+1}-${Math.min(currentPage*ordersPerPage, filteredOrders.length)}</span> из <span id="totalOrdersCount">${filteredOrders.length}</span> заказов`;
        }
    }
}


async function editAllOrder(orderId) {
    try {
        const order = allOrdersData.find(o => o.order_id === orderId);
        
        if (!order) {
            showNotification('Заказ не найден', 'error');
            return;
        }
        
        let dishesList = [];
        try {
            const dishesResponse = await fetch(`${config.apiUrl}/restaurants/${config.restaurantId}/dishes`);
            if (dishesResponse.ok) {
                dishesList = await dishesResponse.json();
            }
        } catch (error) {
            console.error('Ошибка загрузки блюд:', error);
        }
        
        
        const hasDishes = order.dishes && 
                         Array.isArray(order.dishes) && 
                         order.dishes.length > 0 &&
                         order.dishes.some(dish => dish && dish.dish_name);
        
        
        let dishesTableHTML;
        
        if (!hasDishes) {
            dishesTableHTML = `
                <div class="card">
                    <div class="card-header d-flex justify-content-between align-items-center">
                        <h6>Состав заказа</h6>
                        <button type="button" class="btn btn-sm btn-success" onclick="addNewDishRow()">
                            <i class="bi bi-plus-circle"></i> Добавить блюдо
                        </button>
                    </div>
                    <div class="card-body">
                        <div class="table-responsive">
                            <table class="table table-sm">
                                <thead>
                                    <tr>
                                        <th>Блюдо</th>
                                        <th>Количество</th>
                                        <th>Цена за шт. (₽)</th>
                                        <th>Общая стоимость (₽)</th>
                                        <th>Действия</th>
                                    </tr>
                                </thead>
                                <tbody id="orderDishesTable">
                                    <tr id="noDishesRow">
                                        <td colspan="5" class="text-center text-muted">
                                            <i class="bi bi-exclamation-triangle me-2"></i>
                                            В заказе нет блюд. Добавьте блюда с помощью кнопки выше.
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;
        } else {
            dishesTableHTML = `
                <div class="card">
                    <div class="card-header d-flex justify-content-between align-items-center">
                        <h6>Состав заказа</h6>
                        <button type="button" class="btn btn-sm btn-success" onclick="addNewDishRow()">
                            <i class="bi bi-plus-circle"></i> Добавить блюдо
                        </button>
                    </div>
                    <div class="card-body">
                        <div class="table-responsive">
                            <table class="table table-sm">
                                <thead>
                                    <tr>
                                        <th>Блюдо</th>
                                        <th>Количество</th>
                                        <th>Цена за шт. (₽)</th>
                                        <th>Общая стоимость (₽)</th>
                                        <th>Действия</th>
                                    </tr>
                                </thead>
                                <tbody id="orderDishesTable">
                                    ${order.dishes.map((dish, index) => createDishRow(dish, index, dishesList)).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;
        }
        
        // Создаем модальное окно для редактирования
        const modalHTML = `
            <div class="modal fade" id="editAllOrderModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Редактирование заказа #${order.order_id}</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row mb-4">
                                <div class="col-md-6">
                                    <div class="card">
                                        <div class="card-header">
                                            <h6>Информация о заказе</h6>
                                        </div>
                                        <div class="card-body">
                                            <p><strong>Дата и время:</strong> ${formatDate(order.order_date)} ${order.order_time_confirm}</p>
                                            <p><strong>Клиент:</strong> ${order.client_name || 'Не указан'}</p>
                                            <p><strong>Телефон:</strong> ${formatPhone(order.client_phone)}</p>
                                            <p><strong>Адрес:</strong> ${formatAddress(order)}</p>
                                            <p><strong>Общая сумма:</strong> ${order.order_total_cost || 0} ₽</p>
                                        </div>
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="card">
                                        <div class="card-header">
                                            <h6>Редактирование</h6>
                                        </div>
                                        <div class="card-body">
                                            <form id="editAllOrderForm">
                                                <div class="mb-3">
                                                    <label class="form-label">Статус заказа *</label>
                                                    <select class="form-select" id="editOrderStatus" required>
                                                        <option value="pending" ${order.order_status === 'pending' ? 'selected' : ''}>Ожидает подтверждения</option>
                                                        <option value="cooking" ${order.order_status === 'cooking' ? 'selected' : ''}>Готовится</option>
                                                        <option value="cookingDelay" ${order.order_status === 'cookingDelay' ? 'selected' : ''}>Задержка готовки</option>
                                                        <option value="ready" ${order.order_status === 'ready' ? 'selected' : ''}>Готов к выдаче</option>
                                                        <option value="delivering" ${order.order_status === 'delivering' ? 'selected' : ''}>В доставке</option>
                                                        <option value="delivered" ${order.order_status === 'delivered' ? 'selected' : ''}>Доставлен</option>
                                                        <option value="delivProblem" ${order.order_status === 'delivProblem' ? 'selected' : ''}>Проблема с доставкой</option>
                                                        <option value="cancelled" ${order.order_status === 'cancelled' ? 'selected' : ''}>Отменен</option>
                                                    </select>
                                                </div>
                                                <div class="mb-3">
                                                    <label class="form-label">Общая стоимость (₽) *</label>
                                                    <input type="number" class="form-control" id="editOrderTotalCost" 
                                                           value="${order.order_total_cost || 0}" step="0.01" min="0" required readonly>
                                                </div>
                                                
                                            </form>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            ${dishesTableHTML}
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Отмена</button>
                            <button type="button" class="btn btn-primary" onclick="saveAllOrderChanges(${orderId})">
                                <i class="bi bi-save"></i> Сохранить изменения
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        
        const modalContainer = document.createElement('div');
        modalContainer.innerHTML = modalHTML;
        document.body.appendChild(modalContainer);
        
        
        const modal = new bootstrap.Modal(document.getElementById('editAllOrderModal'));
        modal.show();
        
        
        initDishRowListeners();
        
        
        document.getElementById('editAllOrderModal').addEventListener('hidden.bs.modal', function() {
            modalContainer.remove();
        });
        
    } catch (error) {
        console.error('Ошибка открытия редактора заказа:', error);
        showNotification('Ошибка открытия редактора заказа', 'error');
    }
}

function createDishRow(dish, index, dishesList) {
    const dishId = dish.dish_id || '';
    const dishName = dish.dish_name || '';
    const dishCount = dish.position_incount || 1;
    const dishPrice = dish.position_dish_intime_price || 0;
    const totalPrice = (parseFloat(dishCount) || 0) * (parseFloat(dishPrice) || 0);
    
    let dishOptions = '<option value="">Выберите блюдо...</option>';
    
    if (dishesList && dishesList.length > 0) {
        dishesList.forEach(d => {
            const isSelected = d.dish_id == dishId || d.dish_name === dishName;
            dishOptions += `<option value="${d.dish_id}" ${isSelected ? 'selected' : ''} data-price="${d.dish_price}">${d.dish_name} (${d.dish_price} ₽)</option>`;
        });
    }
    
    
    if (dishId && dishName && !dishesList.find(d => d.dish_id == dishId)) {
        dishOptions += `<option value="${dishId}" selected data-price="${dishPrice}">${dishName} (${dishPrice} ₽)</option>`;
    }
    
    return `
        <tr id="dishRow_${index}" data-index="${index}">
            <td>
                <select class="form-select form-select-sm dish-select" data-index="${index}" onchange="updateDishPrice(${index})" required>
                    ${dishOptions}
                </select>
                <input type="hidden" class="dish-id" value="${dishId}">
            </td>
            <td>
                <input type="number" class="form-control form-control-sm dish-count" 
                       data-index="${index}" 
                       value="${dishCount}" min="1" required
                       onchange="updateDishTotal(${index})">
            </td>
            <td>
                <input type="number" class="form-control form-control-sm dish-price" 
                       data-index="${index}" 
                       value="${dishPrice}" step="0.01" min="0" required
                       onchange="updateDishTotal(${index})">
            </td>
            <td>
                <span class="dish-total">${totalPrice.toFixed(2)}</span> ₽
            </td>
            <td>
                <button type="button" class="btn btn-sm btn-danger" onclick="removeDishRow(${index})">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        </tr>
    `;
}

function addNewDishRow() {
    const tableBody = document.getElementById('orderDishesTable');
    
    
    const noDishesRow = document.getElementById('noDishesRow');
    if (noDishesRow) {
        noDishesRow.remove();
    }
    
    const rows = tableBody.querySelectorAll('tr');
    const newIndex = rows.length;
    
    
    const newRow = createDishRow({
        dish_id: '',
        dish_name: '',
        position_incount: 1,
        position_dish_intime_price: 0
    }, newIndex, []);
    
    tableBody.insertAdjacentHTML('beforeend', newRow);
    
    
    populateDishSelect(newIndex);
    
    
    initDishRowListeners();
    updateOrderTotal();
}

async function populateDishSelect(rowIndex) {
    try {
        const select = document.querySelector(`.dish-select[data-index="${rowIndex}"]`);
        
        
        const response = await fetch(`${config.apiUrl}/restaurants/${config.restaurantId}/dishes`);
        if (response.ok) {
            const dishes = await response.json();
            
            
            const originalValue = select.value;
            
            
            while (select.options.length > 1) {
                select.remove(1);
            }
            
            
            dishes.forEach(dish => {
                const option = document.createElement('option');
                option.value = dish.dish_id;
                option.textContent = `${dish.dish_name} (${dish.dish_price} ₽)`;
                option.dataset.price = dish.dish_price;
                select.appendChild(option);
            });
            
            
            if (originalValue) {
                select.value = originalValue;
                updateDishPrice(rowIndex);
            }
        }
    } catch (error) {
        console.error('Ошибка загрузки списка блюд:', error);
    }
}

function initDishRowListeners() {
    document.querySelectorAll('.dish-select').forEach(select => {
        select.addEventListener('change', function() {
            const index = this.dataset.index;
            updateDishPrice(index);
        });
    });
    
    document.querySelectorAll('.dish-count, .dish-price').forEach(input => {
        input.addEventListener('input', function() {
            const index = this.dataset.index;
            updateDishTotal(index);
            updateOrderTotal();
        });
    });
    
    
    updateOrderTotal();
}

function updateDishPrice(index) {
    const select = document.querySelector(`.dish-select[data-index="${index}"]`);
    const priceInput = document.querySelector(`.dish-price[data-index="${index}"]`);
    
    
    if (select.value) {
        const selectedOption = select.options[select.selectedIndex];
        const price = selectedOption.dataset.price || 0;
        priceInput.value = price;
    } else {
        priceInput.value = 0;
    }
    
    updateDishTotal(index);
    updateOrderTotal();
}

function updateDishTotal(index) {
    const countInput = document.querySelector(`.dish-count[data-index="${index}"]`);
    const priceInput = document.querySelector(`.dish-price[data-index="${index}"]`);
    const totalSpan = document.querySelector(`#dishRow_${index} .dish-total`);
    
    const count = parseFloat(countInput.value) || 0;
    const price = parseFloat(priceInput.value) || 0;
    const total = count * price;
    
    if (totalSpan) {
        totalSpan.textContent = total.toFixed(2);
    }
}

function updateOrderTotal() {
    const totalSpans = document.querySelectorAll('.dish-total');
    let orderTotal = 0;
    
    totalSpans.forEach(span => {
        const value = parseFloat(span.textContent) || 0;
        orderTotal += value;
    });
    
    
    const totalCostInput = document.getElementById('editOrderTotalCost');
    if (totalCostInput) {
        totalCostInput.value = orderTotal.toFixed(2);
    }
}

function removeDishRow(index) {
    const row = document.getElementById(`dishRow_${index}`);
    if (row) {
        row.remove();
        updateOrderTotal();
        
        
        const tableBody = document.getElementById('orderDishesTable');
        if (tableBody.children.length === 0) {
            tableBody.innerHTML = `
                <tr id="noDishesRow">
                    <td colspan="5" class="text-center text-muted">
                        <i class="bi bi-exclamation-triangle me-2"></i>
                        В заказе нет блюд. Добавьте блюда с помощью кнопки выше.
                    </td>
                </tr>
            `;
        }
    }
}


async function saveAllOrderChanges(orderId) {
    const newStatus = document.getElementById('editOrderStatus').value;
    
    
    const dishRows = document.querySelectorAll('[id^="dishRow_"]');
    const noDishesRow = document.getElementById('noDishesRow');
    
    
    if (noDishesRow && dishRows.length === 0) {
        if (!confirm('В заказе нет блюд. Хотите сохранить заказ без блюд?')) {
            return;
        }
        
        
        var dishes = [];
    } else {
        
        let allDishesSelected = true;
        const dishSelects = document.querySelectorAll('.dish-select');
        dishSelects.forEach(select => {
            if (!select.value) {
                allDishesSelected = false;
                select.classList.add('is-invalid');
            } else {
                select.classList.remove('is-invalid');
            }
        });
        
        if (!allDishesSelected) {
            showNotification('Пожалуйста, выберите блюда для всех позиций', 'error');
            return;
        }
        
        if (!confirm('Вы уверены, что хотите сохранить изменения в заказе?')) {
            return;
        }
        
        // Собираем данные о блюдах
        var dishes = [];
        dishRows.forEach(row => {
            const index = row.dataset.index;
            const select = document.querySelector(`.dish-select[data-index="${index}"]`);
            const selectedOption = select.options[select.selectedIndex];
            const count = document.querySelector(`.dish-count[data-index="${index}"]`);
            const price = document.querySelector(`.dish-price[data-index="${index}"]`);
            
            const dishData = {
                dish_id: select.value,
                dish_name: selectedOption.text.split(' (')[0],
                position_incount: parseInt(count.value) || 1,
                position_dish_intime_price: parseFloat(price.value) || 0
            };
            
            dishes.push(dishData);
        });
    }
    
    try {

        const statusResponse = await fetch(`${config.apiUrl}/orders/${orderId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: newStatus })
        });

        if (!statusResponse.ok) {
            const errorData = await statusResponse.json();
            throw new Error(errorData.error || 'Ошибка обновления статуса заказа');
        }
        
        const updateResponse = await fetch(`${config.apiUrl}/orders/${orderId}/dishes`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ dishes })
        });
        
        if (!updateResponse.ok) {
            const errorData = await updateResponse.json();
            throw new Error(errorData.error || 'Ошибка обновления состава заказа');
        }
        
        
        
        bootstrap.Modal.getInstance(document.getElementById('editAllOrderModal')).hide();
        
        
        await loadAllOrders();
        
        showNotification(`Изменения в заказе #${orderId} сохранены успешно`, 'success');
        
    } catch (error) {
        console.error('Ошибка сохранения изменений:', error);
        showNotification('Ошибка сохранения изменений: ' + error.message, 'error');
    }
}


function getNextStatus(currentStatus) {
    const statusFlow = {
        'pending': 'cooking',
        'cooking': 'ready',
        'cookingDelay': 'ready',
        'ready': 'delivering',
        'delivering': 'delivered',
        'delivProblem': 'delivering',
        'delivered': 'delivered',
        'cancelled': 'cancelled'  
    };
    
    return statusFlow[currentStatus] || currentStatus;
}


function formatDate(dateString) {
    if (!dateString) return '-';
    
    const date = new Date(dateString);
    if (isNaN(date)) return dateString;
    
    return date.toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}


function formatPhone(phone) {
    if (!phone) return '-';
    

    const cleaned = phone.replace(/\D/g, '');
    
    if (cleaned.length === 10) {
        return `+7 (${cleaned.slice(0,3)}) ${cleaned.slice(3,6)}-${cleaned.slice(6,8)}-${cleaned.slice(8)}`;
    }
    
    return phone;
}

async function getCourierPhone(courierId) {
    if (!courierId) return 'Не назначен';
    
    try {
        const response = await fetch(`${config.apiUrl}/couriers/${courierId}`);
        if (response.ok) {
            const courier = await response.json();
            return courier.phone || `Курьер #${courierId}`;
        }
    } catch (error) {
        console.error('Ошибка получения данных курьера:', error);
    }
    
    return `Курьер #${courierId}`;
}

async function generateReport() {
    try {

        document.getElementById('reportTableBody').innerHTML = `
            <tr>
                <td colspan="9" class="text-center">
                    <div class="spinner-border text-primary" role="status">
                        <span class="visually-hidden">Загрузка...</span>
                    </div>
                </td>
            </tr>
        `;


        const response = await fetch(`${config.apiUrl}/restaurants/${config.restaurantId}/orders`);
        reportData = await response.json();


        const dateFrom = document.getElementById('reportDateFrom').value;
        const dateTo = document.getElementById('reportDateTo').value;
        const statusFilter = document.getElementById('reportStatusFilter').value;
        const sortBy = document.getElementById('reportSortBy').value;


        currentReport = reportData.filter(order => {
            let dateMatch = true;
            let statusMatch = true;


            if (dateFrom && dateTo) {
                const orderDate = new Date(order.order_date);
                const fromDate = new Date(dateFrom);
                const toDate = new Date(dateTo);
                toDate.setHours(23, 59, 59, 999);
                dateMatch = orderDate >= fromDate && orderDate <= toDate;
            }


            if (statusFilter) {
                statusMatch = order.order_status === statusFilter;
            }

            return dateMatch && statusMatch;
        });

        currentReport.sort((a, b) => {
            const dateA = new Date(`${a.order_date}T${a.order_time_confirm}`);
            const dateB = new Date(`${b.order_date}T${b.order_time_confirm}`);
            
            switch(sortBy) {
                case 'date_desc':
                    return dateB - dateA;
                case 'date_asc':
                    return dateA - dateB;
                case 'total_desc':
                    return (b.order_total_cost || 0) - (a.order_total_cost || 0);
                case 'total_asc':
                    return (a.order_total_cost || 0) - (b.order_total_cost || 0);
                default:
                    return dateB - dateA;
            }
        });


        displayReport(currentReport);
        

        document.getElementById('exportPdfBtn').disabled = false;
        
        showNotification('Отчёт успешно сформирован', 'success');

    } catch (error) {
        console.error('Ошибка генерации отчёта:', error);
        document.getElementById('reportTableBody').innerHTML = `
            <tr>
                <td colspan="9" class="text-center text-danger">
                    <i class="bi bi-exclamation-triangle"></i> Ошибка загрузки данных
                </td>
            </tr>
        `;
        showNotification('Ошибка при формировании отчёта', 'error');
    }
}


function displayReport(orders) {
    const tableBody = document.getElementById('reportTableBody');
    
    if (!orders || orders.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="9" class="text-center text-muted">
                    <i class="bi bi-inbox"></i> Заказы не найдены по заданным критериям
                </td>
            </tr>
        `;
        

        updateReportSummary([]);
        return;
    }


    tableBody.innerHTML = orders.map(order => {

        let courierInfo = 'Не назначен';
        if (order.kourier_id) {
            if (order.courierPhone) {
                courierInfo = order.courierPhone;
            } else {
                courierInfo = `Курьер #${order.kourier_id}`;
            }
        }

        const formattedDate = formatDate(order.order_date);
        const formattedTime = order.order_time_confirm;
        
        const formattedPhone = formatPhone(order.client_phone);
        
        const formattedAddress = formatAddress(order);

        return `
            <tr>
                <td><strong>${order.order_id}</strong></td>
                <td>${order.client_name || 'Не указан'}</td>
                <td>${formattedPhone}</td>
                <td>${courierInfo}</td>
                <td>
                    <span class="badge ${getStatusBadgeColor(order.order_status)}">
                        ${getStatusText(order.order_status)}
                    </span>
                </td>
                <td>${formattedDate} ${formattedTime}</td>
                <td><strong>${(parseFloat(order.order_total_cost) || 0).toFixed(2)} ₽</strong></td>
                <td>${formattedAddress}</td>
            </tr>
        `;
    }).join('');

    updateReportSummary(orders);
    
    document.getElementById('reportInfo').textContent = 
        `Показано ${orders.length} заказов`;
}

function updateReportSummary(orders) {
    const totalOrders = orders.length;
    const totalSum = orders.reduce((sum, order) => 
        sum + (parseFloat(order.order_total_cost) || 0), 0); 
    const averageCheck = totalOrders > 0 ? (totalSum / totalOrders) : 0;

    document.getElementById('reportTotalOrders').textContent = totalOrders;
    document.getElementById('reportTotalSum').textContent = totalSum.toFixed(2) + ' ₽';
    document.getElementById('reportAverageCheck').textContent = averageCheck.toFixed(2) + ' ₽';
}

function exportToPDF() {
    if (!currentReport || currentReport.length === 0) {
        showNotification('Нет данных для экспорта', 'warning');
        return;
    }

    try {
        if (!window.jspdf) {
            showNotification('Ошибка: библиотека jsPDF не загружена', 'error');
            return;
        }
        
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        const restaurantName = config.restaurantName || 'Restaurant';
        const latinName = restaurantName
            .replace(/[а-яё]/gi, char => {
                const map = {
                    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e',
                    'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
                    'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
                    'ф': 'f', 'х': 'h', 'ц': 'c', 'ч': 'ch', 'ш': 'sh', 'щ': 'sch', 'ъ': '',
                    'ы': 'y', 'ь': "'", 'э': 'e', 'ю': 'yu', 'я': 'ya',
                    'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'G', 'Д': 'D', 'Е': 'E', 'Ё': 'E',
                    'Ж': 'ZH', 'З': 'Z', 'И': 'I', 'Й': 'Y', 'К': 'K', 'Л': 'L', 'М': 'M',
                    'Н': 'N', 'О': 'O', 'П': 'P', 'Р': 'R', 'С': 'S', 'Т': 'T', 'У': 'U',
                    'Ф': 'F', 'Х': 'H', 'Ц': 'C', 'Ч': 'CH', 'Ш': 'SH', 'Щ': 'SCH', 'Ъ': '',
                    'Ы': 'Y', 'Ь': "'", 'Э': 'E', 'Ю': 'YU', 'Я': 'YA'
                };
                return map[char] || char;
            });
        
        const currentDate = new Date().toLocaleDateString('ru-RU');
        
        doc.setFontSize(16);
        doc.text('Report "Orders in restaurant"', 14, 15);
        
        doc.setFontSize(12);
        doc.text(`Restaurant: ${latinName}`, 14, 25);
        doc.text(`Date: ${currentDate}`, 14, 32);
        
        const dateFrom = document.getElementById('reportDateFrom').value;
        const dateTo = document.getElementById('reportDateTo').value;
        const statusFilter = document.getElementById('reportStatusFilter').value;
        
        let filterInfo = 'Period: ';
        if (dateFrom && dateTo) {
            filterInfo += `${dateFrom} - ${dateTo}`;
        } else {
            filterInfo += 'all time';
        }
        
        if (statusFilter) {
            const statusMap = {
                'pending': 'Pending',
                'cooking': 'Cooking',
                'cookingDelay': 'Cooking delay',
                'ready': 'Ready',
                'delivering': 'Delivering',
                'delivered': 'Delivered',
                'delivProblem': 'Delivery problem',
                'cancelled': 'Cancelled'
            };
            filterInfo += ` | Status: ${statusMap[statusFilter] || statusFilter}`;
        }
        
        doc.text(filterInfo, 14, 40);
        
        const totalOrders = currentReport.length;
        const totalSum = currentReport.reduce((sum, order) => 
            sum + (parseFloat(order.order_total_cost) || 0), 0);
        const averageCheck = totalOrders > 0 ? (totalSum / totalOrders) : 0;
        
        doc.text(`Total orders: ${totalOrders}`, 14, 48);
        doc.text(`Total sum: ${totalSum.toFixed(2)} RUB`, 14, 55);
        doc.text(`Average check: ${averageCheck.toFixed(2)} RUB`, 14, 62);
        
        const headers = [
            'N',
            'Client',
            'Phone',
            'Courier',
            'Status',
            'Date',
            'Sum',
            'Address'
        ];
        
        const data = currentReport.map(order => {
            const statusMap = {
                'pending': 'Pending',
                'cooking': 'Cooking',
                'cookingDelay': 'Cooking delay',
                'ready': 'Ready',
                'delivering': 'Delivering',
                'delivered': 'Delivered',
                'delivProblem': 'Delivery problem',
                'cancelled': 'Cancelled'
            };
            
            const address = order.address_street && order.address_house 
                ? `${order.address_street}, ${order.address_house}`.replace(/[а-яё]/gi, char => {
                    const map = {
                        'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e',
                        'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
                        'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
                        'ф': 'f', 'х': 'h', 'ц': 'c', 'ч': 'ch', 'ш': 'sh', 'щ': 'sch', 'ъ': '',
                        'ы': 'y', 'ь': "'", 'э': 'e', 'ю': 'yu', 'я': 'ya',
                        'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'G', 'Д': 'D', 'Е': 'E', 'Ё': 'E',
                        'Ж': 'ZH', 'З': 'Z', 'И': 'I', 'Й': 'Y', 'К': 'K', 'Л': 'L', 'М': 'M',
                        'Н': 'N', 'О': 'O', 'П': 'P', 'Р': 'R', 'С': 'S', 'Т': 'T', 'У': 'U',
                        'Ф': 'F', 'Х': 'H', 'Ц': 'C', 'Ч': 'CH', 'Ш': 'SH', 'Щ': 'SCH', 'Ъ': '',
                        'Ы': 'Y', 'Ь': "'", 'Э': 'E', 'Ю': 'YU', 'Я': 'YA'
                    };
                    return map[char] || char;
                })
                : 'Not specified';
            
            return [
                order.order_id.toString(),
                (order.client_name || 'Not specified').replace(/[а-яё]/gi, char => {
                    const map = {
                        'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e',
                        'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
                        'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
                        'ф': 'f', 'х': 'h', 'ц': 'c', 'ч': 'ch', 'ш': 'sh', 'щ': 'sch', 'ъ': '',
                        'ы': 'y', 'ь': "'", 'э': 'e', 'ю': 'yu', 'я': 'ya',
                        'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'G', 'Д': 'D', 'Е': 'E', 'Ё': 'E',
                        'Ж': 'ZH', 'З': 'Z', 'И': 'I', 'Й': 'Y', 'К': 'K', 'Л': 'L', 'М': 'M',
                        'Н': 'N', 'О': 'O', 'П': 'P', 'Р': 'R', 'С': 'S', 'Т': 'T', 'У': 'U',
                        'Ф': 'F', 'Х': 'H', 'Ц': 'C', 'Ч': 'CH', 'Ш': 'SH', 'Щ': 'SCH', 'Ъ': '',
                        'Ы': 'Y', 'Ь': "'", 'Э': 'E', 'Ю': 'YU', 'Я': 'YA'
                    };
                    return map[char] || char;
                }),
                formatPhone(order.client_phone) || '-',
                order.kourier_id ? `Courier #${order.kourier_id}` : 'Not assigned',
                statusMap[order.order_status] || order.order_status,
                `${formatDate(order.order_date)} ${order.order_time_confirm}`,
                `${(parseFloat(order.order_total_cost) || 0).toFixed(2)} RUB`,
                address
            ];
        });
        
        if (doc.autoTable) {
            doc.autoTable({
                startY: 70,
                head: [headers],
                body: data,
                theme: 'striped',
                headStyles: { fillColor: [52, 58, 64] },
                margin: { top: 70 }
            });
        } else {
            doc.text('AutoTable plugin not loaded', 14, 70);
        }
        
        doc.save(`report_orders_${latinName}_${currentDate.replace(/\//g, '-')}.pdf`);
        
        showNotification('PDF успешно экспортирован', 'success');
        
    } catch (error) {
        console.error('Ошибка экспорта в PDF:', error);
        showNotification('Ошибка при экспорте в PDF: ' + error.message, 'error');
    }
}

async function loadManagers() {
    try {
        const response = await fetch(`${config.apiUrl}/restaurants/${config.restaurantId}/managers`);
        
        if (!response.ok) {
            throw new Error('Ошибка загрузки менеджеров');
        }
        
        const managers = await response.json();
        const tableBody = document.getElementById('managersTable');
        
        if (!tableBody) return;
        
        if (managers.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-muted">
                        <i class="bi bi-info-circle"></i> Нет добавленных менеджеров
                    </td>
                </tr>
            `;
            return;
        }
        
        tableBody.innerHTML = managers.map(manager => `
            <tr id="manager-${manager.user_id}">
                <td>${manager.user_id}</td>
                <td>${escapeHtml(manager.user_login)}</td>
                <td>${escapeHtml(manager.user_fname)}</td>
                <td>${formatPhone(manager.user_phone_number)}</td>
                <td>${escapeHtml(manager.user_email)}</td>
                <td>
                    <span class="badge ${manager.manager_role === 'admin' ? 'bg-danger' : 'bg-secondary'}">
                        ${manager.manager_role === 'admin' ? 'Администратор' : 'Обычный'}
                    </span>
                </td>
                <td>
                    ${manager.manager_role !== 'admin' ? `
                        <button class="btn btn-sm btn-outline-danger" onclick="deleteManager(${manager.user_id})">
                            <i class="bi bi-trash"></i> Удалить
                        </button>
                    ` : '<span class="text-muted">Главный админ</span>'}
                </td>
            </tr>
        `).join('');
        
    } catch (error) {
        console.error('Ошибка загрузки менеджеров:', error);
        const tableBody = document.getElementById('managersTable');
        if (tableBody) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-danger">
                        <i class="bi bi-exclamation-triangle"></i> Ошибка загрузки менеджеров
                    </td>
                </tr>
            `;
        }
    }
}

async function addManager() {
    const login = document.getElementById('managerLogin').value.trim();
    const name = document.getElementById('managerName').value.trim();
    const phone = document.getElementById('managerPhone').value.trim();
    const email = document.getElementById('managerEmail').value.trim();
    const password = document.getElementById('managerPassword').value;
    
    // Валидация
    if (!login || !name || !phone || !email || !password) {
        showNotification('Пожалуйста, заполните все поля', 'error');
        return;
    }
    
    if (!/^\d{10}$/.test(phone)) {
        showNotification('Телефон должен содержать 10 цифр', 'error');
        return;
    }
    
    if (!/^\S+@\S+\.\S+$/.test(email)) {
        showNotification('Введите корректный email', 'error');
        return;
    }
    
    if (password.length < 4) {
        showNotification('Пароль должен содержать минимум 4 символа', 'error');
        return;
    }
    
    // Блокируем кнопку
    const saveBtn = document.getElementById('saveManagerBtn');
    const originalText = saveBtn.innerHTML;
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Добавление...';
    
    try {
        const response = await fetch(`${config.apiUrl}/restaurants/${config.restaurantId}/managers`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                login,
                name,
                phone,
                email,
                password,
                role: 'ordinary'
            })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showNotification(result.message || `Менеджер "${login}" успешно добавлен`, 'success');
            
            const modal = bootstrap.Modal.getInstance(document.getElementById('addManagerModal'));
            if (modal) modal.hide();
            
            document.getElementById('addManagerForm').reset();
            
            await loadManagers();
        } else if (response.status === 409) {
            let errorMessage = result.error;
            if (result.details && result.details.message) {
                errorMessage = result.details.message;
            }
            showNotification(errorMessage, 'error');
        } else {
            showNotification(result.error || 'Ошибка добавления менеджера', 'error');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('Ошибка соединения с сервером', 'error');
    } finally {
        saveBtn.disabled = false;
        saveBtn.innerHTML = originalText;
    }
}

async function deleteManager(managerId) {
    if (!confirm('Вы уверены, что хотите удалить этого менеджера?')) return;
    
    try {
        const response = await fetch(`${config.apiUrl}/managers/${managerId}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ restaurantId: config.restaurantId })
        });
        
        if (response.ok) {
            showNotification('Менеджер удалён', 'success');
            await loadManagers();
        } else {
            const error = await response.json();
            showNotification(error.error || 'Ошибка удаления менеджера', 'error');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('Ошибка соединения с сервером', 'error');
    }
}

// Функция экранирования HTML
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function initReportPage() {
    const today = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(today.getDate() - 30);
    
    document.getElementById('reportDateFrom').valueAsDate = thirtyDaysAgo;
    document.getElementById('reportDateTo').valueAsDate = today;
    
    if (!window.jspdf) {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
        script.onload = function() {
            const script2 = document.createElement('script');
            script2.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.28/jspdf.plugin.autotable.min.js';
            document.head.appendChild(script2);
        };
        document.head.appendChild(script);
    }
}