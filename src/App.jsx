import { useEffect, useMemo, useRef, useState } from 'react';
import './App.css';

const ACCENT = '#2F6FED';
const YELLOW = '#CCFF00';

const HERO_WORDS = ['you.', 'students.', 'dreamers.', 'builders.', 'founders.'];

const TICKER_WORDS = [
  'HACKATHONS',
  'FELLOWSHIPS',
  'INTERNSHIPS',
  'SCHOLARSHIPS',
  'NO GATEKEEPING',
  'BUILT FOR STUDENTS',
];

const FEATURES = [
  {
    title: 'Opportunities come to you',
    desc: 'Build your profile once. Matches show up ranked by fit — you stop hunting through forums.',
    tint: 'linear-gradient(135deg,#049C8D,#037e72)',
  },
  {
    title: 'Straight answers, not vague advice',
    desc: 'AI explains exactly why something fits, in plain language, not generic tips.',
    tint: 'linear-gradient(135deg,#2F6FED,#1c4fc2)',
  },
  {
    title: 'Everywhere, not just your zip code',
    desc: 'Programs across 12+ countries, refreshed weekly — not just what your school hears about.',
    tint: 'linear-gradient(135deg,#049C8D,#037e72)',
  },
  {
    title: 'Apply directly, always',
    desc: 'No teacher sign-off, no school filter. If you qualify, you apply.',
    tint: 'linear-gradient(135deg,#2F6FED,#1c4fc2)',
  },
];

const PLANETS = {
  blue: {
    name: 'Uranus',
    sky: ['#0B2A4A', '#123B63', '#1E5C8C'],
    terrain: ['#3A5A6E', '#233B48'],
    dust: 'rgba(150,190,210,0.55)',
    pebble: 'rgba(70,100,120,0.7)',
  },
  mars: {
    name: 'Mars',
    sky: ['#3A1810', '#5C2A1A', '#8C4A2E'],
    terrain: ['#8C4A32', '#4A241A'],
    dust: 'rgba(210,140,110,0.55)',
    pebble: 'rgba(120,60,40,0.7)',
  },
  gold: {
    name: 'Kepler',
    sky: ['#3A3010', '#5C4E1A', '#8C7A2E'],
    terrain: ['#A38A3C', '#5A4A1E'],
    dust: 'rgba(220,195,120,0.55)',
    pebble: 'rgba(130,105,50,0.7)',
  },
};

// fixed, golden-angle-distributed dust seed so bursts never re-randomize
// between renders — concentrated near the touchdown point, thinning outward
function buildDustSeed(vw, vh) {
  const anchorBottom = 230;
  return Array.from({ length: 90 }, (_, i) => {
    const isPebble = i % 13 === 0;
    const angle = i * 137.508 * (Math.PI / 180);
    const radiusFrac = (i % 24) / 23;
    const radius = radiusFrac * Math.max(420, vh * 0.55);
    const dx = Math.cos(angle) * radius;
    const dy = Math.sin(angle) * radius * 0.7;
    const concentration = 1 - radiusFrac * 0.85;
    return {
      left: Math.max(2, Math.min(98, 50 + (dx / vw) * 100)),
      baseBottom: Math.max(20, Math.min(vh - 60, anchorBottom + dy)),
      size: (isPebble ? 6 + (i % 3) * 2 : 2 + (i % 3) * 1.5) * (0.5 + concentration * 0.6),
      concentration,
      angleBias: (i % 2 === 0 ? 1 : -1) * (isPebble ? 0.8 + (i % 3) * 0.35 : 0.25 + (i % 5) * 0.28),
      isPebble,
      blur: isPebble ? 0 : 1,
    };
  });
}

