
-- USER
CREATE TABLE IF NOT EXISTS "USER" (
    USER_ID              SERIAL               NOT NULL,
    USER_LOGIN           VARCHAR(100)         NOT NULL,
    USER_PASSWORD        VARCHAR(100)         NOT NULL,
    USER_FNAME           VARCHAR(200)         NOT NULL,
    USER_PHONE_NUMBER    CHAR(10)             NOT NULL,
    USER_EMAIL           VARCHAR(200)         NOT NULL,
    CONSTRAINT PK_USER PRIMARY KEY (USER_ID),
    CONSTRAINT AK_USER_LOGIN_USER UNIQUE (USER_LOGIN),
    CONSTRAINT AK_USER_EMAIL_USER UNIQUE (USER_EMAIL)
);

-- ADDRESS
CREATE TABLE IF NOT EXISTS ADDRESS (
    ADDRESS_ID           SERIAL               NOT NULL,
    ADDRESS_TOWN         VARCHAR(200)         NOT NULL,
    ADDRESS_STREET       VARCHAR(200)         NOT NULL,
    ADDRESS_HOUSE        VARCHAR(100)         NOT NULL,
    ADDRESS_DOOR         INT2                 NULL,
    ADDRESS_APARTMENT    INT2                 NULL,
    ADDRESS_DESCRIPTION  VARCHAR(400)         NULL,
    CONSTRAINT PK_ADDRESS PRIMARY KEY (ADDRESS_ID)
);

-- CLIENT
CREATE TABLE IF NOT EXISTS CLIENT (
    USER_ID              INTEGER              NOT NULL,
    CONSTRAINT PK_CLIENT PRIMARY KEY (USER_ID)
);

-- KOURIER
CREATE TABLE IF NOT EXISTS KOURIER (
    USER_ID              INTEGER              NOT NULL,
    KOURIER_STATUS       VARCHAR(100)         NOT NULL DEFAULT 'свободен',
    CONSTRAINT PK_KOURIER PRIMARY KEY (USER_ID)
);

-- RESTAURANT
CREATE TABLE IF NOT EXISTS RESTAURANT (
    RESTAURANT_ID        SERIAL               NOT NULL,
    ADDRESS_ID           INT4                 NOT NULL,
    RESTAURANT_NAME      VARCHAR(200)         NOT NULL,
    RESTAURANT_PHONE_NUMBER CHAR(10)          NOT NULL,
    RESTAURANT_OPENING_HOURS TIME             NOT NULL,
    RESTAURANT_CLOSING_HOURS TIME             NOT NULL,
    CONSTRAINT PK_RESTAURANT PRIMARY KEY (RESTAURANT_ID)
);

-- MANAGER
CREATE TABLE IF NOT EXISTS MANAGER (
    USER_ID              INTEGER              NOT NULL,
    RESTAURANT_ID        INT4                 NOT NULL,
    MANAGER_ROLE         VARCHAR(10)          NOT NULL DEFAULT 'admin',
    CONSTRAINT PK_MANAGER PRIMARY KEY (USER_ID)
);

-- DISH
CREATE TABLE IF NOT EXISTS DISH (
    DISH_ID              SERIAL               NOT NULL,
    RESTAURANT_ID        INT4                 NOT NULL,
    DISH_NAME            VARCHAR(200)         NOT NULL,
    DISH_CONTENT         VARCHAR(400)         NOT NULL,
    DISH_PRICE           DECIMAL(8,2)         NOT NULL,
    DISH_COOKING_TIME    INTERVAL             NOT NULL,
    DISH_TYPE            VARCHAR(200)         NOT NULL,
    DISH_NATIONALITY     VARCHAR(200)         NOT NULL,
    CONSTRAINT PK_DISH PRIMARY KEY (DISH_ID)
);

-- TRANSPORT
CREATE TABLE IF NOT EXISTS TRANSPORT (
    TRANSPORT_ID         SERIAL               NOT NULL,
    USER_ID              INT4                 NULL,
    TRANSPORT_CAPACITY   FLOAT8               NOT NULL,
    TRANSPORT_SPEED      INT4                 NOT NULL,
    CONSTRAINT PK_TRANSPORT PRIMARY KEY (TRANSPORT_ID)
);

