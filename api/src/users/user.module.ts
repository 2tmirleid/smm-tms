import {Module} from "@nestjs/common";
import {TypeOrmModule} from "@nestjs/typeorm";
import {UserEntity} from "../entities/user.entity.js";
import {AdminSeeder} from "./admin.seeder.js";
import {AvatarStorage} from "./avatar.storage.js";
import {PasswordHasher} from "./password.hasher.js";
import {UserController} from "./user.controller.js";
import {UserService} from "./user.service.js";

@Module({
    imports: [
        TypeOrmModule.forFeature([UserEntity])
    ],
    controllers: [UserController],
    providers: [UserService, PasswordHasher, AvatarStorage, AdminSeeder],
    exports: [UserService]
})
export class UserModule {}
