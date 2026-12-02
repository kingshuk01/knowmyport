import { profile, experience, projects, skills, education } from './content.js';

const $ = (sel) => document.querySelector(sel);

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const links = () => `
  <div class="c-links">
    <a href="mailto:${esc(profile.email)}">email</a>
    <a href="${esc(profile.linkedin)}" target="_blank" rel="noopener">linkedin</a>
    <a href="${esc(profile.github)}" target="_blank" rel="noopener">github</a>
  </div>`;

const SECTIONS = {
  about: {
    title: 'about',
    html: () => `
      <p class="c-lead">${esc(profile.intro)}</p>
      <div class="c-stats">
        ${profile.stats.map((s) => `<div class="c-stat"><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join('')}
      </div>
      ${links()}
      <div class="c-item c-edu">
        <div class="c-period">${esc(education.period)} · GPA ${esc(education.gpa)}</div>
        <h3>${esc(education.school)}</h3>
        <p class="c-org">${esc(education.degree)}</p>
      </div>`,
  },
  experience: {
    title: 'experience',
    html: () =>
      experience
        .map(
          (e) => `
      <div class="c-item">
        <div class="c-period">${esc(e.period)}</div>
        <h3>${esc(e.title)}</h3>
        <p class="c-org">${esc(e.org)}</p>
        <ul>${e.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
      </div>`,
        )
        .join(''),
  },
  projects: {
    title: 'selected work',
    html: () =>
      projects
        .map(
          (p) => `
      <div class="c-item">
        <div class="c-tags">${p.stack.map((t) => `<span class="c-tag">${esc(t)}</span>`).join('')}</div>
        <h3>${esc(p.title)}</h3>
        <p class="c-org">${esc(p.summary)}</p>
        <ul>${p.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      </div>`,
        )
        .join(''),
  },
  skills: {
    title: 'skillset',
    html: () =>
      skills
        .map(
          (s) => `
      <div class="c-skill">
        <h4>${esc(s.group)}</h4>
        <div class="c-tags">${s.items.map((t) => `<span class="c-tag">${esc(t)}</span>`).join('')}</div>
      </div>`,
        )
        .join(''),
  },
  contact: {
    title: 'contact',
    html: () => `
      <p class="c-lead">Open to backend, distributed systems and applied AI roles. The fastest way to reach me is email.</p>
      <p><a class="c-big-link" href="mailto:${esc(profile.email)}">${esc(profile.email)}</a></p>
      ${links()}`,
  },
};

function renderResume() {
  const el = $('#resume');
  el.innerHTML = `
    <div class="resume-inner">
      <h1>${esc(profile.name)}</h1>
      <p class="intro-role">${esc(profile.role)}</p>
      <section>${SECTIONS.about.html()}</section>
      <h2>Experience</h2><section>${SECTIONS.experience.html()}</section>
      <h2>Selected work</h2><section>${SECTIONS.projects.html()}</section>
      <h2>Skillset</h2><section>${SECTIONS.skills.html()}</section>
      <h2>Contact</h2><section>${SECTIONS.contact.html()}</section>
    </div>`;
}

export function createUI() {
  const panel = $('#panel');
  const prompt = $('#prompt');
  const intro = $('#intro');
  const overlay = $('#game-overlay');
  const hud = $('#game-hud');
  const resumeBtn = $('#resume-toggle');
  let current = null;
  let toastTimer = 0;

  renderResume();

  const handlers = { open: () => {}, startGame: () => {}, quitGame: () => {}, resumeChange: () => {}, introDone: () => {} };

  function openPanel(id) {
    const s = SECTIONS[id];
    if (!s) return;
    current = id;
    $('#panel-title').textContent = s.title;
    $('#panel-body').innerHTML = s.html();
    $('#panel-body').scrollTop = 0;
    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    hideIntro();
  }

  function closePanel() {
    current = null;
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
  }

  function hideIntro() {
    if (!intro.classList.contains('hide')) {
      intro.classList.add('hide');
      handlers.introDone();
    }
  }

  function setPrompt(station) {
    if (!station || station.id === current) {
      prompt.hidden = true;
      prompt.dataset.id = '';
      return;
    }
    const touch = matchMedia('(pointer: coarse)').matches;
    const verb = station.id === 'arcade' ? 'play' : 'open';
    prompt.textContent = `${touch ? 'tap' : 'press E'} to ${verb} ${station.label.replace('▶ ', '').toLowerCase()}`;
    prompt.dataset.id = station.id;
    prompt.hidden = false;
  }

  function showGameMenu() {
    closePanel();
    hideIntro();
    $('#game-title').textContent = 'PACKET PANIC';
    $('#game-text').textContent =
      'The broker is flooding. Run under incoming messages to ack them before they hit the floor. Three dropped or corrupted messages and the queue goes down.';
    $('#game-legend').hidden = false;
    $('#game-start').textContent = 'start';
    overlay.hidden = false;
    $('#game-start').focus();
  }

  function showGameOver({ score, best, isBest, caught, seconds }) {
    $('#game-title').textContent = isBest ? 'NEW BEST!' : 'QUEUE DOWN';
    $('#game-text').textContent = `You acked ${caught} message${caught === 1 ? '' : 's'} in ${seconds}s for ${score} point${
      score === 1 ? '' : 's'
    }. Best: ${best}. Real systems I've built handle 1M+ transactions a day.`;
    $('#game-legend').hidden = true;
    $('#game-start').textContent = 'play again';
    overlay.hidden = false;
    $('#game-start').focus();
  }

  function setHud({ score, lives, max, best }) {
    $('#hud-score').textContent = score;
    $('#hud-lives').textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, max - lives));
    $('#hud-best').textContent = best;
  }

  function toast(text) {
    const t = $('#game-toast');
    t.hidden = true;
    void t.offsetWidth; // restart animation
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 900);
  }

  function shake() {
    const c = $('#scene');
    c.animate(
      [{ transform: 'translate(0,0)' }, { transform: 'translate(-6px,3px)' }, { transform: 'translate(5px,-3px)' }, { transform: 'translate(0,0)' }],
      { duration: 220 },
    );
  }

  function setResume(on) {
    document.body.classList.toggle('resume-mode', on);
    $('#resume').hidden = !on;
    resumeBtn.setAttribute('aria-pressed', String(on));
    resumeBtn.textContent = on ? '3d world' : 'resume view';
    if (on) {
      closePanel();
      overlay.hidden = true;
      window.scrollTo(0, 0);
    }
    handlers.resumeChange(on);
  }

  // ---- wiring ----
  document.querySelectorAll('[data-open]').forEach((b) =>
    b.addEventListener('click', () => {
      if (document.body.classList.contains('resume-mode')) setResume(false);
      handlers.open(b.dataset.open, { fromNav: true });
    }),
  );
  $('#panel-close').addEventListener('click', closePanel);
  prompt.addEventListener('click', () => prompt.dataset.id && handlers.open(prompt.dataset.id, {}));
  $('#intro-go').addEventListener('click', hideIntro);
  $('#intro-resume').addEventListener('click', () => {
    hideIntro();
    setResume(true);
  });
  resumeBtn.addEventListener('click', () => setResume(!document.body.classList.contains('resume-mode')));
  $('#game-start').addEventListener('click', () => {
    overlay.hidden = true;
    handlers.startGame();
  });
  $('#game-cancel').addEventListener('click', () => (overlay.hidden = true));
  $('#hud-quit').addEventListener('click', () => handlers.quitGame());

  if (location.hash === '#resume') setResume(true);

  return {
    handlers,
    openPanel,
    closePanel,
    setPrompt,
    showGameMenu,
    showGameOver,
    setHud,
    toast,
    shake,
    hideIntro,
    showHud: (on) => (hud.hidden = !on),
    get panelOpen() {
      return current !== null;
    },
    get overlayOpen() {
      return !overlay.hidden;
    },
    get resumeMode() {
      return document.body.classList.contains('resume-mode');
    },
    closeOverlay: () => (overlay.hidden = true),
    setResume,
  };
}
