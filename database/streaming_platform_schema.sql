-- Database schema for a streaming platform (MySQL 8.0.16+)
-- Assumption: one catalog record represents either a film or a series.
-- EPISODE_MOVIES stores the playable unit: one movie unit for a film,
-- or multiple episode units for a series.

CREATE DATABASE IF NOT EXISTS streaming_platform
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE streaming_platform;

-- 1. USERS
CREATE TABLE users (
    user_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    phone_number VARCHAR(20) NULL,
    avatar_url VARCHAR(500) NULL,
    account_status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (user_id),
    UNIQUE KEY uq_users_email (email),
    KEY idx_users_status_created (account_status, created_at),
    CONSTRAINT chk_users_account_status
        CHECK (account_status IN ('active', 'inactive', 'blocked'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. SERIES_FILMS
CREATE TABLE series_films (
    series_film_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    content_type VARCHAR(10) NOT NULL,
    synopsis TEXT NULL,
    release_year SMALLINT UNSIGNED NULL,
    age_rating VARCHAR(10) NULL,
    poster_url VARCHAR(500) NULL,
    trailer_url VARCHAR(500) NULL,
    publication_status VARCHAR(20) NOT NULL DEFAULT 'draft',
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (series_film_id),
    KEY idx_series_films_type_status (content_type, publication_status),
    FULLTEXT KEY ft_series_films_title_synopsis (title, synopsis),
    CONSTRAINT chk_series_films_content_type
        CHECK (content_type IN ('series', 'film')),
    CONSTRAINT chk_series_films_publication_status
        CHECK (publication_status IN ('draft', 'published', 'archived'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. EPISODE_MOVIES
CREATE TABLE episode_movies (
    episode_movie_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    series_film_id BIGINT UNSIGNED NOT NULL,
    unit_type VARCHAR(10) NOT NULL,
    season_number SMALLINT UNSIGNED NULL,
    episode_number SMALLINT UNSIGNED NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NULL,
    duration_seconds INT UNSIGNED NOT NULL,
    video_url VARCHAR(1000) NOT NULL,
    thumbnail_url VARCHAR(500) NULL,
    publication_status VARCHAR(20) NOT NULL DEFAULT 'draft',
    published_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (episode_movie_id),
    UNIQUE KEY uq_episode_movies_parent_season_episode
        (series_film_id, season_number, episode_number),
    KEY idx_episode_movies_status_published
        (publication_status, published_at),
    CONSTRAINT fk_episode_movies_series_film
        FOREIGN KEY (series_film_id)
        REFERENCES series_films (series_film_id)
        ON UPDATE RESTRICT ON DELETE CASCADE,
    CONSTRAINT chk_episode_movies_unit_type
        CHECK (unit_type IN ('movie', 'episode')),
    CONSTRAINT chk_episode_movies_season_episode
        CHECK (
            (unit_type = 'movie' AND season_number IS NULL AND episode_number IS NULL)
            OR
            (unit_type = 'episode' AND season_number IS NOT NULL AND episode_number IS NOT NULL)
        ),
    CONSTRAINT chk_episode_movies_duration
        CHECK (duration_seconds > 0),
    CONSTRAINT chk_episode_movies_publication_status
        CHECK (publication_status IN ('draft', 'published', 'archived'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. GENRES
CREATE TABLE genres (
    genre_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    genre_name VARCHAR(50) NOT NULL,
    description VARCHAR(255) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (genre_id),
    UNIQUE KEY uq_genres_genre_name (genre_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. USER_WATCHLISTS (implementation of the logical "Daftar Saya" entity)
CREATE TABLE user_watchlists (
    user_id BIGINT UNSIGNED NOT NULL,
    series_film_id BIGINT UNSIGNED NOT NULL,
    added_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (user_id, series_film_id),
    KEY idx_user_watchlists_user_added (user_id, added_at),
    KEY idx_user_watchlists_series_film (series_film_id),
    CONSTRAINT fk_user_watchlists_user
        FOREIGN KEY (user_id)
        REFERENCES users (user_id)
        ON UPDATE RESTRICT ON DELETE CASCADE,
    CONSTRAINT fk_user_watchlists_series_film
        FOREIGN KEY (series_film_id)
        REFERENCES series_films (series_film_id)
        ON UPDATE RESTRICT ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. SERIES_FILM_GENRES (resolves the many-to-many Genre relationship)
CREATE TABLE series_film_genres (
    series_film_id BIGINT UNSIGNED NOT NULL,
    genre_id BIGINT UNSIGNED NOT NULL,
    assigned_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (series_film_id, genre_id),
    KEY idx_series_film_genres_genre (genre_id, series_film_id),
    CONSTRAINT fk_series_film_genres_series_film
        FOREIGN KEY (series_film_id)
        REFERENCES series_films (series_film_id)
        ON UPDATE RESTRICT ON DELETE CASCADE,
    CONSTRAINT fk_series_film_genres_genre
        FOREIGN KEY (genre_id)
        REFERENCES genres (genre_id)
        ON UPDATE RESTRICT ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. PACKAGES
CREATE TABLE packages (
    package_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    package_name VARCHAR(100) NOT NULL,
    description VARCHAR(255) NULL,
    price DECIMAL(12,2) NOT NULL,
    currency CHAR(3) NOT NULL DEFAULT 'IDR',
    duration_days SMALLINT UNSIGNED NOT NULL,
    max_devices TINYINT UNSIGNED NOT NULL DEFAULT 1,
    max_resolution VARCHAR(10) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (package_id),
    UNIQUE KEY uq_packages_package_name (package_name),
    KEY idx_packages_active_price (is_active, price),
    CONSTRAINT chk_packages_price CHECK (price >= 0),
    CONSTRAINT chk_packages_duration CHECK (duration_days > 0),
    CONSTRAINT chk_packages_max_devices CHECK (max_devices > 0),
    CONSTRAINT chk_packages_resolution
        CHECK (max_resolution IN ('480p', '720p', '1080p', '4K'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. ORDERS
CREATE TABLE orders (
    order_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_code VARCHAR(40) NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    package_id BIGINT UNSIGNED NOT NULL,
    package_name_snapshot VARCHAR(100) NOT NULL,
    duration_days_snapshot SMALLINT UNSIGNED NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    currency CHAR(3) NOT NULL DEFAULT 'IDR',
    order_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    ordered_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    subscription_start_at DATETIME(3) NULL,
    subscription_end_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (order_id),
    UNIQUE KEY uq_orders_order_code (order_code),
    KEY idx_orders_user_ordered (user_id, ordered_at),
    KEY idx_orders_status_ordered (order_status, ordered_at),
    KEY idx_orders_package (package_id),
    CONSTRAINT fk_orders_user
        FOREIGN KEY (user_id)
        REFERENCES users (user_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_orders_package
        FOREIGN KEY (package_id)
        REFERENCES packages (package_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT chk_orders_amount CHECK (amount >= 0),
    CONSTRAINT chk_orders_duration_snapshot CHECK (duration_days_snapshot > 0),
    CONSTRAINT chk_orders_status
        CHECK (order_status IN ('pending', 'paid', 'failed', 'cancelled', 'expired', 'refunded')),
    CONSTRAINT chk_orders_subscription_period
        CHECK (
            subscription_start_at IS NULL
            OR subscription_end_at IS NULL
            OR subscription_end_at > subscription_start_at
        )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. PAYMENTS
CREATE TABLE payments (
    payment_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id BIGINT UNSIGNED NOT NULL,
    gateway_transaction_id VARCHAR(100) NULL,
    payment_method VARCHAR(30) NOT NULL,
    payment_provider VARCHAR(50) NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    currency CHAR(3) NOT NULL DEFAULT 'IDR',
    payment_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    paid_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (payment_id),
    UNIQUE KEY uq_payments_gateway_transaction (gateway_transaction_id),
    KEY idx_payments_order_created (order_id, created_at),
    KEY idx_payments_status_created (payment_status, created_at),
    CONSTRAINT fk_payments_order
        FOREIGN KEY (order_id)
        REFERENCES orders (order_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT chk_payments_amount CHECK (amount >= 0),
    CONSTRAINT chk_payments_status
        CHECK (payment_status IN ('pending', 'success', 'failed', 'expired', 'refunded'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- IMPORTANT APPLICATION-LEVEL RULES:
-- 1. A series_film with content_type='film' should have exactly one
--    episode_movies row with unit_type='movie'.
-- 2. A series_film with content_type='series' should have episode rows
--    with unit_type='episode'. Validate this when creating/updating catalog data.
-- 3. The order amount, package_name_snapshot and duration_days_snapshot
--    are copied when the order is created so later package edits do not
--    rewrite historical transactions.
-- 4. Store timestamps in UTC consistently at the application layer.
-- 5. Never store plaintext passwords; store only secure password hashes.
