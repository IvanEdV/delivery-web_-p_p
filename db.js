const { Pool } = require('pg');
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

app.use(express.static(__dirname));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/dashboard.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'dashboard.html'));
});

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'Delivery',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '123'
});

// API для регистрации ресторана
app.post('/api/restaurants/register', async (req, res) => {
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        
        let addressId;
        
        const checkAddressQuery = `
            SELECT ADDRESS_ID FROM ADDRESS 
            WHERE ADDRESS_TOWN = $1 
            AND ADDRESS_STREET = $2 
            AND ADDRESS_HOUSE = $3
            AND (ADDRESS_APARTMENT = $4 OR ($4 IS NULL AND ADDRESS_APARTMENT IS NULL))
        `;
        
        const addressParams = [
            req.body.city,
            req.body.street,
            req.body.house,
            req.body.apartment || null
        ];
        
        const existingAddress = await client.query(checkAddressQuery, addressParams);
        
        if (existingAddress.rows.length > 0) {
            addressId = existingAddress.rows[0].address_id;
        } else {
            const createAddressQuery = `
                INSERT INTO ADDRESS (
                    ADDRESS_TOWN, ADDRESS_STREET, ADDRESS_HOUSE, 
                    ADDRESS_APARTMENT, ADDRESS_DESCRIPTION
                ) VALUES ($1, $2, $3, $4, $5) RETURNING ADDRESS_ID
            `;
            
            const addressResult = await client.query(createAddressQuery, [
                req.body.city,
                req.body.street,
                req.body.house,
                req.body.apartment || null,
                req.body.description || null
            ]);
            
            addressId = addressResult.rows[0].address_id;
        }

        const query = `
            INSERT INTO RESTAURANT (
                ADDRESS_ID, RESTAURANT_NAME, RESTAURANT_PHONE_NUMBER,
                RESTAURANT_OPENING_HOURS, RESTAURANT_CLOSING_HOURS
            ) VALUES ($1, $2, $3, $4, $5) RETURNING RESTAURANT_ID
        `;
        
        const result = await client.query(query, [
            addressId,
            req.body.restaurantName,
            req.body.phone,
            req.body.openingTime,
            req.body.closingTime
        ]);
        
        const restaurantId = result.rows[0].restaurant_id;
        
        const updateManagerPasswordQuery = `
            UPDATE "USER" 
            SET USER_PASSWORD = $1
            FROM MANAGER m
            WHERE "USER".USER_ID = m.USER_ID 
            AND m.RESTAURANT_ID = $2
            AND m.MANAGER_ROLE = 'admin'
        `;
        
        await client.query(updateManagerPasswordQuery, [req.body.password, restaurantId]);
        
        await client.query('COMMIT');
        
        res.json({ 
            success: true, 
            restaurantId: restaurantId,
            password: req.body.password
        });
        
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Ошибка регистрации:', error);
        res.status(500).json({ error: 'Ошибка регистрации' });
    } finally {
        client.release();
    }
});

// API для входа ресторана (теперь через менеджера с JOIN к USER)
app.post('/api/restaurants/login', async (req, res) => {
    try {
        const query = `
            SELECT m.RESTAURANT_ID, r.RESTAURANT_NAME, u.USER_PASSWORD, m.MANAGER_ROLE 
            FROM MANAGER m
            JOIN "USER" u ON m.USER_ID = u.USER_ID
            JOIN RESTAURANT r ON m.RESTAURANT_ID = r.RESTAURANT_ID
            WHERE u.USER_LOGIN = $1
        `;
        
        const result = await pool.query(query, [req.body.restaurantName]);
        
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Ресторан не найден' });
        }
        
        const restaurant = result.rows[0];
        
        if (req.body.password !== restaurant.user_password) {
            return res.status(401).json({ error: 'Неверный пароль' });
        }
        
        res.json({
            restaurantId: restaurant.restaurant_id,
            restaurantName: restaurant.restaurant_name,
            managerRole: restaurant.manager_role
        });
        
    } catch (error) {
        console.error('Ошибка входа:', error);
        res.status(500).json({ error: 'Ошибка входа' });
    }
});

