import Sheet from './Sheet';
import { IconCheck, IconClose } from './Icons';
import { FREE_CURATIONS, PRO_MONTHLY_PHOTOS, PRO_PRICE, formatCount } from '../core/config';

const BENEFITS = [
  `Up to ${formatCount(PRO_MONTHLY_PHOTOS)} photos a month`,
  'As many curations as you like — no per-post limit',
  'Every vibe, caption style and song pick',
];

// Honest upsell: billing isn't live yet, so the sheet says so up front and promises nothing it can't do.
export default function ProSheet({ open, onClose, trialUsedUp }) {
  return (
    <Sheet open={open} onClose={onClose} labelledBy="pro-title" className="pro-sheet">
      <button className="icon-btn sheet-close" onClick={onClose} aria-label="Close">
        <IconClose />
      </button>
      <h2 id="pro-title" className="pro-title">
        {trialUsedUp ? 'You’ve used your free curations' : 'TopFrame Pro'}
      </h2>
      <p className="pro-lede">
        {trialUsedUp
          ? `Your first ${FREE_CURATIONS} were on us. Go Pro to keep turning camera rolls into posts.`
          : `Your first ${FREE_CURATIONS} curations are free. Pro keeps it going.`}
      </p>
      <ul className="pro-list">
        {BENEFITS.map((b) => (
          <li key={b}>
            <span className="pro-check">
              <IconCheck size={16} />
            </span>
            {b}
          </li>
        ))}
      </ul>
      <p className="pro-price">
        <span className="pro-amount">{PRO_PRICE.amount}</span>
        <span className="pro-period"> / {PRO_PRICE.period}</span>
        <span className="pro-badge">Sign-up opens soon</span>
      </p>
      <p className="pro-soon">Billing isn’t live yet, so there’s nothing to pay today.</p>
      <button className="btn btn-primary btn-block" onClick={onClose}>
        Got it
      </button>
    </Sheet>
  );
}
