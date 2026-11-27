import {Injectable} from "@nestjs/common";
import bcrypt from "bcryptjs";

const BCRYPT_ROUNDS = 12;

@Injectable()
export class PasswordHasher {
    // Сравниваем с ним, когда пользователя нет: время ответа не выдаёт, зарегистрирована ли почта
    private readonly dummyHash = bcrypt.hashSync('timing-attack-dummy', BCRYPT_ROUNDS);

    hash(password: string): Promise<string> {
        return bcrypt.hash(password, BCRYPT_ROUNDS);
    }

    async verify(password: string, hash: string | undefined): Promise<boolean> {
        const matches = await bcrypt.compare(password, hash ?? this.dummyHash);
        return matches && hash !== undefined;
    }
}
