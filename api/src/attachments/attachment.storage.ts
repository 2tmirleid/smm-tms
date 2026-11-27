import {randomUUID} from "node:crypto";
import {access, copyFile, rm} from "node:fs/promises";
import {join} from "node:path";
import {Injectable} from "@nestjs/common";
import {diskStorage} from "multer";
import {UPLOAD_DIR} from "../app.constants.js";

// Вложения не раздаются статикой (в отличие от аватаров): только по подписанной ссылке, см. AttachmentLinks
const ATTACHMENT_DIR = join(UPLOAD_DIR, 'attachments');

/**
 * Настройки multer для вложений: файл любого размера пишется сразу на диск под случайным именем,
 * а не копится в памяти. Имена файлов в заголовках — UTF-8 (по умолчанию multer читает их как latin1).
 */
export const ATTACHMENT_UPLOAD = {
    storage: diskStorage({
        destination: ATTACHMENT_DIR,
        filename: (_req, _file, done) => done(null, randomUUID()),
    }),
    defParamCharset: 'utf8',
    limits: {files: 1},
};

@Injectable()
export class AttachmentStorage {
    pathOf(storageName: string): string {
        return join(ATTACHMENT_DIR, storageName);
    }

    async exists(storageName: string): Promise<boolean> {
        try {
            await access(this.pathOf(storageName));
            return true;
        } catch {
            return false;
        }
    }

    /** Копия файла под новым случайным именем */
    async copy(storageName: string): Promise<string> {
        const copyName = randomUUID();
        await copyFile(this.pathOf(storageName), this.pathOf(copyName));
        return copyName;
    }

    async remove(storageNames: string[]): Promise<void> {
        await Promise.all(storageNames.map((name) => rm(this.pathOf(name), {force: true})));
    }
}
