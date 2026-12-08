import { Snowflake } from 'lucide-react';

export default function WinterCardMark() {
  return <span className="winter-card-mark" aria-hidden="true">
    <Snowflake size={24} strokeWidth={1.8} focusable="false" />
  </span>;
}
