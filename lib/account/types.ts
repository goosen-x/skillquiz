/** Одно прохождение теста. Сам результат восстанавливается из кода (lib/quiz/codec.ts) */
export interface HistoryEntry {
	quiz: string
	code: string
	/** Когда пройден, мс. null: до появления кабинета, даты тогда не записывали */
	at: number | null
}

/** Короткий итог для списка в кабинете */
export interface ResultSummary {
	title: string
	/** «62%», «18 из 20», «4,5 мес.» или null, если у вида теста нет числа */
	value: string | null
	/** 0–100: по нему видно изменение между попытками. null, если сравнивать нечего */
	percent: number | null
}

/** Строка истории с итогом. summary = null: тест изменился, старый код к нему не подходит */
export interface HistoryRow extends HistoryEntry {
	summary: ResultSummary | null
}

/** Сколько прохождений храним в браузере и в кабинете и принимаем за один запрос */
export const MAX_ENTRIES = 300

/** Редакция согласия из app/consent/account. Меняется вместе с текстом */
export const CONSENT_VERSION = '2026-12-24'