function Rocket({ left, top, scale, thrust, flameOpacity, legAngleLeft, legAngleRight }) {
  return (
    <div className="lp-rocket" style={{ left, top, transform: `scale(${scale})` }}>
      <div className="lp-rocket-nozzle" />
      <div
        className="lp-rocket-flame lp-rocket-flame-1"
        style={{ transform: `translateX(-50%) scaleY(${thrust})`, opacity: flameOpacity }}
      />
      <div
        className="lp-rocket-flame lp-rocket-flame-2"
        style={{ transform: `translateX(-50%) scaleY(${thrust})`, opacity: flameOpacity }}
      />
      <div
        className="lp-rocket-flame lp-rocket-flame-3"
        style={{ transform: `translateX(-50%) scaleY(${thrust})`, opacity: flameOpacity }}
      />
      <div className="lp-rocket-leg lp-rocket-leg-l" style={{ transform: `rotate(${legAngleLeft}deg)` }}>
        <div className="lp-rocket-foot lp-rocket-foot-l" />
      </div>
      <div className="lp-rocket-leg lp-rocket-leg-r" style={{ transform: `rotate(${legAngleRight}deg)` }}>
        <div className="lp-rocket-foot lp-rocket-foot-r" />
      </div>
      <div className="lp-rocket-fin lp-rocket-fin-l" />
      <div className="lp-rocket-fin lp-rocket-fin-r" />
      <div className="lp-rocket-body" />
      <div className="lp-rocket-band" />
      <div className="lp-rocket-stripe" />
      <div className="lp-rocket-nose" />
      <div className="lp-rocket-nose-shine" />
      <div className="lp-rocket-window" />
    </div>
  );
}