app.get('/api/restaurants/:id', async (req, res) => {
    try {
        const query = `
            SELECT RESTAURANT_ID, RESTAURANT_NAME, RESTAURANT_PHONE_NUMBER,
                   RESTAURANT_OPENING_HOURS, RESTAURANT_CLOSING_HOURS
            FROM RESTAURANT 
            WHERE RESTAURANT_ID = $1
        `;
        const result = await pool.query(query, [req.params.id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Ресторан не найден' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Ошибка:', error);
        res.status(500).json({ error: 'Ошибка получения данных ресторана' });
    }
});

// API для получения меню ресторана
app.get('/api/restaurants/:id/menu', async (req, res) => {
    try {
        const query = `
            SELECT * FROM DISH 
            WHERE RESTAURANT_ID = $1 
            ORDER BY DISH_TYPE, DISH_NAME
        `;
        
        const result = await pool.query(query, [req.params.id]);
        res.json(result.rows);
    } catch (error) {
        console.error('Ошибка:', error);
        res.status(500).json({ error: 'Ошибка получения меню' });
    }
});

// API для добавления блюда
app.post('/api/restaurants/:id/menu', async (req, res) => {
    try {
        const query = `
            INSERT INTO DISH (
                RESTAURANT_ID, DISH_NAME, DISH_CONTENT, DISH_PRICE,
                DISH_COOKING_TIME, DISH_TYPE, DISH_NATIONALITY
            ) VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING DISH_ID
        `;
        
        const result = await pool.query(query, [
            req.params.id,
            req.body.dish_name,
            req.body.dish_content,
            req.body.dish_price,
            req.body.dish_cooking_time,
            req.body.dish_type,
            req.body.dish_nationality
        ]);
        
        res.json({ success: true, dishId: result.rows[0].dish_id });
    } catch (error) {
        console.error('Ошибка:', error);
        res.status(500).json({ error: 'Ошибка добавления блюда' });
    }
});

app.get('/api/dishes/:id', async (req, res) => {
    try {
        const query = `
            SELECT * FROM DISH 
            WHERE DISH_ID = $1
        `;
        
        const result = await pool.query(query, [req.params.id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Блюдо не найдено' });
        }
        
        const dish = result.rows[0];
        if (dish.dish_cooking_time) {
            const hours = dish.dish_cooking_time.hours || 0;
            const minutes = dish.dish_cooking_time.minutes || 0;
            dish.dish_cooking_time = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;
        }
        
        res.json(dish);
    } catch (error) {
        console.error('Ошибка:', error);
        res.status(500).json({ error: 'Ошибка получения данных блюда' });
    }
});

app.get('/api/restaurants/:id/dishes', async (req, res) => {
    try {
        const query = `
            SELECT DISH_ID, DISH_NAME, DISH_PRICE 
            FROM DISH 
            WHERE RESTAURANT_ID = $1 
            ORDER BY DISH_NAME
        `;
        
        const result = await pool.query(query, [req.params.id]);
        res.json(result.rows);
    } catch (error) {
        console.error('Ошибка получения блюд:', error);
        res.status(500).json({ error: 'Ошибка получения списка блюд' });
    }
});

app.put('/api/orders/:id/dishes', async (req, res) => {
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        
        const orderId = req.params.id;
        const { dishes } = req.body;
        
        await client.query('DELETE FROM ORDER_POSITION WHERE ORDER_ID = $1', [orderId]);
        
        for (const dish of dishes) {
            await client.query(
                `INSERT INTO ORDER_POSITION (ORDER_ID, DISH_ID, POSITION_INCOUNT, POSITION_INTIME_PRICE) 
                 VALUES ($1, $2, $3, $4)`,
                [orderId, dish.dish_id, dish.position_incount, dish.position_dish_intime_price]
            );
        }
        
        await client.query('COMMIT');
        res.json({ success: true});
        
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Ошибка обновления состава заказа:', error);
        res.status(500).json({ error: 'Ошибка обновления состава заказа' });
    } finally {
        client.release();
    }
});

// API для обновления блюда
app.put('/api/dishes/:id', async (req, res) => {
    try {
        const query = `
            UPDATE DISH SET
                DISH_NAME = $1,
                DISH_CONTENT = $2,
                DISH_PRICE = $3,
                DISH_COOKING_TIME = $4,
                DISH_TYPE = $5,
                DISH_NATIONALITY = $6
            WHERE DISH_ID = $7
        `;
        
        await pool.query(query, [
            req.body.dish_name,
            req.body.dish_content,
            req.body.dish_price,
            req.body.dish_cooking_time,
            req.body.dish_type,
            req.body.dish_nationality,
            req.params.id
        ]);
        
        res.json({ success: true });
    } catch (error) {
        console.error('Ошибка:', error);
        res.status(500).json({ error: 'Ошибка обновления блюда' });
    }
});

// API для удаления блюда
app.delete('/api/dishes/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM DISH WHERE DISH_ID = $1', [req.params.id]);
        res.json({ success: true });
    } catch (error) {
        console.error('Ошибка:', error);
        res.status(500).json({ error: 'Не удалось удалить блюдо' });
    }
});

