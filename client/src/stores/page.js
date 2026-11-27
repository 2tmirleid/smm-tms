import { defineStore } from 'pinia'

/** Название открытой сущности для хлебных крошек, когда его нет в адресе («Биллинг / Тест-планы / Приёмка 4.9») */
export const usePageStore = defineStore('page', {
    state: () => ({ title: null }),
})
