import type { ConnectionState } from '@tensorpass/aiconnect';
import { useAiConnect } from '@tensorpass/aiconnect-react';
import { BrandMark } from './components/BrandMark.tsx';
import { ChatPanel } from './components/ChatPanel.tsx';
import { ConnectionStatus } from './components/ConnectionStatus.tsx';
import { services } from './data/services.ts';
import type { ServiceIconName } from './types/support.ts';
import './App.css';

function ServiceIcon({ name }: Readonly<{ name: ServiceIconName }>) {
  return (
    <svg
      className={`service-icon service-icon-${name}`}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      {name === 'plumbing' && (
        <>
          <path
            d="M10 5v8a6 6 0 0 0 12 0V9M7 5h6M19 5h6M22 19v3a5 5 0 0 1-10 0v-2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M10 25h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {name === 'electrical' && (
        <path
          d="m18.5 3-13 16h9l-1 10 13-17h-9l1-9Z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {name === 'hvac' && (
        <>
          <circle cx="16" cy="16" r="3" stroke="currentColor" strokeWidth="2" />
          <path
            d="M16 13c-1-7 2-9 5-8 3 2 1 6-2 9M19 16c7-1 9 2 8 5-2 3-6 1-9-2M16 19c1 7-2 9-5 8-3-2-1-6 2-9M13 16c-7 1-9-2-8-5 2-3 6-1 9 2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {name === 'appliance' && (
        <>
          <rect
            x="6"
            y="4"
            width="20"
            height="24"
            rx="3"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path d="M7 11h18" stroke="currentColor" strokeWidth="2" />
          <circle cx="16" cy="19" r="5" stroke="currentColor" strokeWidth="2" />
          <circle cx="11" cy="8" r="1" fill="currentColor" />
          <circle cx="15" cy="8" r="1" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

function Navigation({
  state,
  onConnect,
  onDisconnect,
}: Readonly<{
  state: ConnectionState;
  onConnect: () => void;
  onDisconnect: () => void;
}>) {
  const isConnected = state.status === 'connected';

  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="#home" aria-label="HomeHelp AI home">
          <BrandMark />
          <span className="brand-name">HomeHelp<span> AI</span></span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#services">Services</a>
          <a href="#how-it-works">How it works</a>
          <a href="#chat">Chat</a>
        </nav>
        <div className="header-actions">
          <ConnectionStatus state={state} />
          <button
            className={`button ${isConnected ? 'button-secondary' : 'button-primary'} header-connect`}
            onClick={isConnected ? onDisconnect : onConnect}
            type="button"
          >
            {isConnected ? 'Disconnect' : 'Connect AI'}
          </button>
        </div>
      </div>
    </header>
  );
}

function ServiceCard({
  title,
  description,
  icon,
}: Readonly<{
  title: string;
  description: string;
  icon: ServiceIconName;
}>) {
  return (
    <a className="service-card" href="#chat">
      <span className={`service-icon-wrap service-icon-wrap-${icon}`}>
        <ServiceIcon name={icon} />
      </span>
      <span className="service-card-copy">
        <span className="service-title">{title}</span>
        <span className="service-description">{description}</span>
      </span>
      <span className="card-arrow" aria-hidden="true">↗</span>
    </a>
  );
}

function App() {
  const { state, client, openPicker } = useAiConnect();
  const disconnect = () => client.disconnect();

  return (
    <div className="app-shell" id="home">
      <Navigation state={state} onConnect={openPicker} onDisconnect={disconnect} />
      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <p className="eyebrow"><span /> HOME SERVICES, MADE EASIER</p>
            <h1>A little help for<br /><span>your home.</span></h1>
            <p className="hero-description">
              Get clear, helpful guidance for the things that keep your home running.
              Start with a question and we&apos;ll help you find the next step.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#chat">
                Ask HomeHelp AI <span aria-hidden="true">↗</span>
              </a>
              <a className="text-link" href="#services">Explore services <span aria-hidden="true">↓</span></a>
            </div>
            <div className="trust-note">
              <span className="trust-check" aria-hidden="true">✓</span>
              Helpful guidance, with you in control
            </div>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="visual-orbit orbit-one" />
            <div className="visual-orbit orbit-two" />
            <div className="home-illustration">
              <div className="illustration-roof" />
              <div className="illustration-house">
                <div className="illustration-window window-left" />
                <div className="illustration-window window-right" />
                <div className="illustration-door" />
              </div>
              <div className="illustration-ground" />
            </div>
            <div className="floating-note floating-note-top">
              <span className="floating-note-icon"><BrandMark /></span>
              <span><strong>Not sure where to start?</strong><small>Let&apos;s work it out together.</small></span>
            </div>
            <div className="floating-note floating-note-bottom">
              <span className="floating-sparkle" aria-hidden="true">✦</span>
              <span><strong>One question at a time</strong><small>Clear next steps, no guesswork.</small></span>
            </div>
          </div>
        </section>

        <section className="services-section page-section" id="services" aria-labelledby="services-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">SUPPORT BY SERVICE</p>
              <h2 id="services-title">Choose a home service</h2>
            </div>
            <p>Choose a service to get started, or ask us anything below.</p>
          </div>
          <div className="service-grid">
            {services.map((service) => <ServiceCard key={service.title} {...service} />)}
          </div>
        </section>

        <section className="support-section page-section" id="how-it-works" aria-labelledby="support-title">
          <div className="support-intro">
            <p className="eyebrow">A GOOD PLACE TO START</p>
            <h2 id="support-title">Let&apos;s make home feel a little simpler.</h2>
            <p>
              Tell us what you&apos;re noticing. The assistant can help you sort
              through the details and understand possible next steps.
            </p>
            <ul className="support-benefits">
              <li><span aria-hidden="true">01</span><span>Describe what&apos;s happening</span></li>
              <li><span aria-hidden="true">02</span><span>Get practical, clear guidance</span></li>
              <li><span aria-hidden="true">03</span><span>Decide what to do next</span></li>
            </ul>
            <div className="privacy-note">
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M10 2.5 3.5 5v4.7c0 3.7 2.6 6.5 6.5 7.8 3.9-1.3 6.5-4.1 6.5-7.8V5L10 2.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                <path d="m7.2 9.8 1.8 1.8 3.8-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Connect only when you&apos;re ready to send a question.
            </div>
          </div>
          <ChatPanel state={state} />
        </section>
      </main>

      <footer className="site-footer">
        <a className="brand footer-brand" href="#home">
          <BrandMark />
          <span className="brand-name">HomeHelp<span> AI</span></span>
        </a>
        <p>Thoughtful support for a home that works for you.</p>
        <span className="footer-copyright">© {new Date().getFullYear()} HomeHelp AI</span>
      </footer>
    </div>
  );
}

export default App;