// API для получения заказов ресторана (модифицирован под JOIN с USER)
app.get('/api/restaurants/:id/orders', async (req, res) => {
    try {
        const query = `
            SELECT 
                o.*,
                u.USER_FNAME as client_name,
                u.USER_PHONE_NUMBER as client_phone,
                a.ADDRESS_STREET as address_street,
                a.ADDRESS_HOUSE as address_house,
                a.ADDRESS_APARTMENT as address_apartment,
                COALESCE(
                    json_agg(
                        json_build_object(
                            'dish_name', d.dish_name,
                            'position_incount', op.position_incount,
                            'position_dish_intime_price', op.position_intime_price,
                            'dish_id', d.dish_id
                        )
                    ) FILTER (WHERE d.dish_id IS NOT NULL), 
                    '[]'::json
                ) as dishes
            FROM "ORDER" o
            LEFT JOIN CLIENT c ON o.USER_ID = c.USER_ID
            LEFT JOIN "USER" u ON c.USER_ID = u.USER_ID
            LEFT JOIN ADDRESS a ON o.ADDRESS_ID = a.ADDRESS_ID
            LEFT JOIN ORDER_POSITION op ON o.ORDER_ID = op.ORDER_ID
            LEFT JOIN DISH d ON op.DISH_ID = d.DISH_ID
            WHERE o.RESTAURANT_ID = $1
            GROUP BY o.ORDER_ID, u.USER_FNAME, u.USER_PHONE_NUMBER, 
                     a.ADDRESS_STREET, a.ADDRESS_HOUSE, a.ADDRESS_APARTMENT
            ORDER BY 
                CASE 
                    WHEN o.ORDER_STATUS = 'pending' THEN 1
                    WHEN o.ORDER_STATUS IN ('cooking', 'cookingDelay') THEN 2
                    WHEN o.ORDER_STATUS = 'ready' THEN 3
                    ELSE 4
                END,
                o.ORDER_DATE DESC, 
                o.ORDER_TIME_CONFIRM DESC
        `;
        
        const result = await pool.query(query, [req.params.id]);
        res.json(result.rows);
    } catch (error) {
        console.error('Ошибка получения заказов:', error);
        res.status(500).json({ error: 'Ошибка получения заказов' });
    }
});

// курьер (модифицирован под JOIN с USER)
app.get('/api/couriers/:id', async (req, res) => {
    try {
        const query = `
            SELECT K.USER_ID as KOURIER_ID, u.USER_PHONE_NUMBER as KOURIER_PHONE_NUMBER
            FROM KOURIER K
            JOIN "USER" u ON K.USER_ID = u.USER_ID
            WHERE K.USER_ID = $1
        `;
        
        const result = await pool.query(query, [req.params.id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Курьер не найден' });
        }
        
        const courier = result.rows[0];
        const phone = courier.kourier_phone_number;
        let formattedPhone = phone;
        
        if (phone && phone.length === 10) {
            formattedPhone = `+7 (${phone.slice(0,3)}) ${phone.slice(3,6)}-${phone.slice(6,8)}-${phone.slice(8)}`;
        }
        
        res.json({
            id: courier.kourier_id,
            phone: formattedPhone,
            originalPhone: phone
        });
        
    } catch (error) {
        console.error('Ошибка получения данных курьера:', error);
        res.status(500).json({ error: 'Ошибка получения данных курьера' });
    }
});

// API для обновления статуса заказа
app.put('/api/orders/:id/status', async (req, res) => {
    try {
        await pool.query(
            'UPDATE "ORDER" SET ORDER_STATUS = $1 WHERE ORDER_ID = $2',
            [req.body.status, req.params.id]
        );
        res.json({ success: true });
    } catch (error) {
        console.error('Ошибка:', error);
        res.status(500).json({ error: 'Ошибка обновления статуса' });
    }
});

// API для получения статистики
app.get('/api/restaurants/:id/statistics', async (req, res) => {
    try {
        const ordersCount = await pool.query(
            'SELECT COUNT(*) FROM "ORDER" WHERE RESTAURANT_ID = $1',
            [req.params.id]
        );
        
        const revenue = await pool.query(`
            SELECT SUM(ORDER_TOTAL_COST) 
            FROM "ORDER" 
            WHERE RESTAURANT_ID = $1 
            AND ORDER_STATUS = 'delivered'
        `, [req.params.id]);
        
        const popularDish = await pool.query(`
            SELECT d.DISH_NAME, SUM(op.POSITION_INCOUNT) as total_count
            FROM ORDER_POSITION op
            JOIN DISH d ON op.DISH_ID = d.DISH_ID
            JOIN "ORDER" o ON op.ORDER_ID = o.ORDER_ID
            WHERE o.RESTAURANT_ID = $1
            GROUP BY d.DISH_NAME
            ORDER BY total_count DESC
            LIMIT 1
        `, [req.params.id]);
        
        res.json({
            totalOrders: parseInt(ordersCount.rows[0].count),
            totalRevenue: parseFloat(revenue.rows[0].sum || 0),
            popularDish: popularDish.rows[0]?.dish_name || null
        });
    } catch (error) {
        console.error('Ошибка:', error);
        res.status(500).json({ error: 'Ошибка получения статистики' });
    }
});

// Регистрация клиента CTI
app.post('/api/clients/register', async (req, res) => {
    try {
        const { login, name, email, password, phone } = req.body;
        
        const existingByLogin = await pool.query(
            'SELECT 1 FROM "USER" WHERE USER_LOGIN = $1',
            [login]
        );
        if (existingByLogin.rows.length > 0) {
            return res.status(400).json({ error: 'Пользователь с таким логином уже существует' });
        }
        
        const existingByPhone = await pool.query(
            'SELECT 1 FROM "USER" WHERE USER_PHONE_NUMBER = $1',
            [phone]
        );
        if (existingByPhone.rows.length > 0) {
            return res.status(400).json({ error: 'Пользователь с таким номером телефона уже существует' });
        }
        
        const existingByEmail = await pool.query(
            'SELECT 1 FROM "USER" WHERE USER_EMAIL = $1',
            [email]
        );
        if (existingByEmail.rows.length > 0) {
            return res.status(400).json({ error: 'Пользователь с таким email уже существует' });
        }
        
        const query = `
            INSERT INTO "USER" (USER_LOGIN, USER_PASSWORD, USER_FNAME, USER_PHONE_NUMBER, USER_EMAIL)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING USER_ID
        `;
        
        const result = await pool.query(query, [
            login,
            password,
            name,
            phone,
            email
        ]);
        
        const userId = result.rows[0].user_id;
        
        await pool.query(`
            INSERT INTO CLIENT (USER_ID)
            VALUES ($1)
        `, [userId]);
        
        res.json({ success: true, clientId: userId });
    } catch (error) {
        console.error('Ошибка регистрации клиента:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера при регистрации' });
    }
});

