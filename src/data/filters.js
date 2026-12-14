export const CITIES = [
    "Москва",
    "Санкт-Петербург",
    "Калининград",
    "Нижний Новгород",
    "Екатеринбург",
    "Сочи",
    "Онлайн",
].sort((a, b) => a.localeCompare(b, "ru"));

export const CATEGORIES = [
    "ИИ",
    "Работа с данными",
    "Backend",
    "Frontend",
    "Веб-разработка",
    "Кибербезопасность",
    "Проектная деятельность",
    "Софт-скиллы",
    "Бизнес",
    "Менеджмент",
    "E-commerce",
    "Общее IT",
    "Сообщество",
    "Наука",
    "Маркетинг",
    "Дизайн",
    "Мобильная разработка",
    "Тестирование",
    "DevOps",
    "Системный анализ",
    "Бизнес-анализ",
    "Продуктовый менеджмент",
    "Карьера и трудоустройство",
].sort((a, b) => a.localeCompare(b, "ru"));

export const EVENT_TYPES = [
    "Конференция",
    "Митап",
    "Мастер-класс",
    "Форум",
    "Воркшоп",
    "Вебинар",
    "Конкурс",
    "Хакатон",
    "Лекция",
    "Тренинг",
    "Круглый стол",
    "Нетворкинг",
    "Награждение",
    "Демо-день",
    "День открытых дверей",
    "Фестиваль",
    "Выставка",
    "Кейс-чемпионат",
    "Ярмарка вакансий",
].sort((a, b) => a.localeCompare(b, "ru"));

export const PARTICIPATION_TYPES = [
    "Слушатель",
    "Спикер",
    "Спонсор",
    "Эксперт",
    "Волонтер",
].sort((a, b) => a.localeCompare(b, "ru"));

export const FILTER_SECTIONS = [
    { title: "Город", key: "cities", items: CITIES },
    { title: "Категория", key: "categories", items: CATEGORIES },
    { title: "Тип события", key: "eventTypes", items: EVENT_TYPES },
    { title: "Роль участия", key: "participationTypes", items: PARTICIPATION_TYPES },
];

// Ничего или всё выбрано в разделе = без ограничения по этому полю.
export const isUnrestricted = (values, allValues) =>
  values.length === 0 || allValues.every(value => values.includes(value));