-- ORDER
CREATE TABLE IF NOT EXISTS "ORDER" (
    ORDER_ID             SERIAL               NOT NULL,
    ADDRESS_ID           INT4                 NOT NULL,
    RESTAURANT_ID        INT4                 NOT NULL,
    USER_ID              INT4                 NOT NULL,
    KOU_USER_ID          INT4                 NULL,
    ORDER_STATUS         VARCHAR(12)          NOT NULL DEFAULT 'pending',
    ORDER_TIME_CONFIRM   TIME                 NOT NULL,
    ORDER_TOTAL_COST     DECIMAL(8,2)         NOT NULL DEFAULT 0,
    ORDER_DATE           DATE                 NOT NULL,
    CONSTRAINT PK_ORDER PRIMARY KEY (ORDER_ID)
);

-- ORDER_POSITION
CREATE TABLE IF NOT EXISTS ORDER_POSITION (
    POSITION_ID          SERIAL               NOT NULL,
    DISH_ID              INT4                 NOT NULL,
    ORDER_ID             INT4                 NOT NULL,
    POSITION_INCOUNT     INT2                 NOT NULL,
    POSITION_INTIME_PRICE DECIMAL(8,2)        NOT NULL,
    CONSTRAINT PK_ORDER_POSITION PRIMARY KEY (POSITION_ID)
);

-- USE
CREATE TABLE IF NOT EXISTS "use" (
    USER_ID              INTEGER              NOT NULL,
    ADDRESS_ID           INT4                 NOT NULL,
    CONSTRAINT PK_USE PRIMARY KEY (USER_ID, ADDRESS_ID)
);

ALTER TABLE CLIENT ADD CONSTRAINT FK_CLIENT_IS_A_USER 
    FOREIGN KEY (USER_ID) REFERENCES "USER" (USER_ID) ON DELETE CASCADE;

ALTER TABLE KOURIER ADD CONSTRAINT FK_KOURIER_IS_A_USER 
    FOREIGN KEY (USER_ID) REFERENCES "USER" (USER_ID) ON DELETE CASCADE;

ALTER TABLE MANAGER ADD CONSTRAINT FK_MANAGER_IS_A_USER 
    FOREIGN KEY (USER_ID) REFERENCES "USER" (USER_ID) ON DELETE CASCADE;

ALTER TABLE MANAGER ADD CONSTRAINT FK_MANAGER_WORKING_RESTAURA 
    FOREIGN KEY (RESTAURANT_ID) REFERENCES RESTAURANT (RESTAURANT_ID) ON DELETE CASCADE;

ALTER TABLE DISH ADD CONSTRAINT FK_DISH_CAN_COOK_RESTAURA 
    FOREIGN KEY (RESTAURANT_ID) REFERENCES RESTAURANT (RESTAURANT_ID) ON DELETE CASCADE;

ALTER TABLE RESTAURANT ADD CONSTRAINT FK_RESTAURA_LOCATED_ADDRESS 
    FOREIGN KEY (ADDRESS_ID) REFERENCES ADDRESS (ADDRESS_ID) ON DELETE CASCADE;

ALTER TABLE TRANSPORT ADD CONSTRAINT FK_TRANSPOR_USES_KOURIER 
    FOREIGN KEY (USER_ID) REFERENCES KOURIER (USER_ID) ON DELETE SET NULL;

ALTER TABLE "ORDER" ADD CONSTRAINT FK_ORDER_CONFIRMS_CLIENT 
    FOREIGN KEY (USER_ID) REFERENCES CLIENT (USER_ID) ON DELETE RESTRICT;

ALTER TABLE "ORDER" ADD CONSTRAINT FK_ORDER_COOKED_RESTAURA 
    FOREIGN KEY (RESTAURANT_ID) REFERENCES RESTAURANT (RESTAURANT_ID) ON DELETE RESTRICT;

ALTER TABLE "ORDER" ADD CONSTRAINT FK_ORDER_PICKS_KOURIER 
    FOREIGN KEY (KOU_USER_ID) REFERENCES KOURIER (USER_ID) ON DELETE SET NULL;

ALTER TABLE "ORDER" ADD CONSTRAINT FK_ORDER_SENT_ADDRESS 
    FOREIGN KEY (ADDRESS_ID) REFERENCES ADDRESS (ADDRESS_ID) ON DELETE RESTRICT;

ALTER TABLE ORDER_POSITION ADD CONSTRAINT FK_ORDER_PO_CONSISTS_ORDER 
    FOREIGN KEY (ORDER_ID) REFERENCES "ORDER" (ORDER_ID) ON DELETE CASCADE;