// Вход клиента (С доступом к данным через JOIN)
app.post('/api/clients/login', async (req, res) => {
    try {
        const { login, password } = req.body;
        
        const checkLogin = await pool.query(
            'SELECT 1 FROM CLIENT c JOIN "USER" u ON c.USER_ID = u.USER_ID WHERE u.USER_LOGIN = $1',
            [login]
        );
        
        if (checkLogin.rows.length === 0) {
            return res.status(401).json({ error: 'Пользователь с таким логином не найден' });
        }
        
        const query = `
            SELECT u.USER_ID, u.USER_FNAME, u.USER_PASSWORD 
            FROM CLIENT c
            JOIN "USER" u ON c.USER_ID = u.USER_ID
            WHERE u.USER_LOGIN = $1
        `;
        
        const result = await pool.query(query, [login]);
        const client = result.rows[0];
        
        if (password !== client.user_password) {
            return res.status(401).json({ error: 'Неверный пароль' });
        }
        
        res.json({ 
            clientId: client.user_id, 
            clientName: client.user_fname 
        });
    } catch (error) {
        console.error('Ошибка входа:', error);
        res.status(500).json({ error: 'Внутренняя ошибка сервера при входе' });
    }
});

// Получение данных клиента (С доступом к данным через JOIN)
app.get('/api/clients/:id', async (req, res) => {
    try {
        const query = `
            SELECT u.USER_ID, u.USER_LOGIN, u.USER_FNAME, u.USER_PHONE_NUMBER, u.USER_EMAIL 
            FROM CLIENT c 
            JOIN "USER" u ON c.USER_ID = u.USER_ID 
            WHERE c.USER_ID = $1
        `;
        const result = await pool.query(query, [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Клиент не найден' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Ошибка:', error);
        res.status(500).json({ error: 'Ошибка получения данных' });
    }
});

// Получение списка ресторанов (кроме технического)
app.get('/api/restaurants', async (req, res) => {
    try {
        const query = `
            SELECT r.* FROM RESTAURANT r
            JOIN ADDRESS a ON r.ADDRESS_ID = a.ADDRESS_ID
            WHERE NOT (a.ADDRESS_TOWN = 'Москва' 
                       AND a.ADDRESS_STREET = 'Тверская' 
                       AND a.ADDRESS_HOUSE = '1')
            ORDER BY r.RESTAURANT_NAME
        `;
        const result = await pool.query(query);
        res.json(result.rows);
    } catch (error) {
        console.error('Ошибка:', error);
        res.status(500).json({ error: 'Ошибка получения ресторанов' });
    }
});

// Создание заказа клиентом
app.post('/api/orders/create', async (req, res) => {
    const clientDb = await pool.connect();
    try {
        const { client_id, restaurant_id, address_id, dishes } = req.body;
        
        const restaurantCheck = await clientDb.query(`
            SELECT RESTAURANT_OPENING_HOURS, RESTAURANT_CLOSING_HOURS 
            FROM RESTAURANT WHERE RESTAURANT_ID = $1
        `, [restaurant_id]);
        
        if (restaurantCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Ресторан не найден' });
        }
        
        const r = restaurantCheck.rows[0];
        
        const timeToMinutes = (t) => {
            if (!t) return 0;
            if (typeof t === 'object') {
                return (t.hours || 0) * 60 + (t.minutes || 0);
            }
            const parts = t.toString().split(':');
            return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
        };
        
        const tzOptions = { timeZone: 'Europe/Moscow', hour: '2-digit', minute: '2-digit', hour12: false };
        const currentTimeStr = new Date().toLocaleTimeString('ru-RU', tzOptions);
        
        const currentMin = timeToMinutes(currentTimeStr);
        const openMin = timeToMinutes(r.restaurant_opening_hours);
        const closeMin = timeToMinutes(r.restaurant_closing_hours);
        
        let isOpen = false;
        if (openMin <= closeMin) {
            isOpen = (currentMin >= openMin && currentMin <= closeMin);
        } else {
            isOpen = (currentMin >= openMin || currentMin <= closeMin);
        }
        
        if (!isOpen) {
            return res.status(400).json({ error: 'Ресторан сейчас не работает' });
        }
        
        await clientDb.query('BEGIN');
        
        const orderResult = await clientDb.query(`
            INSERT INTO "ORDER" (
                USER_ID, 
                RESTAURANT_ID, 
                ADDRESS_ID, 
                ORDER_STATUS, 
                ORDER_TIME_CONFIRM, 
                ORDER_TOTAL_COST, 
                ORDER_DATE
            ) VALUES ($1, $2, $3, 'pending', (NOW() AT TIME ZONE 'Europe/Moscow')::time, 0, CURRENT_DATE)
            RETURNING ORDER_ID
        `, [client_id, restaurant_id, address_id]);
        
        const orderId = orderResult.rows[0].order_id;
        
        let totalCost = 0;
        for (const dish of dishes) {
            await clientDb.query(`
                INSERT INTO ORDER_POSITION (ORDER_ID, DISH_ID, POSITION_INCOUNT, POSITION_INTIME_PRICE)
                VALUES ($1, $2, $3, $4)
            `, [orderId, dish.dish_id, dish.count, dish.price]);
            totalCost += dish.count * dish.price;
        }
        
        await clientDb.query(`
            UPDATE "ORDER" SET ORDER_TOTAL_COST = $1 WHERE ORDER_ID = $2
        `, [totalCost, orderId]);
        
        await clientDb.query('COMMIT');
        res.json({ success: true, order_id: orderId });
        
    } catch (error) {
        await clientDb.query('ROLLBACK');
        console.error('Ошибка создания заказа:', error);
        res.status(500).json({ error: error.message || 'Ошибка создания заказа' });
    } finally {
        clientDb.release();
    }
});

// Получение адресов клиента
app.get('/api/clients/:id/addresses', async (req, res) => {
    try {
        const query = `
            SELECT a.* FROM ADDRESS a
            JOIN "use" u ON a.ADDRESS_ID = u.ADDRESS_ID
            WHERE u.USER_ID = $1
        `;
        const result = await pool.query(query, [req.params.id]);
        res.json(result.rows);
    } catch (error) {
        console.error('Ошибка:', error);
        res.status(500).json({ error: 'Ошибка получения адресов' });
    }
});

// Добавление адреса клиента
app.post('/api/clients/:id/addresses', async (req, res) => {
    const clientDb = await pool.connect();
    try {
        await clientDb.query('BEGIN');
        
        const existing = await clientDb.query(`
            SELECT ADDRESS_ID FROM ADDRESS 
            WHERE ADDRESS_TOWN = $1 AND ADDRESS_STREET = $2 AND ADDRESS_HOUSE = $3
            AND (ADDRESS_APARTMENT = $4 OR ($4 IS NULL AND ADDRESS_APARTMENT IS NULL))
        `, [req.body.city, req.body.street, req.body.house, req.body.apartment || null]);
        
        let addressId;
        if (existing.rows.length > 0) {
            addressId = existing.rows[0].address_id;
        } else {
            const addressResult = await clientDb.query(`
                INSERT INTO ADDRESS (ADDRESS_TOWN, ADDRESS_STREET, ADDRESS_HOUSE, ADDRESS_APARTMENT, ADDRESS_DESCRIPTION)
                VALUES ($1, $2, $3, $4, $5) RETURNING ADDRESS_ID
            `, [req.body.city, req.body.street, req.body.house, req.body.apartment || null, req.body.description || null]);
            addressId = addressResult.rows[0].address_id;
        }
        
        await clientDb.query(`
            INSERT INTO "use" (USER_ID, ADDRESS_ID)
            VALUES ($1, $2)
            ON CONFLICT DO NOTHING
        `, [req.params.id, addressId]);
        
        await clientDb.query('COMMIT');
        res.json({ success: true, address_id: addressId });
    } catch (error) {
        await clientDb.query('ROLLBACK');
        console.error('Ошибка:', error);
        res.status(500).json({ error: 'Ошибка добавляния адреса' });
    } finally {
        clientDb.release();
    }
});

// Удаление адреса
app.delete('/api/clients/:id/addresses/:addressId', async (req, res) => {
    try {
        await pool.query('DELETE FROM "use" WHERE USER_ID = $1 AND ADDRESS_ID = $2', 
            [req.params.id, req.params.addressId]);
        res.json({ success: true });
    } catch (error) {
        console.error('Ошибка:', error);
        res.status(500).json({ error: 'Ошибка удаления адреса' });
    }
});

// Текущие заказы клиента
app.get('/api/clients/:id/orders/current', async (req, res) => {
    try {
        const query = `
            SELECT o.*, r.RESTAURANT_NAME
            FROM "ORDER" o
            JOIN RESTAURANT r ON o.RESTAURANT_ID = r.RESTAURANT_ID
            WHERE o.USER_ID = $1 
            AND o.ORDER_STATUS NOT IN ('delivered', 'cancelled')
            ORDER BY o.ORDER_DATE DESC, o.ORDER_TIME_CONFIRM DESC
        `;
        const result = await pool.query(query, [req.params.id]);
        res.json(result.rows);
    } catch (error) {
        console.error('Ошибка:', error);
        res.status(500).json({ error: 'Ошибка получения заказов' });
    }
});

// История заказов клиента
app.get('/api/clients/:id/orders/history', async (req, res) => {
    try {
        const query = `
            SELECT o.*, r.RESTAURANT_NAME
            FROM "ORDER" o
            JOIN RESTAURANT r ON o.RESTAURANT_ID = r.RESTAURANT_ID
            WHERE o.USER_ID = $1 
            AND o.ORDER_STATUS IN ('delivered', 'cancelled')
            ORDER BY o.ORDER_DATE DESC, o.ORDER_TIME_CONFIRM DESC
        `;
        const result = await pool.query(query, [req.params.id]);
        res.json(result.rows);
    } catch (error) {
        console.error('Ошибка:', error);
        res.status(500).json({ error: 'Ошибка получения истории' });
    }
});

// Получение деталей заказа (С доступом к данным через JOIN)
app.get('/api/orders/:id', async (req, res) => {
    try {
        const orderResult = await pool.query(`
            SELECT o.*, r.RESTAURANT_NAME, u.USER_FNAME as client_name, a.ADDRESS_STREET, a.ADDRESS_HOUSE
            FROM "ORDER" o
            LEFT JOIN RESTAURANT r ON o.RESTAURANT_ID = r.RESTAURANT_ID
            LEFT JOIN CLIENT c ON o.USER_ID = c.USER_ID
            LEFT JOIN "USER" u ON c.USER_ID = u.USER_ID
            LEFT JOIN ADDRESS a ON o.ADDRESS_ID = a.ADDRESS_ID
            WHERE o.ORDER_ID = $1
        `, [req.params.id]);
        
        if (orderResult.rows.length === 0) {
            return res.status(404).json({ error: 'Заказ не найден' });
        }
        
        const dishesResult = await pool.query(`
            SELECT d.DISH_NAME, op.POSITION_INCOUNT, op.POSITION_INTIME_PRICE
            FROM ORDER_POSITION op
            JOIN DISH d ON op.DISH_ID = d.DISH_ID
            WHERE op.ORDER_ID = $1
        `, [req.params.id]);
        
        const order = orderResult.rows[0];
        order.dishes = dishesResult.rows;
        
        res.json(order);
    } catch (error) {
        console.error('Ошибка:', error);
        res.status(500).json({ error: 'Ошибка получения заказа' });
    }
});

// API для проверки прав mainadmin
app.post('/api/admin/verify', async (req, res) => {
    try {
        const { login, password } = req.body;
        
        const query = `
            SELECT u.USER_ID, u.USER_PASSWORD, m.MANAGER_ROLE
            FROM MANAGER m
            JOIN "USER" u ON m.USER_ID = u.USER_ID
            WHERE u.USER_LOGIN = $1 AND m.MANAGER_ROLE = 'mainadmin'
        `;
        
        const result = await pool.query(query, [login]);
        
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Недостаточно прав' });
        }
        
        if (password !== result.rows[0].user_password) {
            return res.status(401).json({ error: 'Неверный пароль' });
        }
        
        res.json({ success: true });
        
    } catch (error) {
        console.error('Ошибка проверки прав:', error);
        res.status(500).json({ error: 'Ошибка проверки прав' });
    }
});

