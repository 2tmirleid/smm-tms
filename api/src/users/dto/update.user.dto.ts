import {PartialType} from "@nestjs/swagger";
import {CreateUserDto} from "./create.user.dto.js";

// Админ может поменять любое поле, включая почту, системную роль и пароль (пароль задаёт он сам)
export class UpdateUserDto extends PartialType(CreateUserDto) {}
