import {randomUUID} from "node:crypto";
import {mkdir, rm, writeFile} from "node:fs/promises";
import {join} from "node:path";
import {Injectable} from "@nestjs/common";
import {UPLOAD_DIR, UPLOAD_URL_PREFIX} from "../app.constants.js";

export const AVATAR_MAX_SIZE = 5 * 1024 * 1024;
export const AVATAR_TYPE = /^image\/(jpeg|png|gif)$/;
export const AVATAR_URL_PREFIX = `${UPLOAD_URL_PREFIX}/avatars`;

export function avatarUrlOf(filename: string | null): string | null {
    return filename ? `${AVATAR_URL_PREFIX}/${filename}` : null;
}

export const AVATAR_DIR = join(UPLOAD_DIR, 'avatars');
const EXTENSIONS: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/gif': 'gif',
};

export interface ImageFile {
    buffer: Buffer;
    /** Тип, определённый по содержимому файла (FileTypeValidator с overrideMimeType) */
    mimetype: string;
}

@Injectable()
export class AvatarStorage {
    /** Сохраняет файл под случайным именем и возвращает это имя */
    async save(file: ImageFile): Promise<string> {
        const filename = `${randomUUID()}.${EXTENSIONS[file.mimetype]}`;
        await mkdir(AVATAR_DIR, {recursive: true});
        await writeFile(join(AVATAR_DIR, filename), file.buffer);
        return filename;
    }

    async remove(filename: string): Promise<void> {
        await rm(join(AVATAR_DIR, filename), {force: true});
    }
}
