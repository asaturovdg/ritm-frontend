import { Snowflake } from 'lucide-react';

export default function WinterCardMark() {
  return <span className="winter-card-mark" aria-hidden="true">
    <Snowflake size={18} strokeWidth={1.6} focusable="false" />
    <Snowflake size={11} strokeWidth={1.6} focusable="false" />
  </span>;
}
