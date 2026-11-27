import {tmpdir} from "node:os";
import {join} from "node:path";

/**
 * Окружение e2e-тестов: своя база, свой секрет и временная папка для загрузок.
 * Хост, порт и логин к Postgres берутся из .env (dotenv не перезаписывает уже заданные переменные).
 */
export const E2E_ENV = {
    POSTGRES_DB: 'tms_test',
    JWT_ACCESS_SECRET: 'e2e-test-secret',
    ADMIN_EMAIL: 'admin@e2e.test',
    ADMIN_PASSWORD: 'Admin123!',
    UPLOAD_DIR: join(tmpdir(), 'tms-e2e-upload'),
    DB_LOGGING: 'false',
};
