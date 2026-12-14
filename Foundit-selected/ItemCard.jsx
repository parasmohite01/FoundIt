import React from 'react';
import { ArrowUpRight, MapPin, CalendarDays, ShieldCheck } from 'lucide-react';

const categoryEmoji = {
  Bags: '🎒',
  Wallets: '👛',
  Electronics: '🎧',
  Watches: '⌚',
  Keys: '🔑',
  'Personal items': '📓',
  Accessories: '🕶️',
  Documents: '📄',
  Other: '📦',
};

export default function ItemCard({ item, onOpen }) {
  const emoji = item.emoji || categoryEmoji[item.category] || '📦';

  return (
    <article className="item-card">
      <button
        className={`item-art art-${item.tone || 'blue'}`}
        onClick={() => onOpen(item)}
        aria-label={`View ${item.title}`}
        type="button"
      >
        {item.imageURL ? (
          <img className="item-photo" src={item.imageURL} alt={item.title} />
        ) : (
          <>
            <span className="art-orbit orbit-one" />
            <span className="art-orbit orbit-two" />
            <span className="art-emoji" aria-hidden="true">{emoji}</span>
          </>
        )}
        <span className={`item-type-pill ${item.type === 'found' ? 'pill-found' : 'pill-lost'}`}>
          <span className="pill-dot" />{item.type === 'found' ? 'Found item' : 'Lost item'}
        </span>
        <span className="art-arrow"><ArrowUpRight size={17} /></span>
      </button>
      <div className="item-card-body">
        <div className="item-card-topline">
          <span className="category-label">{item.category}</span>
          {item.type === 'found' && <span className="verified-hint"><ShieldCheck size={13} /> Secure claim</span>}
        </div>
        <button className="item-title-button" onClick={() => onOpen(item)} type="button">{item.title}</button>
        <p className="item-description">{item.description}</p>
        <div className="item-meta">
          <span><MapPin size={14} />{item.location}</span>
          <span><CalendarDays size={14} />{formatDate(item.dateFound || item.createdAt)}</span>
        </div>
        <button className="text-link" onClick={() => onOpen(item)} type="button">View details <ArrowUpRight size={15} /></button>
      </div>
    </article>
  );
}

export function formatDate(value) {
  if (!value) return 'Recently';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Recently';
  return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short' }).format(date);
}
