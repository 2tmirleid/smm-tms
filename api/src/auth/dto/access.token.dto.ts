import {ApiProperty} from "@nestjs/swagger";

export class AccessTokenDto {
    @ApiProperty({description: 'JWT для заголовка Authorization: Bearer, живёт 15 минут'})
    accessToken: string;
}
