<template>
  <section class="auth">
    <!-- ЛЕВАЯ СТОРОНА -->
    <section class="auth__left">
      <header class="brand">
        <span class="brand__logo">S</span>
        <span class="brand__name">smm_tms</span>
      </header>

      <div class="pitch">
        <h1 class="pitch__title">Дефекты, вики и заметки</h1>

        <p class="pitch__text">
          Рабочее пространство для команды. Ведите дефекты, храните инструкции и собирайте рабочие заметки.
        </p>

        <ul class="pitch__list">
          <li v-for="(item, i) in advantages" :key="i">
            <CheckIcon class="pitch__icon"/>
            <span>{{ item }}</span>
          </li>
        </ul>
      </div>

      <footer class="auth__version">Версия 1.0 · [ВАША КОМПАНИЯ]</footer>
    </section>

    <!-- ПРАВАЯ СТОРОНА -->
    <section class="auth__right">
      <div class="header">
        <div class="header__title">Вход</div>
        <div class="header__text">Рабочая почта или учетная запись GitLab</div>
      </div>

      <form class="form" novalidate @submit.prevent="onSubmit">
        <div class="form__creds">
          <div class="creds__email cred">
            <span class="label">Почта</span>
            <input
                type="email"
                placeholder="name@company.ru"
                v-model="creds.email"
            />
          </div>

          <div class="creds__passwd cred">
            <label class="label" for="passwd">Пароль</label>

            <div class="cred__field">
              <input
                  id="passwd"
                  :type="isPasswdVisible ? 'text' : 'password'"
                  v-model="creds.passwd"
              />

              <button
                  class="cred__reveal"
                  type="button"
                  :aria-label="isPasswdVisible ? 'Скрыть пароль' : 'Показать пароль'"
                  :aria-pressed="isPasswdVisible"
                  @click="isPasswdVisible = !isPasswdVisible"
              >
                <EyeOffIcon v-if="isPasswdVisible" />
                <EyeIcon v-else />
              </button>
            </div>
          </div>
        </div>

        <div class="stay-signed">
          <input
              type="checkbox"
              v-model="creds.staySigned"
          />
          <span>Не выходить на этом компьютере</span>
        </div>

        <div class="form__btns">
          <button class="btn__login" type="submit" :disabled="isSubmitting">Войти</button>
          <button class="btn__login-gitlab" type="button">Войти через GitLab</button>
        </div>
      </form>

      <footer class="auth__right__admin-contact">
        Нет доступа к проекту? Напишите администратору
        пространства — [КОНТАКТ АДМИНИСТРАТОРА]
      </footer>
    </section>
  </section>
</template>

<script>
import CheckIcon from '@/components/Icons/CheckIcon.vue'
import {TOAST} from "@/utils/consts";
import {isValidEmail, validatePassword} from "@/utils/validation";
import EyeOffIcon from "@/components/Icons/EyeOffIcon.vue";
import EyeIcon from "@/components/Icons/EyeIcon.vue";
import {mapActions} from "pinia";
import {useAuthStore} from "@/stores/auth";
import {getErrorMessage} from "@/api/http";

export default {
  name: 'AuthPage',
  components: {EyeIcon, EyeOffIcon, CheckIcon},

  data() {
    return {
      isPasswdVisible: false,
      isSubmitting: false,
      advantages: [
        'Дефекты с вложениями и историей статусов',
        'Вики с версиями и шаблонами страниц',
        'Личные заметки по проектам',
      ],
      creds: {
        email: '',
        passwd: '',
        staySigned: false
      }
    }
  },

  methods: {
    ...mapActions(useAuthStore, ['login']),

    async onSubmit() {
      const { email, passwd, staySigned } = this.creds

      const missing = []
      if (!email)  missing.push('Почта')
      if (!passwd) missing.push('Пароль')

      if (missing.length) {
        this.$toast.error(TOAST.TITLES.AUTH.ERROR, TOAST.DESCRIPTIONS.UNFILLED_FIELDS, missing)
        return
      }

      if (!isValidEmail(email)) {
        this.$toast.error(TOAST.TITLES.AUTH.ERROR, TOAST.DESCRIPTIONS.INVALID_EMAIL)
        return
      }

      const failed = validatePassword(passwd)
      if (failed.length) {
        this.$toast.error(
            TOAST.TITLES.AUTH.ERROR,
            TOAST.DESCRIPTIONS.AUTH.PASSWD_REQUIREMENTS,
            failed,
        )
        return
      }

      this.isSubmitting = true
      try {
        await this.login({ email, password: passwd, rememberMe: staySigned })
        this.$toast.success(TOAST.TITLES.AUTH.SUCCESS)
        this.$router.push({ name: 'profile' })
      } catch (error) {
        this.$toast.error(TOAST.TITLES.AUTH.ERROR, getErrorMessage(error))
      } finally {
        this.isSubmitting = false
      }
    },
  },
}
</script>

<style scoped>
/* ============ КАРКАС ============ */
.auth {
  display: flex;
  min-height: 100dvh;
}

.auth__left {
  flex: 0 0 clamp(480px, 42%, 820px);
  box-sizing: border-box;
  padding: clamp(40px, 3.5vw, 72px) clamp(36px, 4vw, 80px);
  background-color: var(--bg-muted);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: clamp(32px, 4vw, 56px);
}

.auth__right {
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: clamp(40px, 4vw, 80px);
  gap: clamp(20px, 2vw, 30px);
}

/* шапка, форма и футер справа держат одну ширину */
.auth__right > * {
  width: 100%;
  max-width: 420px;
}

