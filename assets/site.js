document.addEventListener('DOMContentLoaded', () => {
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      links.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }));
  }

  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('in-view'));
  }

  // Video archive filters (only present on video-archive.html)
  const filterBtns = document.querySelectorAll('.filter-btn');
  if (filterBtns.length) {
    const cards = document.querySelectorAll('[data-tags]');
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const filter = btn.dataset.filter;
        cards.forEach(card => {
          const tags = card.dataset.tags || '';
          card.style.display = (filter === 'all' || tags.includes(filter)) ? '' : 'none';
        });
      });
    });
  }

  // Newsletter gate: AJAX-submit to Netlify Forms, then reveal gated content.
  // Once a reader subscribes on ANY post, we remember it in this browser
  // (localStorage) so they aren't re-gated on refresh or on other posts later.
  const GATE_KEY = 'hts_subscribed';

  function unlockGatesOnThisPage() {
    document.querySelectorAll('.gate-box').forEach(gateBox => {
      const wrapper = gateBox.closest('.article-body') || gateBox.parentElement;
      if (wrapper) {
        wrapper.querySelectorAll('.gated-content').forEach(el => el.classList.add('revealed'));
      }
      gateBox.classList.add('hidden');
    });
  }

  function isAlreadySubscribed() {
    try {
      return window.localStorage.getItem(GATE_KEY) === 'yes';
    } catch (err) {
      return false; // localStorage unavailable (private mode, etc.) — fall back to ungated-per-visit
    }
  }

  function rememberSubscribed() {
    try {
      window.localStorage.setItem(GATE_KEY, 'yes');
    } catch (err) {
      // Ignore — worst case, the reader is asked again on their next visit.
    }
  }

  // On page load, if this browser already unlocked a post before, skip the gate everywhere.
  if (isAlreadySubscribed()) {
    unlockGatesOnThisPage();
  }

  const gateForms = document.querySelectorAll('.gate-form');
  gateForms.forEach(form => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const statusEl = form.parentElement.querySelector('.gate-status');
      const formData = new FormData(form);
      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(formData).toString(),
      })
        .then(() => {
          if (statusEl) {
            statusEl.textContent = "You're in — enjoy the rest of the post!";
            statusEl.className = 'gate-status success';
          }
          rememberSubscribed();
          const gateBox = form.closest('.gate-box');
          const wrapper = gateBox ? gateBox.closest('.article-body') || gateBox.parentElement : null;
          if (wrapper) {
            const gated = wrapper.querySelectorAll('.gated-content');
            gated.forEach(el => el.classList.add('revealed'));
          }
          if (gateBox) gateBox.classList.add('hidden');
        })
        .catch(() => {
          if (statusEl) {
            statusEl.textContent = 'Something went wrong — please try again.';
            statusEl.className = 'gate-status error';
          }
        });
    });
  });

  // Homepage / footer newsletter forms (simple confirmation, no gate to reveal)
  const subForms = document.querySelectorAll('.sub-form');
  subForms.forEach(form => {
    if (form.classList.contains('gate-form')) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(form);
      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(formData).toString(),
      }).finally(() => {
        const btn = form.querySelector('button');
        if (btn) btn.textContent = "You're In ✓";
      });
    });
  });
});
