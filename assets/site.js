(() => {
  const menuButton = document.querySelector('[data-menu-button]');
  const menu = document.querySelector('[data-menu]');

  if (menuButton && menu) {
    menuButton.addEventListener('click', () => {
      const isOpen = menu.classList.toggle('is-open');
      menuButton.setAttribute('aria-expanded', String(isOpen));
      menuButton.textContent = isOpen ? 'FECHAR' : 'MENU';
    });
  }

  // O item Home agora vem no HTML de todas as páginas, junto do resto do menu.
  // Este bloco injetava um "INÍCIO" em tempo de execução e era a razão de o menu
  // renderizado não bater com o marcado — inclusive duplicando onde já existia.

  document.querySelectorAll('.eyebrow').forEach(label => {
    const compact = label.textContent.replace(/^\[\s*|\s*\]$/g, '').trim();
    const withoutLeadingOrder = compact.replace(/^\d+\s*[-–—/]\s*/, '');
    label.textContent = withoutLeadingOrder.replace(/\s*[/–—-]\s*\d+\s*$/, '').trim();
  });
  document.querySelectorAll('.principle > span:first-child').forEach(marker => {
    if (/^\d+$/.test(marker.textContent.trim())) marker.textContent = '';
  });

  const revealObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries, observer) => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }), { threshold: .12 })
    : null;
  document.querySelectorAll('.reveal').forEach(element => {
    if (revealObserver) revealObserver.observe(element);
    else element.classList.add('visible');
  });

  const maskedHeadings = document.querySelectorAll('[data-masked-heading]');
  const maskedHeadingObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries, observer) => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }), { threshold: .35 })
    : null;
  maskedHeadings.forEach(heading => {
    heading.classList.add('is-pending');
    if (maskedHeadingObserver) maskedHeadingObserver.observe(heading);
    else heading.classList.add('is-visible');
  });

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReducedMotion) {
    maskedHeadings.forEach(heading => {
      let pointerX = 0;
      let pointerY = 0;
      let scrollY = 0;
      let currentX = 0;
      let currentY = 0;
      let currentScrollY = 0;
      let frame = 0;

      const render = () => {
        frame = 0;
        currentX += (pointerX - currentX) * .12;
        currentY += (pointerY - currentY) * .12;
        currentScrollY += (scrollY - currentScrollY) * .08;
        heading.style.setProperty('--mask-pointer-x', `${currentX.toFixed(2)}%`);
        heading.style.setProperty('--mask-pointer-y', `${currentY.toFixed(2)}%`);
        heading.style.setProperty('--mask-scroll-y', `${currentScrollY.toFixed(2)}%`);
        if (Math.abs(pointerX - currentX) > .03 || Math.abs(pointerY - currentY) > .03 || Math.abs(scrollY - currentScrollY) > .03) frame = requestAnimationFrame(render);
      };
      const requestRender = () => { if (!frame) frame = requestAnimationFrame(render); };
      const updateScroll = () => {
        const rect = heading.getBoundingClientRect();
        const center = rect.top + rect.height * .5;
        scrollY = ((window.innerHeight * .5 - center) / window.innerHeight) * 9;
        requestRender();
      };

      heading.addEventListener('pointermove', event => {
        if (event.pointerType && event.pointerType !== 'mouse') return;
        const rect = heading.getBoundingClientRect();
        pointerX = ((event.clientX - rect.left) / rect.width - .5) * 12;
        pointerY = ((event.clientY - rect.top) / rect.height - .5) * 8;
        requestRender();
      });
      heading.addEventListener('pointerleave', () => {
        pointerX = 0;
        pointerY = 0;
        requestRender();
      });
      window.addEventListener('scroll', updateScroll, { passive: true });
      updateScroll();
    });
  }
  if (!prefersReducedMotion) {
    document.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest('a[href]');
      if (!link || link.target || link.hasAttribute('download') || link.dataset.noPageTransition !== undefined) return;
      const href = link.getAttribute('href');
      if (!href || href.startsWith('#')) return;
      const destination = new URL(link.href, window.location.href);
      const isSameDocument = destination.pathname === window.location.pathname && destination.search === window.location.search && destination.hash;
      if (destination.origin !== window.location.origin || isSameDocument || !/^https?:$/.test(destination.protocol)) return;
      event.preventDefault();
      document.body.classList.add('poke-page-leaving');
      window.setTimeout(() => window.location.assign(destination.href), 230);
    });
    window.addEventListener('pageshow', () => document.body.classList.remove('poke-page-leaving'));
  }

  const initializeArticleGalleries = () => {
    document.querySelectorAll('[data-accordion-gallery]').forEach(gallery => {
      const cards = [...gallery.querySelectorAll('.article-card')];
      if (!cards.length) return;
      const defaultIndex = Math.min(Math.max(Number(gallery.dataset.accordionDefault) || 0, 0), cards.length - 1);
      const activate = (index, preview = false) => {
        cards.forEach((card, cardIndex) => {
          const active = cardIndex === index;
          card.classList.toggle('is-active', active);
          card.classList.toggle('is-preview', active && preview);
        });
      };
      cards.forEach((card, index) => {
        card.onpointerenter = () => activate(index, true);
        card.onfocus = () => activate(index, true);
        card.onpointermove = event => {
          if (event.pointerType && event.pointerType !== 'mouse') return;
          const bounds = card.getBoundingClientRect();
          const x = ((event.clientX - bounds.left) / bounds.width - .5) * -2.5;
          const y = ((event.clientY - bounds.top) / bounds.height - .5) * -2.5;
          card.style.setProperty('--image-x', `${x.toFixed(2)}%`);
          card.style.setProperty('--image-y', `${y.toFixed(2)}%`);
        };
      });
      gallery.onpointerleave = () => activate(defaultIndex);
      activate(defaultIndex);
      gallery.classList.add('is-ready');
      // No celular não existe passar o mouse: os artigos acendem sozinhos, um de cada vez.
      clearInterval(gallery.pokePisca);
      if (prefersReducedMotion || !matchMedia('(hover:none),(max-width:850px)').matches) return;
      cards.forEach(card => { card.onpointerenter = null; });
      gallery.onpointerleave = null;
      let vez = 0;
      const naTela = () => { const r = gallery.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
      activate(vez);
      gallery.pokePisca = setInterval(() => {
        if (document.hidden || !naTela() || gallery.contains(document.activeElement)) return;
        // Pula para o próximo que esteja à vista, para sempre haver um aceso na tela.
        for (let i = 1; i <= cards.length; i++) {
          const proximo = (vez + i) % cards.length, r = cards[proximo].getBoundingClientRect();
          if (r.top < innerHeight - 60 && r.bottom > 120) { vez = proximo; break; }
        }
        activate(vez);
      }, 1700);
    });
  };
  initializeArticleGalleries();
  window.addEventListener('poke:content-ready', initializeArticleGalleries);

  const filters = document.querySelectorAll('[data-project-filter]');
  filters.forEach(filter => filter.addEventListener('click', () => {
    const category = filter.dataset.projectFilter;
    filters.forEach(item => {
      const active = item === filter;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('[data-project-category]').forEach(project => {
      project.hidden = category !== 'todos' && !project.dataset.projectCategory.split(' ').includes(category);
    });
  }));

  window.pokeTrack = (eventName, params = {}) => {
    if (typeof window.gtag === 'function') window.gtag('event', eventName, params);
  };
  document.querySelectorAll('[data-track]').forEach(element => {
    element.addEventListener('click', () => window.pokeTrack(element.dataset.track, {
      link_url: element.href || undefined,
      link_text: element.textContent.trim()
    }));
  });

  /* Eventos de clique. Nada aqui envia dado digitado pela pessoa: só rótulos e destinos
     que já são públicos no HTML. Rolagem e cliques em links externos genéricos ficam a
     cargo da medição aprimorada do GA4, para não duplicar eventos. */
  const socialNetworks = [
    ['instagram.com', 'instagram'],
    ['linkedin.com', 'linkedin'],
    ['facebook.com', 'facebook'],
    ['youtube.com', 'youtube'],
    ['youtu.be', 'youtube'],
    ['tiktok.com', 'tiktok'],
    ['behance.net', 'behance'],
    ['x.com', 'x'],
    ['twitter.com', 'x']
  ];
  const contactMethod = href => {
    if (href.startsWith('mailto:')) return 'email';
    if (href.startsWith('tel:')) return 'phone';
    if (/^https?:\/\/(wa\.me|(api|web|chat)\.whatsapp\.com)\//i.test(href)) return 'whatsapp';
    return '';
  };
  document.addEventListener('click', event => {
    const anchor = event.target.closest?.('a[href]');
    if (!anchor) return;
    const method = contactMethod(anchor.href);
    if (method) return window.pokeTrack('contact_click', { method });

    let destination;
    try { destination = new URL(anchor.href, window.location.href); } catch (error) { return; }
    const label = anchor.textContent.trim().slice(0, 100);

    if (destination.origin !== window.location.origin && /^https?:$/.test(destination.protocol)) {
      const host = destination.hostname.replace(/^www\./, '');
      const network = socialNetworks.find(([domain]) => host === domain || host.endsWith(`.${domain}`));
      if (network) window.pokeTrack('social_click', { social_network: network[1], link_domain: host });
      return;
    }

    if (anchor.matches('.nav-cta,.button') && anchor.dataset.track === undefined) {
      window.pokeTrack('select_content', { content_type: 'cta', item_id: label });
    }
  });

  let consentVisible = false;
  const showAnalyticsConsent = () => {
    const analyticsId = document.querySelector('meta[name="google-analytics-id"]')?.content.trim() || window.pokeAnalyticsId;
    if (!/^G-[A-Z0-9]+$/i.test(analyticsId || '') || localStorage.getItem('poke.analytics-consent') || consentVisible) return;
    consentVisible = true;
    const consent = document.createElement('aside');
    consent.className = 'consent';
    consent.setAttribute('aria-label', 'Preferências de medição');
    consent.innerHTML = '<strong>Medir para melhorar</strong><p>Usamos métricas anônimas para entender como o site é utilizado. Você pode aceitar ou recusar a medição.</p><div class="consent__actions"><button class="button" type="button" data-consent="accept">ACEITAR</button><button class="consent__deny" type="button" data-consent="deny">RECUSAR</button><a class="consent__deny" href="/privacidade/">PRIVACIDADE</a></div>';
    consent.querySelector('[data-consent="accept"]').addEventListener('click', () => {
      window.pokeSetAnalyticsConsent?.(true);
      consentVisible = false;
      consent.remove();
    });
    consent.querySelector('[data-consent="deny"]').addEventListener('click', () => {
      window.pokeSetAnalyticsConsent?.(false);
      consentVisible = false;
      consent.remove();
    });
    document.body.append(consent);
  };
  showAnalyticsConsent();
  window.addEventListener('poke:content-ready', showAnalyticsConsent);

  const contactForm = document.querySelector('[data-contact-form]');
  if (contactForm) {
    const status = contactForm.querySelector('[data-form-status]');
    contactForm.addEventListener('submit', async event => {
      event.preventDefault();
      if (!contactForm.checkValidity()) return contactForm.reportValidity();
      const endpoint = contactForm.dataset.endpoint;
      const payload = Object.fromEntries(new FormData(contactForm).entries());
      payload.page_url = window.location.href;
      payload.submitted_at = new Date().toISOString();
      const submit = contactForm.querySelector('[type="submit"]');
      if (!endpoint) {
        status.innerHTML = 'O envio ainda não foi configurado. Escreva para <a href="mailto:contato@pokecomunicacao.com.br">contato@pokecomunicacao.com.br</a>.';
        return;
      }
      submit.disabled = true;
      submit.textContent = 'Enviando...';
      try {
        // no-cors: o Apps Script responde por um redirecionamento que alguns navegadores
        // bloqueiam por CORS. A entrega acontece do mesmo jeito; só não lemos a resposta.
        await fetch(endpoint, {
          method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        });
        status.textContent = 'Recebemos sua mensagem. A gente continua daqui.';
        contactForm.reset();
        window.pokeTrack('generate_lead', { form_name: 'contato' });
      } catch (error) {
        status.textContent = 'Não foi possível enviar agora. Tente novamente ou fale conosco por e-mail.';
      } finally {
        submit.disabled = false;
        submit.textContent = 'Enviar';
      }
    });
  }

  // Newsletter da home. Vai para o mesmo endpoint do contato, marcada com
  // tipo: 'newsletter', para o painel separar inscrição de pedido de projeto.
  const newsletterForm = document.querySelector('[data-newsletter-form]');
  if (newsletterForm) {
    const status = newsletterForm.querySelector('[data-form-status]');
    const setStatus = (message, isError) => {
      status.textContent = message;
      if (isError) status.setAttribute('data-error', '');
      else status.removeAttribute('data-error');
    };
    newsletterForm.addEventListener('submit', async event => {
      event.preventDefault();
      if (!newsletterForm.checkValidity()) return newsletterForm.reportValidity();
      const endpoint = newsletterForm.dataset.endpoint;
      const submit = newsletterForm.querySelector('[type="submit"]');
      if (!endpoint) {
        setStatus('A inscrição ainda não foi ativada. Escreva para contato@pokecomunicacao.com.br que a gente te inclui.', true);
        return;
      }
      const label = submit.textContent;
      submit.disabled = true;
      submit.textContent = 'Enviando...';
      try {
        // no-cors: o Apps Script responde por um redirecionamento que alguns navegadores
        // bloqueiam por CORS. A entrega acontece do mesmo jeito; só não lemos a resposta.
        await fetch(endpoint, {
          method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            tipo: 'newsletter',
            email: newsletterForm.email.value.trim(),
            page_url: window.location.href,
            submitted_at: new Date().toISOString()
          })
        });
        setStatus('Pronto. Você entrou na lista.', false);
        newsletterForm.reset();
        window.pokeTrack('sign_up', { method: 'newsletter' });
      } catch (error) {
        setStatus('Não foi possível inscrever agora. Tente de novo em instantes.', true);
      } finally {
        submit.disabled = false;
        submit.textContent = label;
      }
    });
  }

  // Voltar: sai do projeto de uma vez, para a página de onde a pessoa entrou nele.
  // Passar de um projeto para o próximo não muda esse destino.
  const ehCaso = caminho => /^\/projetos\/[^/]+\//.test(caminho);
  let veioDe = null;
  try { const origem = new URL(document.referrer); if (origem.origin === location.origin) veioDe = origem; } catch (error) { veioDe = null; }
  if (ehCaso(location.pathname) && !(veioDe && ehCaso(veioDe.pathname))) {
    const secao = veioDe && (['/', '/solucoes/'].includes(veioDe.pathname) ? '#trabalhos' : veioDe.pathname.startsWith('/solucoes/') ? '#feitos' : '');
    try { veioDe ? sessionStorage.setItem('poke.voltar', veioDe.pathname + secao) : sessionStorage.removeItem('poke.voltar'); } catch (error) { /* sem armazenamento, vale o link */ }
  }
  document.querySelectorAll('[data-voltar]').forEach(link => {
    if (!ehCaso(location.pathname)) return;
    try { link.href = sessionStorage.getItem('poke.voltar') || link.getAttribute('href'); } catch (error) { /* fica o link do HTML */ }
  });

  // Produtos: o cartão abre no lugar, sem sair da página.
  const produtos = [...document.querySelectorAll('.prod')];
  let abrindo = null;
  const abrirProduto = (alvo, direto) => {
    const mudar = () => {
      produtos.forEach(produto => {
        const aberto = produto === alvo && !produto.classList.contains('aberto');
        produto.classList.toggle('aberto', aberto);
        const botao = produto.querySelector('.abre');
        botao.setAttribute('aria-expanded', String(aberto));
        botao.querySelector('[data-rot]').textContent = aberto ? 'Fechar' : 'Ver mais';
      });
      const topo = alvo.getBoundingClientRect().top;
      if (topo < 90 || topo > innerHeight * .45) scrollTo({ top: scrollY + topo - 104, behavior: 'instant' });
    };
    abrindo?.skipTransition();
    if (direto || prefersReducedMotion || !document.startViewTransition) { mudar(); return; }
    // Cada cartão vira uma peça solta: a tela cresce do lugar em que a pessoa tocou.
    const topo = document.querySelector('.site-header');
    produtos.forEach(produto => { produto.style.viewTransitionName = produto.id; produto.style.viewTransitionClass = 'prod'; });
    if (topo) topo.style.viewTransitionName = 'topo';
    const passo = document.startViewTransition(mudar);
    abrindo = passo;
    passo.ready.then(() => {
      if (!alvo.classList.contains('aberto')) return;
      alvo.querySelectorAll('.prod__corpo > *').forEach((peca, ordem) => peca.animate(
        [{ opacity: 0, transform: 'translateY(26px) scale(.97)' }, { opacity: 1, transform: 'none' }],
        { duration: 620, delay: 160 + ordem * 90, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'backwards' }));
    }).catch(() => {});
    passo.finished.finally(() => {
      if (abrindo !== passo) return;
      abrindo = null;
      produtos.forEach(produto => { produto.style.viewTransitionName = ''; });
      if (topo) topo.style.viewTransitionName = '';
    });
  };
  produtos.forEach(produto => produto.querySelector('.abre').addEventListener('click', () => abrirProduto(produto)));
  const inicial = produtos.find(produto => `#${produto.id}` === location.hash);
  if (inicial) abrirProduto(inicial, true);
})();

// Quem chega pelo botão "Quero um projeto assim" já encontra o pedido começado.
(() => {
  const campo = document.querySelector('[data-contact-form] [name="mensagem"]');
  const projeto = {
    'fortes': 'do Fortes', 'shine': 'da Shine', 'maura-brandao': 'da Maura Brandão', 'seven-writing': 'do Seven Writing'
  }[new URLSearchParams(location.search).get('projeto')];
  if (campo && projeto && !campo.value) campo.value = `Quero um projeto parecido com o ${projeto}.\n`;
})();