// API для смены пароля менеджера ресторана
app.post('/api/manager/change-password', async (req, res) => {
    try {
        const { restaurantId, newPassword } = req.body;
        
        const managerQuery = `
            SELECT m.USER_ID, u.USER_PASSWORD
            FROM MANAGER m
            JOIN "USER" u ON m.USER_ID = u.USER_ID
            WHERE m.RESTAURANT_ID = $1 AND m.MANAGER_ROLE = 'admin'
        `;
        
        const managerResult = await pool.query(managerQuery, [restaurantId]);
        
        if (managerResult.rows.length === 0) {
            return res.status(404).json({ error: 'Менеджер не найден' });
        }
        
        await pool.query(
            'UPDATE "USER" SET USER_PASSWORD = $1 WHERE USER_ID = $2',
            [newPassword, managerResult.rows[0].user_id]
        );
        
        res.json({ success: true });
        
    } catch (error) {
        console.error('Ошибка смены пароля:', error);
        res.status(500).json({ error: 'Ошибка смены пароля' });
    }
});

// Проверка роли менеджера
app.post('/api/managers/role', async (req, res) => {
    try {
        const { restaurantId, login } = req.body;
        
        const query = `
            SELECT m.MANAGER_ROLE 
            FROM MANAGER m
            JOIN "USER" u ON m.USER_ID = u.USER_ID
            WHERE m.RESTAURANT_ID = $1 AND u.USER_LOGIN = $2
        `;
        
        const result = await pool.query(query, [restaurantId, login]);
        
        if (result.rows.length > 0) {
            res.json({ role: result.rows[0].manager_role });
        } else {
            res.json({ role: 'ordinary' });
        }
    } catch (error) {
        console.error('Ошибка проверки роли:', error);
        res.status(500).json({ error: 'Ошибка проверки роли' });
    }
});

