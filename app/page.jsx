<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reprise — Google Review Manager for Medical Clinics</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :root {
      --bg-base:     #0F1117;
      --bg-surface:  #181C26;
      --bg-elevated: #1E2333;
      --border:      #2A2F42;
      --text-primary:   #E8EAF2;
      --text-secondary: #7B82A0;
      --text-muted:     #4E5470;
      --teal:        #1FB8A0;
      --teal-hover:  #18A08A;
      --font: system-ui, -apple-system, sans-serif;
    }

    html { scroll-behavior: smooth; }

    body {
      font-family: var(--font);
      background: var(--bg-base);
      color: var(--text-primary);
      font-size: 13px;
      font-weight: 400;
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }

    /* ── NAV ── */
    nav {
      position: sticky;
      top: 0;
      z-index: 100;
      background: var(--bg-surface);
      border-bottom: 1px solid var(--border);
      padding: 0 24px;
      height: 52px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .wordmark {
      display: flex;
      align-items: center;
      gap: 8px;
      text-decoration: none;
    }

    .wordmark-icon {
      width: 26px;
      height: 26px;
      background: var(--teal);
      border-radius: 7px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .wordmark-icon svg {
      width: 14px;
      height: 14px;
      fill: #fff;
    }

    .wordmark-text {
      font-size: 15px;
      font-weight: 500;
      color: var(--text-primary);
    }

    .wordmark-sub {
      font-size: 13px;
      font-weight: 400;
      color: var(--text-secondary);
    }

    .btn-primary {
      display: inline-block;
      background: var(--teal);
      color: #fff;
      font-size: 13px;
      font-weight: 500;
      padding: 8px 16px;
      border-radius: 7px;
      border: none;
      cursor: pointer;
      text-decoration: none;
      transition: background 0.15s ease;
    }

    .btn-primary:hover { background: var(--teal-hover); }

    /* ── SECTIONS ── */
    section { padding: 72px 24px; }

    .container {
      max-width: 680px;
      margin: 0 auto;
    }

    /* ── HERO ── */
    #hero {
      padding-top: 96px;
      padding-bottom: 96px;
      text-align: center;
    }

    #hero .container { max-width: 560px; }

    .hero-headline {
      font-size: 17px;
      font-weight: 500;
      color: var(--text-primary);
      line-height: 1.5;
      margin-bottom: 14px;
    }

    .hero-sub {
      font-size: 13px;
      font-weight: 400;
      color: var(--text-secondary);
      line-height: 1.7;
      margin-bottom: 32px;
    }

    /* ── SECTION LABEL ── */
    .section-label {
      font-size: 11px;
      font-weight: 500;
      color: var(--text-muted);
      letter-spacing: 0.06em;
      text-transform: uppercase;
      margin-bottom: 16px;
    }

    /* ── PROBLEM ── */
    #problem {
      background: var(--bg-surface);
      border-top: 1px solid var(--border);
      border-bottom: 1px solid var(--border);
    }

    .problem-lines {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .problem-line {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 16px;
      background: var(--bg-elevated);
      border: 1px solid var(--border);
      border-radius: 10px;
    }

    .problem-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--text-muted);
      flex-shrink: 0;
      margin-top: 5px;
    }

    .problem-text {
      font-size: 13px;
      color: var(--text-secondary);
      line-height: 1.6;
    }

    /* ── FEATURES ── */
    #features { }

    .features-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    @media (max-width: 560px) {
      .features-grid { grid-template-columns: 1fr; }
    }

    .feature-card {
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 20px;
    }

    .feature-title {
      font-size: 15px;
      font-weight: 500;
      color: var(--text-primary);
      margin-bottom: 8px;
    }

    .feature-desc {
      font-size: 13px;
      color: var(--text-secondary);
      line-height: 1.65;
    }

    /* ── HOW IT WORKS ── */
    #how {
      background: var(--bg-surface);
      border-top: 1px solid var(--border);
      border-bottom: 1px solid var(--border);
    }

    .steps {
      display: flex;
      flex-direction: column;
      gap: 1px;
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
    }

    .step {
      display: flex;
      align-items: flex-start;
      gap: 16px;
      padding: 20px;
      background: var(--bg-elevated);
    }

    .step + .step {
      border-top: 1px solid var(--border);
    }

    .step-number {
      font-size: 13px;
      font-weight: 500;
      color: var(--teal);
      flex-shrink: 0;
      width: 20px;
      text-align: right;
    }

    .step-content { }

    .step-title {
      font-size: 15px;
      font-weight: 500;
      color: var(--text-primary);
      margin-bottom: 4px;
    }

    .step-desc {
      font-size: 13px;
      color: var(--text-secondary);
      line-height: 1.6;
    }

    /* ── SIGNUP ── */
    #signup { text-align: center; }

    #signup .container { max-width: 440px; }

    .signup-title {
      font-size: 17px;
      font-weight: 500;
      color: var(--text-primary);
      margin-bottom: 8px;
    }

    .signup-sub {
      font-size: 13px;
      color: var(--text-secondary);
      margin-bottom: 28px;
      line-height: 1.6;
    }

    .signup-form {
      display: flex;
      gap: 8px;
    }

    @media (max-width: 480px) {
      .signup-form { flex-direction: column; }
    }

    .signup-input {
      flex: 1;
      background: var(--bg-elevated);
      border: 1px solid var(--border);
      border-radius: 7px;
      padding: 7px 11px;
      font-size: 13px;
      font-family: var(--font);
      color: var(--text-primary);
      outline: none;
      transition: border-color 0.15s ease;
    }

    .signup-input::placeholder { color: var(--text-muted); }
    .signup-input:focus { border-color: var(--teal); }

    .signup-reassurance {
      font-size: 11px;
      color: var(--text-muted);
      margin-top: 14px;
      line-height: 1.5;
    }

    /* ── FOOTER ── */
    footer {
      background: var(--bg-surface);
      border-top: 1px solid var(--border);
      padding: 28px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .footer-tagline {
      font-size: 11px;
      color: var(--text-muted);
    }

    @media (max-width: 420px) {
      footer { flex-direction: column; gap: 12px; text-align: center; }
    }
  </style>
</head>
<body>

  <!-- NAV -->
  <nav>
    <a href="#" class="wordmark">
      <div class="wordmark-icon">
        <!-- Simple R mark -->
        <svg viewBox="0 0 14 14" xmlns="http://www.w3.org/2000/svg">
          <path d="M3 2h5a3 3 0 0 1 0 6H3V2zm0 6h2.5l3 4H6L3.2 8.4" fill-rule="evenodd"/>
        </svg>
      </div>
      <span class="wordmark-text">Reprise</span>
      <span class="wordmark-sub">· Google Review Manager</span>
    </a>
    <a href="#signup" class="btn-primary">Get early access</a>
  </nav>

  <!-- HERO -->
  <section id="hero">
    <div class="container">
      <h1 class="hero-headline">Manage your Google reviews without chasing patients</h1>
      <p class="hero-sub">Reprise helps clinic owners collect, track, and verify Google reviews — through a simple WhatsApp workflow that fits how your staff already works.</p>
      <a href="#signup" class="btn-primary">Get early access</a>
    </div>
  </section>

  <!-- PROBLEM -->
  <section id="problem">
    <div class="container">
      <p class="section-label">The problem</p>
      <div class="problem-lines">
        <div class="problem-line">
          <span class="problem-dot"></span>
          <p class="problem-text">Clinic staff have no reliable way to follow up with patients for reviews. It depends on who's at the front desk and how busy the day is.</p>
        </div>
        <div class="problem-line">
          <span class="problem-dot"></span>
          <p class="problem-text">When patients do leave reviews, there's no easy way to know who sent one, who still hasn't, or whether your incentive program is working.</p>
        </div>
        <div class="problem-line">
          <span class="problem-dot"></span>
          <p class="problem-text">Clinic owners end up managing reviews through gut feel — with no visibility into what's actually happening across their front desk.</p>
        </div>
      </div>
    </div>
  </section>

  <!-- FEATURES -->
  <section id="features">
    <div class="container">
      <p class="section-label">What Reprise does</p>
      <div class="features-grid">
        <div class="feature-card">
          <p class="feature-title">Your staff sends review requests in seconds</p>
          <p class="feature-desc">Receptionists add patients to Reprise and a WhatsApp message goes out automatically. No manual drafting, no remembering to follow up.</p>
        </div>
        <div class="feature-card">
          <p class="feature-title">You can see who has and hasn't reviewed</p>
          <p class="feature-desc">Every patient is tracked from request to review. You know exactly where each one stands — sent, submitted, or still pending.</p>
        </div>
        <div class="feature-card">
          <p class="feature-title">Reviews are verified before rewards go out</p>
          <p class="feature-desc">Patients submit a screenshot of their review. Your team approves it. Rewards only go out when you're confident the review is real.</p>
        </div>
        <div class="feature-card">
          <p class="feature-title">Owners see the full picture across the clinic</p>
          <p class="feature-desc">Track review volume, staff activity, and conversion over time — all in one place, without digging through spreadsheets or WhatsApp threads.</p>
        </div>
      </div>
    </div>
  </section>

  <!-- HOW IT WORKS -->
  <section id="how">
    <div class="container">
      <p class="section-label">How it works</p>
      <div class="steps">
        <div class="step">
          <span class="step-number">1</span>
          <div class="step-content">
            <p class="step-title">Receptionist adds a patient after their visit</p>
            <p class="step-desc">Takes about ten seconds. Name, phone number, done. Reprise sends a WhatsApp message asking the patient to leave a Google review.</p>
          </div>
        </div>
        <div class="step">
          <span class="step-number">2</span>
          <div class="step-content">
            <p class="step-title">Patient reviews and sends a screenshot</p>
            <p class="step-desc">The WhatsApp message walks the patient through it. Once they've reviewed, they send a screenshot back through the same chat.</p>
          </div>
        </div>
        <div class="step">
          <span class="step-number">3</span>
          <div class="step-content">
            <p class="step-title">Your team verifies it and sends any reward</p>
            <p class="step-desc">Reprise flags the screenshot for review. Your staff approves it with one click, and the patient receives their reward — if you have one set up.</p>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- SIGNUP -->
  <section id="signup">
    <div class="container">
      <h2 class="signup-title">Get early access</h2>
      <p class="signup-sub">Reprise is in early access for a small group of clinics. Leave your email and we'll reach out to get you set up.</p>
      <form class="signup-form" onsubmit="handleSubmit(event)">
        <input
          class="signup-input"
          type="email"
          id="email-input"
          placeholder="your@email.com"
          required
          autocomplete="email"
        />
        <button type="submit" class="btn-primary">Request access</button>
      </form>
      <p class="signup-reassurance">No commitment. No credit card. We'll be in touch once we have a spot open.</p>
    </div>
  </section>

  <!-- FOOTER -->
  <footer>
    <a href="#" class="wordmark">
      <div class="wordmark-icon">
        <svg viewBox="0 0 14 14" xmlns="http://www.w3.org/2000/svg">
          <path d="M3 2h5a3 3 0 0 1 0 6H3V2zm0 6h2.5l3 4H6L3.2 8.4" fill-rule="evenodd"/>
        </svg>
      </div>
      <span class="wordmark-text">Reprise</span>
    </a>
    <p class="footer-tagline">Helping clinics build trust, one review at a time.</p>
  </footer>

  <script>
    function handleSubmit(e) {
      e.preventDefault();
      const input = document.getElementById('email-input');
      const btn = e.target.querySelector('button[type="submit"]');
      const email = input.value.trim();
      if (!email) return;
      btn.textContent = 'Done — we'll be in touch';
      btn.style.background = '#18A08A';
      btn.disabled = true;
      input.disabled = true;
      input.style.opacity = '0.5';
    }
  </script>

</body>
</html>