ALTER TABLE ORDER_POSITION ADD CONSTRAINT FK_ORDER_PO_CONTAINS_DISH 
    FOREIGN KEY (DISH_ID) REFERENCES DISH (DISH_ID) ON DELETE RESTRICT;

ALTER TABLE "use" ADD CONSTRAINT FK_USE_USE_ADDRESS 
    FOREIGN KEY (ADDRESS_ID) REFERENCES ADDRESS (ADDRESS_ID) ON DELETE CASCADE;

ALTER TABLE "use" ADD CONSTRAINT FK_USE_USE_CLIENT 
    FOREIGN KEY (USER_ID) REFERENCES CLIENT (USER_ID) ON DELETE CASCADE;

create unique index ADDRESS_PK on ADDRESS (ADDRESS_ID);
create unique index CLIENT_PK on CLIENT (USER_ID);
create unique index DISH_PK on DISH (DISH_ID);
create unique index KOURIER_PK on KOURIER (USER_ID);
create unique index MANAGER_PK on MANAGER (USER_ID);
create unique index ORDER_PK on "ORDER" (ORDER_ID);
create unique index ORDER_POSITION_PK on ORDER_POSITION (POSITION_ID);
create unique index RESTAURANT_PK on RESTAURANT (RESTAURANT_ID);
create unique index TRANSPORT_PK on TRANSPORT (TRANSPORT_ID);
create unique index USER_PK on "USER" (USER_ID);
create unique index use_PK on "use" (USER_ID, ADDRESS_ID);

create index can_cook_FK on DISH (RESTAURANT_ID);
create index working_FK on MANAGER (RESTAURANT_ID);
create index confirms_FK on "ORDER" (USER_ID);
create index sent_FK on "ORDER" (ADDRESS_ID);
create index cooked_FK on "ORDER" (RESTAURANT_ID);
create index picks_FK on "ORDER" (KOU_USER_ID);
create index contains_FK on ORDER_POSITION (DISH_ID);
create index consists_FK on ORDER_POSITION (ORDER_ID);
create index located_FK on RESTAURANT (ADDRESS_ID);
create index uses_FK on TRANSPORT (USER_ID);
create index use_FK on "use" (USER_ID);
create index use_FK2 on "use" (ADDRESS_ID);

CREATE INDEX IF NOT EXISTS idx_order_status ON "ORDER" (ORDER_STATUS);
CREATE INDEX IF NOT EXISTS idx_order_date ON "ORDER" (ORDER_DATE DESC);
CREATE INDEX IF NOT EXISTS idx_kourier_status ON KOURIER (KOURIER_STATUS);
CREATE INDEX IF NOT EXISTS idx_dish_type ON DISH (DISH_TYPE);
CREATE INDEX IF NOT EXISTS idx_order_position_order_dish  ON ORDER_POSITION (ORDER_ID, DISH_ID);

WITH 
inserted_address AS (
    INSERT INTO ADDRESS (address_town, address_street, address_house, address_door, address_apartment, address_description) 
    VALUES ('Москва', 'Тверская', '1', NULL, NULL, 'Главный офис Global')
    RETURNING address_id
),

inserted_restaurant AS (
    INSERT INTO RESTAURANT (address_id, restaurant_name, restaurant_phone_number, restaurant_opening_hours, restaurant_closing_hours) 
    SELECT address_id, 'Global', '4951234567', '10:00:00', '23:00:00'
    FROM inserted_address
    RETURNING restaurant_id
),

inserted_user AS (
    INSERT INTO "USER" (user_login, user_password, user_fname, user_phone_number, user_email) 
    VALUES ('global_admin', '1234qq', 'Главный Администратор Global', '4951111111', 'admin@global.ru')
    RETURNING user_id
)

INSERT INTO MANAGER (user_id, restaurant_id, manager_role) 
SELECT 
    (SELECT user_id FROM inserted_user),
    (SELECT restaurant_id FROM inserted_restaurant),
    'mainadmin';

