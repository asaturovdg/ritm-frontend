import { HandHeart, Handshake, Headphones, Mic, Star } from 'lucide-react';
import FilterCards from './FilterCards.jsx';

const ROLES = [
  { title: 'Слушатель', note: 'Послушать и узнать новое', Icon: Headphones, values: ['Слушатель'] },
  { title: 'Спикер', note: 'Выступить перед аудиторией', Icon: Mic, values: ['Спикер'] },
  { title: 'Эксперт', note: 'Оценивать работы и давать обратную связь', Icon: Star, values: ['Эксперт'] },
  { title: 'Волонтёр', note: 'Помочь с проведением', Icon: HandHeart, values: ['Волонтер'] },
  { title: 'Спонсор', note: 'Поддержать мероприятие', Icon: Handshake, values: ['Спонсор'] },
];

export default function ParticipationPicker({ selected, onChange, disabled }) {
  return <FilterCards compact options={ROLES} label="Роли участия" selected={selected} onChange={onChange} disabled={disabled} />;
}
