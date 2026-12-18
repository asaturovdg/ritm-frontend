export const events = [
  {
    title: 'Рекламный Хаб Северной столицы',
    type: 'Форум',
    startDate: '2027-02-04',
    endDate: '2027-02-05',
    city: 'Санкт-Петербург',
    topic: 'Маркетинг',
    description:
      'Форум в Экспофоруме, где заказчики встречаются с поставщиками рекламных услуг. В программе переговоры, конференция и выставка.',
    url: 'https://cdk.expoforum.ru/TRENDS',
  },
  {
    title: 'NEDRA 4.0',
    type: 'Конгресс',
    startDate: '2027-02-08',
    endDate: '2027-02-09',
    city: 'Санкт-Петербург',
    topic: 'Промышленность',
    description:
      'Горно-металлургические компании и поставщики технологий обсуждают цифровизацию производства и разбирают опыт внедрения.',
    url: 'https://nedra4.ru/about/',
  },
  {
    title: 'CIM в России и мире',
    type: 'Конференция',
    startDate: '2027-02-11',
    endDate: '2027-02-12',
    city: 'Санкт-Петербург',
    topic: 'Данные',
    description:
      'Специалисты по электроэнергетике обсуждают, как унифицировать обмен данными с помощью общей информационной модели CIM.',
    url: 'https://conf.so-ups.ru/conference/cimvrossiiimire2027/',
  },
  {
    title: 'WriteConf 2027',
    type: 'Конференция',
    startDate: '2027-02-25',
    city: 'Москва',
    online: true,
    topic: 'Редактура',
    description:
      'Доклады и мастер-классы для технических писателей, UX-редакторов и главредов. Темы включают документацию, интерфейсные тексты и контент-стратегию.',
    url: 'https://writeconf.ru/',
  },
  {
    title: 'UX/UI Conf 2027',
    type: 'Конференция',
    startDate: '2027-02-26',
    city: 'Москва',
    online: true,
    topic: 'Дизайн',
    description:
      'Конференция о продуктовом дизайне. В программе разборы инструментов, пользовательские исследования и управление дизайн-командами.',
    url: 'https://uxuiconf.ru/',
  },
];

const fullDate = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatEventDate({ startDate, endDate }) {
  if (!startDate) return 'Дата уточняется';
  const start = new Date(startDate);
  const end = endDate ? new Date(endDate) : start;
  return fullDate.formatRange(start, end);
}

export function formatLocation({ city, online }) {
  return [city, online && 'Онлайн'].filter(Boolean).join(', ');
}
