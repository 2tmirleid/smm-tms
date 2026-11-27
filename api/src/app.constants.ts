import {join} from "node:path";

export const API_PREFIX = 'api/v1';

/**
 * Загруженные файлы: лежат в api/upload, раздаются как статика по /upload/... (вне API_PREFIX).
 * UPLOAD_DIR из окружения процесса нужен e2e-тестам, чтобы не писать в рабочую папку.
 */
export const UPLOAD_DIR = process.env.UPLOAD_DIR ?? join(import.meta.dirname, '..', 'upload');
export const UPLOAD_URL_PREFIX = '/upload';