CREATE OR REPLACE PROCEDURE public.create_unconfirmed_order(
    IN p_client_id integer, 
    IN p_restaurant_id integer, 
    IN p_address_id integer, 
    OUT p_order_id integer
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM CLIENT WHERE USER_ID = p_client_id) THEN
        RAISE EXCEPTION 'Клиент с ID % не найден', p_client_id;
    END IF;
        
    IF NOT EXISTS(SELECT 1 FROM ADDRESS WHERE ADDRESS_ID = p_address_id) THEN
        RAISE EXCEPTION 'Адрес с ID % не найден', p_address_id;
    END IF;
        
    IF NOT EXISTS(SELECT 1 FROM RESTAURANT WHERE RESTAURANT_ID = p_restaurant_id) THEN
        RAISE EXCEPTION 'Ресторан с ID % не найден', p_restaurant_id;
    END IF;
        
    IF EXISTS(
        SELECT 1 FROM RESTAURANT 
        WHERE RESTAURANT_ID = p_restaurant_id 
        AND (
            (RESTAURANT_CLOSING_HOURS >= RESTAURANT_OPENING_HOURS 
             AND (CURRENT_TIME < RESTAURANT_OPENING_HOURS 
                  OR CURRENT_TIME > RESTAURANT_CLOSING_HOURS))
            OR
            (RESTAURANT_CLOSING_HOURS < RESTAURANT_OPENING_HOURS 
             AND CURRENT_TIME < RESTAURANT_OPENING_HOURS 
             AND CURRENT_TIME > RESTAURANT_CLOSING_HOURS)
        )
    ) THEN
        RAISE EXCEPTION 
            'Ресторан не работает в текущее время. Рабочие часы: % - % (Текущее время: %)',
            (SELECT RESTAURANT_OPENING_HOURS FROM RESTAURANT WHERE RESTAURANT_ID = p_restaurant_id),
            (SELECT RESTAURANT_CLOSING_HOURS FROM RESTAURANT WHERE RESTAURANT_ID = p_restaurant_id),
            CURRENT_TIME;
    END IF;
        
    INSERT INTO "ORDER" (
        USER_ID,
        RESTAURANT_ID,
        ADDRESS_ID,
        KOU_USER_ID,
        ORDER_STATUS,
        ORDER_TIME_CONFIRM,
        ORDER_TOTAL_COST,
        ORDER_DATE
    ) VALUES (
        p_client_id,
        p_restaurant_id,
        p_address_id,
        NULL,
        'pending',
        CURRENT_TIME,
        0.00,
        CURRENT_DATE
    )
    RETURNING ORDER_ID INTO p_order_id;  
END;
$$;

CREATE OR REPLACE FUNCTION public.set_kourier_busy_on_assignment()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF OLD.KOU_USER_ID IS NULL OR OLD.KOU_USER_ID != NEW.KOU_USER_ID THEN
        UPDATE KOURIER 
        SET KOURIER_STATUS = 'занят'
        WHERE USER_ID = NEW.KOU_USER_ID;
    END IF;
    
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_order_total_cost()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_restaurant_id INTEGER;
    v_dish_restaurant_id INTEGER;
BEGIN
    IF TG_OP IN ('INSERT', 'UPDATE') THEN
        SELECT RESTAURANT_ID INTO v_restaurant_id
        FROM "ORDER" AS O
        WHERE O.ORDER_ID = NEW.ORDER_ID;
        
        SELECT RESTAURANT_ID INTO v_dish_restaurant_id
        FROM DISH AS D
        WHERE D.DISH_ID = NEW.DISH_ID;
        
        IF v_dish_restaurant_id != v_restaurant_id THEN
            RAISE EXCEPTION 
                'Блюдо ID % принадлежит ресторану ID %, а заказ ID % относится к ресторану ID %',
                NEW.DISH_ID, 
                v_dish_restaurant_id,
                NEW.ORDER_ID,
                v_restaurant_id;
        END IF;
    END IF;
    
    IF TG_OP = 'DELETE' THEN
        UPDATE "ORDER" AS O
        SET ORDER_TOTAL_COST = (
            SELECT COALESCE(SUM(OP.POSITION_INCOUNT * OP.POSITION_INTIME_PRICE), 0)
            FROM ORDER_POSITION AS OP
            WHERE OP.ORDER_ID = OLD.ORDER_ID
        )
        WHERE O.ORDER_ID = OLD.ORDER_ID;
        RETURN OLD;
        
    ELSIF TG_OP = 'UPDATE' THEN
        UPDATE "ORDER" AS O
        SET ORDER_TOTAL_COST = (
            SELECT COALESCE(SUM(OP.POSITION_INCOUNT * OP.POSITION_INTIME_PRICE), 0)
            FROM ORDER_POSITION AS OP
            WHERE OP.ORDER_ID = OLD.ORDER_ID
        )
        WHERE O.ORDER_ID = OLD.ORDER_ID;
        RETURN NEW;
        
    ELSE 
        UPDATE "ORDER" AS O
        SET ORDER_TOTAL_COST = (
            SELECT COALESCE(SUM(OP.POSITION_INCOUNT * OP.POSITION_INTIME_PRICE), 0)
            FROM ORDER_POSITION AS OP
            WHERE OP.ORDER_ID = NEW.ORDER_ID
        )
        WHERE O.ORDER_ID = NEW.ORDER_ID;
        RETURN NEW;
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION auto_create_manager()
RETURNS TRIGGER AS $$
DECLARE
    new_user_id INTEGER;
