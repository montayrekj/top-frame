import { IconCopy, IconMusic, IconPhotos, IconShare, IconSliders } from './Icons';
import PrivacyNote from './PrivacyNote';

const EXAMPLE = [
  { src: '/examples/golden-hour-1.webp', alt: 'Two friends at the water’s edge making a heart shape against an orange sunset' },
  { src: '/examples/golden-hour-2.webp', alt: 'Two friends talking in silhouette in front of a golden harbour sunset' },
  { src: '/examples/golden-hour-3.webp', alt: 'A wide beach and boardwalk under a pastel evening sky' },
];

// First-run state: what it does, shown rather than told.
export default function Welcome() {
  return (
    <section className="welcome" aria-labelledby="welcome-title">
      <h1 id="welcome-title" className="welcome-title">
        Your best post is already in your camera roll.
      </h1>
      <p className="welcome-lede">
        Add a pile of photos. TopFrame picks the strongest shots, drops the near-duplicates, and writes the caption.
      </p>

      <figure className="example" aria-label="Example result">
        <div className="example-strip">
          {EXAMPLE.map((p, i) => (
            <div className="example-photo" key={p.src}>
              <img src={p.src} alt={p.alt} width="240" height="300" loading="eager" decoding="async" />
              <span className="pick-badge">{i + 1}</span>
            </div>
          ))}
        </div>
        <div className="example-meta">
          <p className="example-caption">
            <IconCopy size={16} />
            <span>the sun clocked out and we stayed anyway ☀️ #goldenhour</span>
          </p>
          <p className="example-song">
            <IconMusic size={16} />
            <span>“Golden Hour” — JVKE</span>
          </p>
          <figcaption className="example-stat">
            <span className="example-tag">Example</span> 3 picked from 47 · 12 near-duplicates skipped
          </figcaption>
        </div>
      </figure>

      <ul className="how">
        <li>
          <IconPhotos />
          <span>
            <b>Add photos</b> from a trip, a night out, a weekend.
          </span>
        </li>
        <li>
          <IconSliders />
          <span>
            <b>Pick a vibe</b> and how many to post.
          </span>
        </li>
        <li>
          <IconShare />
          <span>
            <b>Get your carousel</b>, caption and song, ready to share.
          </span>
        </li>
      </ul>
      <PrivacyNote />
    </section>
  );
}
