import {UserRole} from "../src/entities/user.entity.js";
import {api, bearer, DEFAULT_PASSWORD, getRefreshCookie, refreshCookieHeader, TestApp} from "./utils/test.app.js";

describe('Авторизация', () => {
    let t: TestApp;

    beforeAll(async () => {
        t = await TestApp.create();
    });
    afterAll(() => t.close());
    beforeEach(() => t.reset());

    const login = (email: string, password = DEFAULT_PASSWORD, rememberMe?: boolean) =>
        t.http().post(api('/auth/login')).send({email, password, rememberMe});

    const refresh = (token?: string) => {
        const req = t.http().post(api('/auth/refresh'));
        return token ? req.set('Cookie', refreshCookieHeader(token)) : req;
    };

    /** Логин и refresh-токен из cookie */
    const loginAndGetRefresh = async (email: string, rememberMe?: boolean) =>
        getRefreshCookie(await login(email, DEFAULT_PASSWORD, rememberMe))!.value;

    describe('POST /auth/login', () => {
        it('выдаёт access-токен на 15 минут и refresh-токен в httpOnly-cookie', async () => {
            const user = await t.createUser();

            const res = await login(user.email).expect(200);

            const payload = JSON.parse(Buffer.from(res.body.accessToken.split('.')[1], 'base64url').toString());
            expect(payload).toMatchObject({sub: String(user.id), role: UserRole.User});
            expect(payload.exp - payload.iat).toBe(15 * 60);

            const cookie = getRefreshCookie(res)!;
            expect(cookie.attributes).toContain('HttpOnly');
            expect(cookie.attributes).toContain('SameSite=Strict');
            expect(cookie.attributes).toContain(`Path=${api('/auth')}`);
        });

        it('«Не выходить на этом компьютере» — сессия на 7 дней, без галочки — на 1 день', async () => {
            const user = await t.createUser();

            const remembered = getRefreshCookie(await login(user.email, DEFAULT_PASSWORD, true))!;
            const regular = getRefreshCookie(await login(user.email))!;

            expect(remembered.daysLeft).toBeCloseTo(7, 2);
            expect(regular.daysLeft).toBeCloseTo(1, 2);
        });

        it('почта не зависит от регистра', async () => {
            await t.createUser({email: 'ivan@e2e.test'});

            await login('IVAN@E2E.test').expect(200);
        });

        it('неверный пароль и незнакомая почта дают одинаковый ответ', async () => {
            const user = await t.createUser();

            const wrongPassword = await login(user.email, 'Wrong123!').expect(401);
            const unknownEmail = await login('nobody@e2e.test').expect(401);

            expect(wrongPassword.body.message).toBe('Неверная почта или пароль');
            expect(unknownEmail.body.message).toBe(wrongPassword.body.message);
        });

        it('некорректная почта — 400', async () => {
            const res = await login('not-an-email').expect(400);

            expect(res.body.message).toContain('Почта указана в неверном формате');
        });

        it('отключённая учётная запись — 403', async () => {
            const user = await t.createUser();
            await t.db.query('UPDATE users SET active = false WHERE id = $1', [user.id]);

            const res = await login(user.email).expect(403);

            expect(res.body.message).toBe('Учётная запись отключена');
        });

        it('не больше 5 попыток входа в минуту', async () => {
            const user = await t.createUser();
            for (let i = 0; i < 5; i++) await login(user.email, 'Wrong123!').expect(401);

            const res = await login(user.email).expect(429);

            expect(res.body.message).toBe('Слишком много попыток входа. Попробуйте через минуту');
        });
    });

    describe('GET /auth/me', () => {
        it('без токена — 401', async () => {
            await t.http().get(api('/auth/me')).expect(401);
        });

        it('отдаёт профиль без пароля', async () => {
            const user = await t.createUser({username: 'ivan_petrov', position: 'Тестировщик'});

            const res = await t.http().get(api('/auth/me')).set('Authorization', bearer(await t.accessToken(user))).expect(200);

            expect(res.body).toMatchObject({id: user.id, email: user.email, username: 'ivan_petrov', position: 'Тестировщик'});
            expect(res.body).not.toHaveProperty('password');
        });
    });

    describe('POST /auth/refresh', () => {
        it('меняет refresh-токен и выдаёт рабочий access-токен', async () => {
            const user = await t.createUser();
            const oldToken = await loginAndGetRefresh(user.email);

            const res = await refresh(oldToken).expect(200);

            expect(getRefreshCookie(res)!.value).not.toBe(oldToken);
            await t.http().get(api('/auth/me')).set('Authorization', bearer(res.body.accessToken)).expect(200);
        });

        it('продлевает сессию на её полный срок', async () => {
            const user = await t.createUser();
            const token = await loginAndGetRefresh(user.email, true);

            const res = await refresh(token).expect(200);

            expect(getRefreshCookie(res)!.daysLeft).toBeCloseTo(7, 2);
        });

        it('предыдущий токен принимается ещё 30 секунд, но без новой cookie', async () => {
            const user = await t.createUser();
            const oldToken = await loginAndGetRefresh(user.email);
            const newToken = getRefreshCookie(await refresh(oldToken))!.value;

            const withinGrace = await refresh(oldToken).expect(200);
            expect(getRefreshCookie(withinGrace)).toBeUndefined();

            await t.db.query(`UPDATE refresh_sessions SET rotated_at = now() - interval '31 seconds'`);
            await refresh(oldToken).expect(401);
            await refresh(newToken).expect(200);
        });

        it('параллельные обновления одним токеном: все успешны, токен меняет только один запрос', async () => {
            const user = await t.createUser();
            const token = await loginAndGetRefresh(user.email);

            const responses = await Promise.all([1, 2, 3, 4].map(() => refresh(token)));

            expect(responses.map((r) => r.status)).toEqual([200, 200, 200, 200]);
            expect(responses.filter((r) => getRefreshCookie(r))).toHaveLength(1);
        });

        it('отсутствующая, мусорная или поддельная cookie — 401', async () => {
            const user = await t.createUser();
            const [sessionId] = (await loginAndGetRefresh(user.email)).split('.');

            await refresh().expect(401);
            await refresh('garbage').expect(401);
            await refresh('not-a-uuid.secret').expect(401);
            await refresh(`${sessionId}.forged-secret`).expect(401);
        });

        it('истёкшая сессия — 401', async () => {
            const user = await t.createUser();
            const token = await loginAndGetRefresh(user.email);
            await t.db.query(`UPDATE refresh_sessions SET expires_at = now() - interval '1 second'`);

            await refresh(token).expect(401);
        });

        it('отключённый пользователь — 403', async () => {
            const user = await t.createUser();
            const token = await loginAndGetRefresh(user.email);
            await t.db.query('UPDATE users SET active = false WHERE id = $1', [user.id]);

            const res = await refresh(token).expect(403);

            expect(res.body.message).toBe('Учётная запись отключена');
        });
    });

    describe('POST /auth/logout', () => {
        it('удаляет сессию и очищает cookie', async () => {
            const user = await t.createUser();
            const token = await loginAndGetRefresh(user.email);

            const res = await t.http().post(api('/auth/logout')).set('Cookie', refreshCookieHeader(token)).expect(204);

            expect(getRefreshCookie(res)!.attributes).toContain('Expires=Thu, 01 Jan 1970');
            await refresh(token).expect(401);
        });

        it('без cookie — тоже 204', async () => {
            await t.http().post(api('/auth/logout')).expect(204);
        });
    });
});