// Получение списка менеджеров ресторана
app.get('/api/restaurants/:id/managers', async (req, res) => {
    try {
        const query = `
            SELECT u.USER_ID, u.USER_LOGIN, u.USER_FNAME, u.USER_PHONE_NUMBER, u.USER_EMAIL, m.MANAGER_ROLE
            FROM MANAGER m
            JOIN "USER" u ON m.USER_ID = u.USER_ID
            WHERE m.RESTAURANT_ID = $1
            ORDER BY 
                CASE WHEN m.MANAGER_ROLE = 'mainadmin' THEN 1
                     WHEN m.MANAGER_ROLE = 'admin' THEN 2
                     ELSE 3 END,
                u.USER_LOGIN
        `;
        
        const result = await pool.query(query, [req.params.id]);
        res.json(result.rows);
    } catch (error) {
        console.error('Ошибка получения менеджеров:', error);
        res.status(500).json({ error: 'Ошибка получения списка менеджеров' });
    }
});

// Добавление менеджера
app.post('/api/restaurants/:id/managers', async (req, res) => {
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        
        const restaurantId = req.params.id;
        const { login, name, phone, email, password, role } = req.body;
        
        let userId;
        let isNewUser = false;
        
        const existingUserByLogin = await client.query(
            'SELECT USER_ID, USER_PASSWORD, USER_FNAME, USER_PHONE_NUMBER, USER_EMAIL FROM "USER" WHERE USER_LOGIN = $1',
            [login]
        );
        
        if (existingUserByLogin.rows.length > 0) {
            const existingUser = existingUserByLogin.rows[0];
            userId = existingUser.user_id;
            
            const mismatches = [];
            
            if (existingUser.user_fname !== name) {
                mismatches.push('имя');
            }
            
            if (existingUser.user_phone_number !== phone) {
                mismatches.push('телефон');
            }
            
            if (existingUser.user_email !== email) {
                mismatches.push('email');
            }
            
            if (mismatches.length > 0) {
                await client.query('ROLLBACK');
                const mismatchText = mismatches.join(', ');
                return res.status(409).json({ 
                    error: `Пользователь с логином "${login}" уже существует в системе, но введённые данные не совпадают`,
                    details: {
                        message: `Не совпадает: ${mismatchText}. Пожалуйста, введите данные точно как в системе или используйте другой логин.`
                    }
                });
            }
            
            const existingManager = await client.query(
                'SELECT 1 FROM MANAGER WHERE USER_ID = $1 AND RESTAURANT_ID = $2',
                [userId, restaurantId]
            );
            
            if (existingManager.rows.length > 0) {
                await client.query('ROLLBACK');
                return res.status(409).json({ 
                    error: `Пользователь "${login}" уже является менеджером этого ресторана`
                });
            }
        } else {
            const existingUserByPhone = await client.query(
                'SELECT USER_LOGIN FROM "USER" WHERE USER_PHONE_NUMBER = $1',
                [phone]
            );
            
            if (existingUserByPhone.rows.length > 0) {
                await client.query('ROLLBACK');
                return res.status(409).json({ 
                    error: 'Пользователь с таким номером телефона уже существует в системе',
                    details: {
                        message: 'Используйте существующий логин этого пользователя для добавления его как менеджера, или укажите другой номер телефона.'
                    }
                });
            }
            
            const existingUserByEmail = await client.query(
                'SELECT USER_LOGIN FROM "USER" WHERE USER_EMAIL = $1',
                [email]
            );
            
            if (existingUserByEmail.rows.length > 0) {
                await client.query('ROLLBACK');
                return res.status(409).json({ 
                    error: 'Пользователь с таким email уже существует в системе',
                    details: {
                        message: 'Используйте существующий логин этого пользователя для добавления его как менеджера, или укажите другой email.'
                    }
                });
            }
            
            const userResult = await client.query(`
                INSERT INTO "USER" (USER_LOGIN, USER_PASSWORD, USER_FNAME, USER_PHONE_NUMBER, USER_EMAIL)
                VALUES ($1, $2, $3, $4, $5)
                RETURNING USER_ID
            `, [login, password, name, phone, email]);
            
            userId = userResult.rows[0].user_id;
            isNewUser = true;
        }
        
        await client.query(`
            INSERT INTO MANAGER (USER_ID, RESTAURANT_ID, MANAGER_ROLE)
            VALUES ($1, $2, $3)
        `, [userId, restaurantId, role || 'ordinary']);
        
        await client.query('COMMIT');
        
        res.json({ 
            success: true, 
            managerId: userId,
            isNewUser: isNewUser,
            message: isNewUser ? 'Менеджер успешно создан' : 'Пользователь добавлен как менеджер ресторана'
        });
        
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Ошибка добавления менеджера:', error);
        
        if (error.code === '23505') {
            res.status(409).json({ error: 'Пользователь с такими данными уже существует в системе' });
        } else {
            res.status(500).json({ error: error.message || 'Ошибка добавления менеджера' });
        }
    } finally {
        client.release();
    }
});

