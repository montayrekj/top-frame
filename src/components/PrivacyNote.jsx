import { IconLock } from './Icons';

/** The privacy promise, in one line, wherever people decide to send photos. */
export default function PrivacyNote() {
  return (
    <p className="privacy-note">
      <IconLock size={16} />
      <span>
        Your originals stay on your phone. TopFrame sends only a small copy, with location data removed, and stores
        nothing.
      </span>
    </p>
  );
}