export default function App() {
  const [wordIdx, setWordIdx] = useState(0);
  const [wordVisible, setWordVisible] = useState(true);
  const [email, setEmail] = useState('');
  const [emailSent, setEmailSent] = useState(false);
  const [planet, setPlanet] = useState('blue');
  const [flight, setFlight] = useState(null);

  const dustSeedRef = useRef(null);
  const touchdownAtRef = useRef(null);
  const rafRef = useRef(null);

  // hero headline word cycle
  useEffect(() => {
    const id = setInterval(() => {
      setWordVisible(false);
      setTimeout(() => {
        setWordIdx((i) => (i + 1) % HERO_WORDS.length);
        setWordVisible(true);
      }, 250);
    }, 2400);
    return () => clearInterval(id);
  }, []);

  // scroll-driven rocket descent + landing dust, one continuous function of
  // scroll position so nothing ever jumps or pops in
  useEffect(() => {
    if (!dustSeedRef.current) {
      dustSeedRef.current = buildDustSeed(window.innerWidth, window.innerHeight);
    }

    const tick = () => {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, scrollTop / maxScroll));

      const vw = window.innerWidth;
      const vh = window.innerHeight;

      const flightLeft = vw - 76;
      const flightTopViewport = 90 + p * Math.max(200, vh - 260);

      const landStart = 0.72;
      const raw = Math.min(1, Math.max(0, (p - landStart) / (1 - landStart)));
      const eased = raw * raw * (3 - 2 * raw);

      const landedLeft = vw / 2 - 28;
      const landedTopViewport = vh - 230;

      const rocketLeft = Math.round(flightLeft + (landedLeft - flightLeft) * eased);
      const rocketTopViewport = flightTopViewport + (landedTopViewport - flightTopViewport) * eased;
      const rocketTop = Math.round(scrollTop + rocketTopViewport);
      const rocketScale = (1 + 1.1 * eased).toFixed(2);

      const legDeploy = Math.min(1, Math.max(0, (raw - 0.6) / 0.28));
      const legAngleLeft = (-2 - 38 * legDeploy).toFixed(1);
      const legAngleRight = (2 + 38 * legDeploy).toFixed(1);

      const peakThrust = 1.7;
      let thrust;
      if (raw < 0.55) thrust = 0.55;
      else if (raw < 0.88) thrust = 0.55 + ((raw - 0.55) / 0.33) * (peakThrust - 0.55);
      else if (raw < 0.96) thrust = peakThrust - ((raw - 0.88) / 0.08) * (peakThrust - 0.5);
      else thrust = 0.5;
      const flameOpacity = Math.min(1, thrust).toFixed(2);

      if (raw >= 0.96 && !touchdownAtRef.current) touchdownAtRef.current = Date.now();
      else if (raw < 0.9 && touchdownAtRef.current) touchdownAtRef.current = null;

      const approachDust = Math.min(1, Math.max(0, (raw - 0.6) / 0.36));
      let dustLevel = approachDust;
      let clearFrac = 0;
      if (touchdownAtRef.current) {
        clearFrac = Math.min(1, (Date.now() - touchdownAtRef.current) / 1100);
        dustLevel = 1 - clearFrac;
      }

      const seed = dustSeedRef.current;
      const dustParticles = seed.map((d) => ({
        left: (d.left + d.angleBias * dustLevel * 14).toFixed(1),
        bottom: Math.round(d.baseBottom + dustLevel * 30),
        size: Math.max(1, (d.size * (0.5 + dustLevel * 0.7)).toFixed(1)),
        opacity: Math.min(1, dustLevel * d.concentration * 1.3 + 0.1).toFixed(2),
        isPebble: d.isPebble,
        blur: d.blur,
      }));

      const landed = touchdownAtRef.current ? clearFrac > 0.88 : false;
      const hazeOpacity = Math.min(0.85, dustLevel * 0.9 + 0.05).toFixed(2);

      setFlight({
        rocketLeft,
        rocketTop,
        rocketScale,
        thrust: thrust.toFixed(2),
        flameOpacity,
        legAngleLeft,
        legAngleRight,
        dustParticles,
        landed,
        hazeOpacity,
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const active = PLANETS[planet];
  const heroWord = HERO_WORDS[wordIdx];

  const skyGradient = `linear-gradient(180deg, ${active.sky[0]} 0%, ${active.sky[1]} 55%, ${active.sky[2]} 100%)`;
  const terrainGradient = `linear-gradient(180deg, ${active.terrain[0]}, ${active.terrain[1]})`;

  const onSubmitEmail = (e) => {
    e.preventDefault();
    if (email.includes('@')) setEmailSent(true);
  };

  const tickerPasses = useMemo(() => [0, 1], []);

  return (
    <div className="lp-root">
      <div className="lp-blob lp-blob-1" />
      <div className="lp-blob lp-blob-2" />
      <div className="lp-blob lp-blob-3" />

      {flight && (
        <Rocket
          left={flight.rocketLeft}
          top={flight.rocketTop}
          scale={flight.rocketScale}
          thrust={flight.thrust}
          flameOpacity={flight.flameOpacity}
          legAngleLeft={flight.legAngleLeft}
          legAngleRight={flight.legAngleRight}
        />
      )}

      <nav className="lp-nav">
        <div className="lp-logo">
          Launch<span style={{ color: ACCENT }}>pad</span>
        </div>
        <a href="#waitlist" className="lp-btn lp-btn-primary lp-btn-sm">
          Find my match →
        </a>
      </nav>

      <section className="lp-hero">
        <div className="lp-hero-copy">
          <h1>
            Opportunities that actually see
            <br />
            <span className="lp-hero-word" style={{ opacity: wordVisible ? 1 : 0 }}>
              {heroWord}
            </span>
          </h1>
          <p>
            Launchpad finds hackathons, fellowships, internships and scholarships that fit you —
            no counselor gatekeeping, no scrolling forums for hours.
          </p>
          <div className="lp-hero-actions">
            <a href="#waitlist" className="lp-btn lp-btn-primary">
              Find my match
            </a>
            <a href="#features" className="lp-btn lp-btn-secondary">
              See how it works
            </a>
          </div>

          <div className="lp-shape-cluster">
            <div className="lp-shape lp-shape-circle" />
            <div className="lp-shape lp-shape-square" />
            <div className="lp-shape lp-shape-diamond" />
            <div className="lp-shape lp-shape-ring" />
          </div>
        </div>

        <div className="lp-hero-cards">
          <div className="lp-dotgrid" />
          <div className="lp-card">
            <div className="lp-card-top">
              <div>
                <div className="lp-card-kicker">HACKATHON</div>
                <div className="lp-card-title">MIT Blueprint</div>
                <div className="lp-card-sub">MIT</div>
              </div>
              <div className="lp-card-match">
                <div className="lp-card-match-pct">97%</div>
                <div className="lp-card-match-label">MATCH</div>
              </div>
            </div>
            <div className="lp-card-bar">
              <div className="lp-card-bar-fill" style={{ width: '97%' }} />
            </div>
          </div>
          <div className="lp-card lp-card-ghost">
            <div className="lp-card-kicker">FELLOWSHIP</div>
            <div className="lp-card-title">Thiel Fellowship</div>
          </div>
        </div>
      </section>

      <div className="lp-tickerbar" />
      <div className="lp-ticker">
        <div className="lp-ticker-track">
          {tickerPasses.map((pass) => (
            <span key={pass} className="lp-ticker-pass">
              {TICKER_WORDS.map((w) => (
                <span key={w} className="lp-ticker-item">
                  <span className="lp-ticker-dot">◆</span>
                  {w}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <section id="features" className="lp-features">
        <div className="lp-section-head">
          <div className="lp-eyebrow">HOW IT WORKS</div>
          <h2>Less searching. More finding.</h2>
        </div>
        <div className="lp-feature-grid">
          {FEATURES.map((f) => (
            <div className="lp-feature" key={f.title}>
              <div className="lp-feature-icon" style={{ background: f.tint }} />
              <div className="lp-feature-title">{f.title}</div>
              <div className="lp-feature-desc">{f.desc}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-preview">
        <div className="lp-preview-shot">
          <span>[ product screenshot — discover feed ]</span>
        </div>
        <div className="lp-preview-copy">
          <h3>A feed built around you, not a catalog to dig through</h3>
          <p>
            Tell us what you're into once. We rank hackathons, fellowships and scholarships by
            fit, and explain why each one made the list.
          </p>
        </div>
      </section>

      <section id="waitlist" className="lp-waitlist">
        <div className="lp-waitlist-card">
          <h3>Stay in the loop</h3>
          <p>New opportunities land weekly. No spam, ever.</p>
          {emailSent ? (
            <div className="lp-waitlist-success">You're on the list 🎉</div>
          ) : (
            <form className="lp-waitlist-form" onSubmit={onSubmitEmail}>
              <input
                type="email"
                required
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button type="submit">Notify me</button>
            </form>
          )}
        </div>
      </section>

      <section
        className="lp-landing"
        style={{ background: flight?.landed ? terrainGradient : skyGradient }}
      >
        <div className="lp-stars">
          {[
            [12, 14, 3, 0],
            [26, 22, 2, 0.4],
            [68, 10, 2, 0.8],
            [82, 26, 3, 0.2],
            [45, 8, 2, 1.1],
            [8, 38, 2, 0.6],
            [92, 44, 2, 1.4],
          ].map(([left, top, size, delay], i) => (
            <div
              key={i}
              className="lp-star"
              style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, animationDelay: `${delay}s` }}
            />
          ))}
        </div>

        {flight?.dustParticles.map((d, i) => (
          <div
            key={i}
            className="lp-dust"
            style={{
              left: `${d.left}%`,
              bottom: `${d.bottom}px`,
              width: `${d.size}px`,
              height: `${d.size}px`,
              opacity: d.opacity,
              filter: `blur(${d.blur}px)`,
              background: d.isPebble ? active.pebble : active.dust,
              boxShadow: `0 0 ${d.size}px ${d.isPebble ? active.pebble : active.dust}`,
            }}
          />
        ))}
        <div
          className="lp-haze"
          style={{
            opacity: flight?.hazeOpacity ?? 0,
            background: `radial-gradient(circle, ${active.dust} 0%, transparent 72%)`,
          }}
        />

        <div className="lp-planet-picker">
          <div className="lp-eyebrow lp-eyebrow-light">CHOOSE YOUR PLANET</div>
          <div className="lp-planet-options">
            {Object.entries(PLANETS).map(([key, p]) => (
              <button
                key={key}
                type="button"
                title={p.name}
                onClick={() => setPlanet(key)}
                className={`lp-planet-dot${key === planet ? ' lp-planet-dot-active' : ''}`}
                style={{ background: `radial-gradient(circle at 32% 28%, ${p.sky[2]}, ${p.sky[0]} 75%)` }}
              />
            ))}
          </div>
        </div>

        <div className="lp-landing-message">
          {flight?.landed && (
            <div className="lp-landed-text">
              <div className="lp-landed-rule" />
              <h3>You've landed on the Launchpad</h3>
              <p>This is the landing zone for real opportunities. Sign in or create an account to keep going.</p>
              <div className="lp-landed-actions">
                <a href="#waitlist" className="lp-btn lp-btn-primary">
                  Sign up free
                </a>
                <a href="#waitlist" className="lp-btn lp-btn-ghost">
                  Log in
                </a>
              </div>
            </div>
          )}
        </div>

        <div className="lp-terrain">
          <div className="lp-terrain-ground" style={{ background: terrainGradient }} />
          <div className="lp-crater" style={{ left: '22%', bottom: '64px', width: 16, height: 9 }} />
          <div className="lp-crater" style={{ left: '63%', bottom: '70px', width: 20, height: 10 }} />
          <div className="lp-crater" style={{ left: '78%', bottom: '58px', width: 12, height: 7 }} />
        </div>
      </section>

      <footer className="lp-footer" style={{ background: terrainGradient }}>
        <div className="lp-logo lp-logo-footer">
          Launch<span style={{ color: YELLOW }}>pad</span>
        </div>
        <div className="lp-footer-links">
          <a href="#">Privacy</a>
          <span>© 2026 Launchpad · Built for students, by a student.</span>
        </div>
      </footer>
    </div>
  );
}