// Удаление менеджера (только обычных, не админов)
app.delete('/api/managers/:id', async (req, res) => {
    try {
        const managerId = req.params.id;
        const { restaurantId } = req.body;
        
        const managerCheck = await pool.query(
            'SELECT MANAGER_ROLE FROM MANAGER WHERE USER_ID = $1 AND RESTAURANT_ID = $2',
            [managerId, restaurantId]
        );
        
        if (managerCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Менеджер не найден' });
        }
        
        if (managerCheck.rows[0].manager_role === 'admin' || 
            managerCheck.rows[0].manager_role === 'mainadmin') {
            return res.status(403).json({ error: 'Нельзя удалить администратора ресторана' });
        }
        
        await pool.query(
            'DELETE FROM MANAGER WHERE USER_ID = $1 AND RESTAURANT_ID = $2',
            [managerId, restaurantId]
        );
        
        res.json({ success: true });
        
    } catch (error) {
        console.error('Ошибка удаления менеджера:', error);
        res.status(500).json({ error: 'Ошибка удаления менеджера' });
    }
});

app.post('/api/employees/register-as-client', async (req, res) => {
    try {
        const { login, password } = req.body;
        
        const managerQuery = `
            SELECT u.USER_ID, u.USER_PASSWORD, u.USER_FNAME, u.USER_PHONE_NUMBER, u.USER_EMAIL
            FROM MANAGER m
            JOIN "USER" u ON m.USER_ID = u.USER_ID
            WHERE u.USER_LOGIN = $1
        `;
        
        const managerResult = await pool.query(managerQuery, [login]);
        
        if (managerResult.rows.length === 0) {
            return res.status(404).json({ 
                error: 'Сотрудник с таким логином не найден. Убедитесь, что вы зарегистрированы как менеджер ресторана.' 
            });
        }
        
        const user = managerResult.rows[0];
        
        if (password !== user.user_password) {
            return res.status(401).json({ error: 'Неверный пароль' });
        }
        
        const existingClient = await pool.query(
            'SELECT 1 FROM CLIENT WHERE USER_ID = $1',
            [user.user_id]
        );
        
        if (existingClient.rows.length > 0) {
            return res.status(409).json({ 
                error: 'Вы уже зарегистрированы как клиент. Используйте вход для клиентов.' 
            });
        }
        
        await pool.query(
            'INSERT INTO CLIENT (USER_ID) VALUES ($1)',
            [user.user_id]
        );
        
        res.json({ 
            success: true, 
            clientId: user.user_id,
            message: 'Вы успешно зарегистрированы как клиент'
        });
        
    } catch (error) {
        console.error('Ошибка регистрации сотрудника как клиента:', error);
        
        if (error.code === '23505') {
            res.status(409).json({ error: 'Вы уже зарегистрированы как клиент' });
        } else {
            res.status(500).json({ error: 'Внутренняя ошибка сервера' });
        }
    }
});

// Запуск сервера
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Сервер запущен на порту ${PORT}`);
    console.log(`Доступен по адресу: http://localhost:${PORT}`);
});