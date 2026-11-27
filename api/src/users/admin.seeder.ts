import {Injectable, Logger, OnApplicationBootstrap} from "@nestjs/common";
import {ConfigService} from "@nestjs/config";
import {UserRole} from "../entities/user.entity.js";
import {UserService} from "./user.service.js";

/**
 * Создаёт первого администратора из ADMIN_EMAIL / ADMIN_PASSWORD, если в системе ещё нет ни одного.
 * Когда админ уже есть, переменные игнорируются: пароль через них не сбросить.
 */
@Injectable()
export class AdminSeeder implements OnApplicationBootstrap {
    private readonly logger = new Logger(AdminSeeder.name);

    constructor(
        private readonly userService: UserService,
        private readonly config: ConfigService,
    ) {}

    async onApplicationBootstrap(): Promise<void> {
        if (await this.userService.hasAdmin()) return;

        const email = this.config.get<string>('ADMIN_EMAIL');
        const password = this.config.get<string>('ADMIN_PASSWORD');
        if (!email || !password) {
            this.logger.warn('Администратора нет: задайте ADMIN_EMAIL и ADMIN_PASSWORD в .env');
            return;
        }

        await this.userService.create({email, password, role: UserRole.Admin});
        this.logger.log(`Создан администратор ${email}`);
    }
}
