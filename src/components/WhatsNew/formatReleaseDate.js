const MONTHS = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

export function formatReleaseDate(version) {
  const [, month, day] = version.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]}`;
}