/* ============ ЛЕВАЯ: БРЕНД ============ */
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand__logo {
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 5px;
  background-color: var(--fg);
  color: var(--fg-on-accent);
  font-size: 13px;
  font-weight: 600;
}

.brand__name {
  font-size: clamp(15px, 1vw, 17px);
  font-weight: 600;
  letter-spacing: -0.01em;
}

/* ============ ЛЕВАЯ: ПИТЧ ============ */
.pitch {
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: clamp(20px, 2vw, 32px);
  max-width: 54ch;
}

.pitch__title {
  margin: 0;
  font-size: clamp(28px, 2.4vw, 46px);
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.02em;
  text-wrap: balance;
}

.pitch__text {
  margin: 0;
  font-size: clamp(15px, 1.05vw, 18px);
  line-height: 1.65;
  color: var(--fg-secondary);
  text-wrap: pretty;
}

.pitch__list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: clamp(12px, 1.1vw, 18px);
}

.pitch__list li {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  font-size: clamp(14px, 0.95vw, 17px);
  line-height: 1.6;
  color: var(--fg-strong-2);
}

.pitch__icon {
  width: 1.15em;
  height: 1.15em;
  flex-shrink: 0;
  margin-top: 0.22em;       /* оптическое выравнивание с первой строкой */
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  color: var(--fg-secondary);
}

.auth__version {
  font-size: clamp(13px, 0.85vw, 15px);
  color: var(--fg-muted);
}

/* ============ ПРАВАЯ: ЗАГОЛОВОК ============ */
.header {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.header__title {
  font-size: clamp(22px, 1.6vw, 28px);
  font-weight: 600;
  letter-spacing: -0.015em;
}

.header__text {
  font-size: clamp(14px, 0.95vw, 16px);
  color: var(--fg-secondary);
}

/* ============ ПРАВАЯ: ФОРМА ============ */
.form {
  display: flex;
  flex-direction: column;
  gap: 26px;
}

.form__creds {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.cred {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.label {
  font-size: 14px;
  color: var(--fg-label);
  cursor: pointer;          /* работает вместе с <label for="..."> */
}

.cred input {
  box-sizing: border-box;
  width: 100%;
  height: 44px;
  padding: 0 13px;
  border: 1px solid var(--border-field);
  border-radius: var(--r-md);
  background: var(--bg);
  font: inherit;
  font-size: 15px;
  color: var(--fg);
  outline: none;
  transition: border-color .12s ease;
}

.cred input::placeholder {
  color: var(--fg-muted);
}

/* рамку «утолщаем» тенью, а не border-width — иначе текст прыгает */
.cred input:focus {
  border-color: var(--fg);
  box-shadow: inset 0 0 0 1px var(--fg);
}

/* ---- поле с кнопкой показа пароля ---- */
.cred__field {
  position: relative;
  display: flex;
}

.cred__field input {
  padding-right: 44px;      /* место под глаз, чтобы текст не заезжал */
}

.cred__reveal {
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  background: transparent;
  border-radius: var(--r-ctrl);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--fg-muted);
  cursor: pointer;
  transition: color .12s ease, background-color .12s ease;
}

.cred__reveal:hover {
  color: var(--fg);
  background: var(--bg-selected);
}

.cred__reveal:focus-visible {
  outline: 2px solid var(--fg);
  outline-offset: -2px;     /* внутрь, иначе обводка вылезет за поле */
}

.cred__reveal svg {
  width: 18px;
  height: 18px;
}

/* ---- чекбокс ---- */
.stay-signed {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14.5px;
  color: var(--fg-label);
}

.stay-signed input[type="checkbox"] {
  appearance: none;
  -webkit-appearance: none;
  width: 16px;
  height: 16px;
  margin: 0;
  flex-shrink: 0;
  box-sizing: border-box;
  border: 1px solid var(--border-field);
  border-radius: var(--r-chip);
  background: var(--bg);
  cursor: pointer;
  display: grid;
  place-content: center;
  transition: background-color .12s ease, border-color .12s ease;
}

.stay-signed input[type="checkbox"]:hover {
  border-color: var(--fg-muted);
}

.stay-signed input[type="checkbox"]:checked {
  background-color: var(--accent);
  border-color: var(--accent);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fff' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 13l4 4 10-10'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: center;
  background-size: 11px 11px;
}

/* при appearance:none нативный outline пропадает — возвращаем */
.stay-signed input[type="checkbox"]:focus-visible {
  outline: 2px solid var(--fg);
  outline-offset: 2px;
}

.stay-signed input[type="checkbox"]:disabled {
  border-color: var(--border);
  background-color: var(--bg-muted);
  cursor: default;
}

.stay-signed label {
  cursor: pointer;
}

/* ---- кнопки ---- */
.form__btns {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.form__btns button {
  height: 46px;
  border-radius: var(--r-md);
  font: inherit;
  font-size: 15px;
  cursor: pointer;
  transition: background-color .12s ease;
}

.btn__login {
  border: 0;
  background: var(--accent);
  color: var(--fg-on-accent);
  font-weight: 500;
}

.btn__login:hover {
  background: #000000;
}

.btn__login:disabled {
  opacity: .55;
  cursor: default;
}

.btn__login-gitlab {
  border: 1px solid var(--border-field);
  background: var(--bg);
  color: var(--fg);
}

.btn__login-gitlab:hover {
  background: var(--bg-muted);
}

/* ============ ПРАВАЯ: ФУТЕР ============ */
.auth__right__admin-contact {
  padding-top: 26px;
  border-top: 1px solid var(--border);
  font-size: 14px;
  line-height: 1.6;
  color: var(--fg-secondary);
}
</style>