BEGIN
    INSERT INTO "USER" (
        USER_LOGIN, 
        USER_PASSWORD, 
        USER_FNAME, 
        USER_PHONE_NUMBER, 
        USER_EMAIL
    ) VALUES (
        'manager_' || NEW.RESTAURANT_NAME,
        'admin123',
        'Менеджер ' || NEW.RESTAURANT_NAME,
        NEW.RESTAURANT_PHONE_NUMBER,
        'manager_' || NEW.RESTAURANT_ID || '@delivery.ru'
    )
    RETURNING USER_ID INTO new_user_id;
    
    INSERT INTO MANAGER (
        USER_ID, 
        RESTAURANT_ID, 
        MANAGER_ROLE
    ) VALUES (
        new_user_id,
        NEW.RESTAURANT_ID,
        'admin'
    );
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION delete_user_if_no_links()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_has_manager BOOLEAN;
    v_has_client BOOLEAN;
    v_has_kourier BOOLEAN;
BEGIN
    SELECT EXISTS(SELECT 1 FROM MANAGER WHERE USER_ID = OLD.USER_ID) INTO v_has_manager;
    SELECT EXISTS(SELECT 1 FROM CLIENT WHERE USER_ID = OLD.USER_ID) INTO v_has_client;
    SELECT EXISTS(SELECT 1 FROM KOURIER WHERE USER_ID = OLD.USER_ID) INTO v_has_kourier;
    
    IF NOT v_has_manager AND NOT v_has_client AND NOT v_has_kourier THEN
        DELETE FROM "USER" WHERE USER_ID = OLD.USER_ID;
    END IF;
    
    RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_delete_user_if_no_links_from_manager ON MANAGER;
CREATE TRIGGER trg_delete_user_if_no_links_from_manager
    AFTER DELETE ON MANAGER
    FOR EACH ROW
    EXECUTE FUNCTION delete_user_if_no_links();

DROP TRIGGER IF EXISTS trg_delete_user_if_no_links_from_client ON CLIENT;
CREATE TRIGGER trg_delete_user_if_no_links_from_client
    AFTER DELETE ON CLIENT
    FOR EACH ROW
    EXECUTE FUNCTION delete_user_if_no_links();

DROP TRIGGER IF EXISTS trg_delete_user_if_no_links_from_kourier ON KOURIER;
CREATE TRIGGER trg_delete_user_if_no_links_from_kourier
    AFTER DELETE ON KOURIER
    FOR EACH ROW
    EXECUTE FUNCTION delete_user_if_no_links();

DROP TRIGGER IF EXISTS kourier_assignment_trigger ON "ORDER";
CREATE TRIGGER kourier_assignment_trigger 
    AFTER UPDATE ON "ORDER" 
    FOR EACH ROW 
    WHEN (NEW.KOU_USER_ID IS NOT NULL AND OLD.KOU_USER_ID IS DISTINCT FROM NEW.KOU_USER_ID) 
    EXECUTE FUNCTION public.set_kourier_busy_on_assignment();

DROP TRIGGER IF EXISTS trg_update_order_total_cost ON ORDER_POSITION;
CREATE TRIGGER trg_update_order_total_cost 
    AFTER INSERT OR DELETE OR UPDATE ON ORDER_POSITION 
    FOR EACH ROW 
    EXECUTE FUNCTION public.update_order_total_cost();

DROP TRIGGER IF EXISTS trg_auto_create_manager ON RESTAURANT;
CREATE TRIGGER trg_auto_create_manager
    AFTER INSERT ON RESTAURANT
    FOR EACH ROW
    EXECUTE FUNCTION auto_create_manager();