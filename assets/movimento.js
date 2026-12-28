/* Movimento do site: dissolução, zoom, quique e entrada em cascata.
   Quem pede menos movimento no aparelho recebe a página parada. */
(() => {
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const main = document.querySelector('main');
  const espera = ms => new Promise(ok => setTimeout(ok, parado ? 0 : ms));
  const suave = 'cubic-bezier(.65,0,.3,1)';

  /* Expansivos da home: um fecha até o fim, só então o outro abre. */
  const umPorVez = (itens, estaAberto, fechar, abrir) => {
    let destino = null, rodando = false;
    return async alvo => {
      destino = alvo;
      if (rodando) return;
      rodando = true;
      for (;;) {
        const pedido = destino;
        const aberto = itens.find(estaAberto);
        if (aberto === pedido || (!aberto && !pedido)) break;
        if (aberto) await fechar(aberto);
        else await abrir(pedido);
      }
      rodando = false;
    };
  };

  document.querySelectorAll('[data-barras]').forEach(grupo => {
    const barras = [...grupo.querySelectorAll('.barra')];
    const aberta = barra => barra.classList.contains('is-active');
    const ir = umPorVez(barras, aberta,
      async barra => { barra.classList.remove('is-active'); await espera(1180); },
      async barra => { barra.classList.add('is-active'); await espera(1180); });
    barras.forEach(barra => {
      barra.addEventListener('click', evento => {
        if (aberta(barra) || evento.metaKey || evento.ctrlKey) return;
        evento.preventDefault();
        ir(barra);
      });
      barra.addEventListener('keyup', evento => { if (evento.key === 'Tab') ir(barra); });
    });
  });

  const topicos = [...document.querySelectorAll('.faz details.serv')];
  if (topicos.length) {
    topicos.forEach(topico => {
      topico.removeAttribute('name');
      const caixa = document.createElement('div');
      caixa.className = 'serv__abre';
      caixa.append(...[...topico.children].filter(filho => filho.tagName !== 'SUMMARY'));
      topico.append(caixa);
    });
    const anima = async (topico, abrindo) => {
      const caixa = topico.querySelector('.serv__abre');
      if (abrindo) topico.open = true;
      if (!parado) {
        const alto = `${caixa.scrollHeight}px`;
        const quadros = [{ height: '0px', opacity: 0, filter: 'blur(6px)' }, { height: alto, opacity: 1, filter: 'blur(0)' }];
        await caixa.animate(abrindo ? quadros : quadros.reverse(), { duration: abrindo ? 950 : 800, easing: suave }).finished;
      }
      if (!abrindo) topico.open = false;
    };
    const ir = umPorVez(topicos, topico => topico.open, topico => anima(topico, false), topico => anima(topico, true));
    topicos.forEach(topico => topico.querySelector('summary').addEventListener('click', evento => {
      evento.preventDefault();
      ir(topico.open ? null : topico);
    }));
  }

  if (parado || !main || !('IntersectionObserver' in window)) return;

  /* ---------- Entradas ---------- */
  const quique = 'linear(0,.12 5%,.42 13%,.75 22%,.98 32%,1.07 41%,1.08 47%,1.04 58%,1 70%,.99 80%,1)';
  const maciez = 'cubic-bezier(.16,1,.3,1)';
  const efeitos = {
    quique: [{ transform: 'translateY(64px) scale(.96)' }, { transform: 'none' }],
    zoom: [{ transform: 'scale(.86)', filter: 'blur(10px)' }, { transform: 'none', filter: 'blur(0)' }],
    dissolve: [{ transform: 'translateY(22px)', filter: 'blur(12px)' }, { transform: 'none', filter: 'blur(0)' }]
  };
  const tocar = (peca, tipo, atraso) => {
    const duracao = tipo === 'zoom' ? 1300 : tipo === 'quique' ? 1050 : 1100;
    peca.animate(efeitos[tipo], { duration: duracao, delay: atraso, easing: tipo === 'quique' ? quique : maciez, fill: 'backwards' });
    peca.animate([{ opacity: 0 }, { opacity: 1 }], { duration: duracao * .6, delay: atraso, easing: 'ease-out', fill: 'backwards' });
    peca.classList.remove('mv-pre');
  };

  /* Título: cada palavra é uma peça, e a frase sobe em cascata. */
  const partir = titulo => {
    const textos = [];
    const passeio = document.createTreeWalker(titulo, NodeFilter.SHOW_TEXT);
    while (passeio.nextNode()) textos.push(passeio.currentNode);
    textos.forEach(texto => {
      if (!texto.data.trim()) return;
      const pedacos = document.createDocumentFragment();
      texto.data.split(/([ \t\n\r]+)/).forEach(parte => {
        if (!parte) return;
        if (!parte.trim()) return pedacos.append(' ');
        const palavra = document.createElement('mv-w');
        palavra.textContent = parte;
        pedacos.append(palavra);
      });
      texto.replaceWith(pedacos);
    });
    return [...titulo.querySelectorAll('mv-w')];
  };
  const tocarTitulo = (titulo, atraso) => {
    titulo.querySelectorAll('mv-w').forEach((palavra, ordem) => {
      const quando = atraso + ordem * 75;
      palavra.animate([{ transform: 'translateY(.7em) rotate(3deg)' }, { transform: 'none' }], { duration: 1000, delay: quando, easing: quique, fill: 'backwards' });
      palavra.animate([{ opacity: 0, filter: 'blur(10px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 650, delay: quando, easing: 'ease-out', fill: 'backwards' });
    });
    titulo.classList.remove('mv-pre-w');
  };

  const pecas = new Map();
  let fila = [], quadroFila = 0;
  const soltar = () => {
    quadroFila = 0;
    fila.sort((a, b) => a.y - b.y || a.x - b.x).forEach(({ peca }, ordem) => {
      const tipo = pecas.get(peca), atraso = Math.min(ordem, 9) * 110;
      if (tipo === 'titulo') tocarTitulo(peca, atraso); else tocar(peca, tipo, atraso);
    });
    fila = [];
  };
  // A margem de cima enorme inclui o que passou rápido demais: nada fica escondido para trás.
  const olho = new IntersectionObserver(entradas => {
    entradas.forEach(entrada => {
      if (!entrada.isIntersecting) return;
      olho.unobserve(entrada.target);
      fila.push({ peca: entrada.target, y: Math.round(entrada.boundingClientRect.top / 40), x: entrada.boundingClientRect.left });
    });
    if (fila.length && !quadroFila) quadroFila = requestAnimationFrame(soltar);
  }, { threshold: 0, rootMargin: '99999px 0px -9% 0px' });

  const fora = '.hero,.prod__corpo,.barra__t,.mv-story,.mv-lista,.mv-fecho,[hidden]';
  const receita = [
    ['titulo', 'h1,h2'],
    ['zoom', '.gal figure,.bl .mk,.split__media,.gallery img,.article-gallery__rail,.proj__capa,.tela,.ping-ui,.cores span,.barras,.poke-story__media,.tool-card,.obra__foto,.marcas>span'],
    ['quique', '.serv,.principle,.prod,.fatos span,.editorial,.article-row,.proj__t,.obra__t,.pullquote,.forma form>*,.newsletter__form,.service-block__terms>*,.nav-cta,.button,.button--whatsapp,.ver-feito,.voltar,.bl li,.prox b'],
    ['dissolve', 'p,.eyebrow,.capa h1,h3,.article-body>figure,.article-body>ul,.prox small,.bl small,.bl b']
  ];
  const preparar = () => {
    receita.forEach(([tipo, seletor]) => main.querySelectorAll(seletor).forEach(peca => {
      if (pecas.has(peca) || peca.closest(fora)) return;
      // Uma peça dentro de outra que já se move não se move de novo.
      for (let pai = peca.parentElement; pai && pai !== main; pai = pai.parentElement) if (pecas.has(pai)) return;
      if ([...pecas.keys()].some(outra => peca.contains(outra))) return;
      const palavras = tipo === 'titulo' ? partir(peca) : [];
      if (tipo === 'titulo' && !palavras.length) return;
      pecas.set(peca, tipo);
      peca.classList.add(palavras.length ? 'mv-pre-w' : 'mv-pre');
      olho.observe(peca);
    }));
  };

  /* ---------- Rolagem contínua ---------- */
  const limite = valor => Math.min(1, Math.max(0, valor));
  const entre = (valor, de, ate) => limite((valor - de) / (ate - de));
  const curva = valor => valor * valor * (3 - 2 * valor);
  const volta = valor => { const t = valor - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t; };
  const nevoa = valor => valor > .05 ? `blur(${valor}px)` : 'none';
  const cenas = [];
  const cena = (secao, medir, pintar) => { if (secao) cenas.push({ secao, medir, pintar, atual: null }); };
  const presa = secao => limite(-secao.getBoundingClientRect().top / Math.max(secao.offsetHeight - innerHeight, 1));
  const saindo = secao => limite(-secao.getBoundingClientRect().top / Math.max(secao.offsetHeight, 1));
  const cruzando = secao => { const r = secao.getBoundingClientRect(); return limite((innerHeight - r.top) / (innerHeight + r.height)); };

  /* Paradas: trechos em que a cena está no meio do caminho (fora de foco).
     Quem solta a rolagem ali é levado até o fim do trecho, no sentido em que ia. */
  const paradas = [];
  const parada = (secao, topo, curso, zonas) => paradas.push({
    zonas, y: p => scrollY + secao.getBoundingClientRect().top - topo() + p * curso(secao)
  });

  const montarCenas = () => {
    // Topos: a imagem cresce e o texto se dissolve quando a página sobe.
    const heroi = document.querySelector('.hero');
    if (heroi) {
      const mundo = heroi.querySelector('.scene'), texto = heroi.querySelector('.hero-content');
      cena(heroi, saindo, p => {
        mundo.style.transform = `scale(${1 + p * .3})`;
        texto.style.translate = `0 ${p * -22}vh`;
        texto.style.filter = p > .001 ? `opacity(${1 - entre(p, .1, .7)}) blur(${entre(p, .1, .7) * 14}px)` : '';
      });
    }
    document.querySelectorAll('.capa').forEach(capa => {
      const foto = capa.querySelector(':scope>img'), texto = capa.querySelector(':scope>.shell>div');
      cena(capa, saindo, p => {
        foto.style.transform = `scale(${1 + p * .28})`;
        texto.style.translate = `0 ${p * -90}px`;
        texto.style.filter = p > .001 ? `opacity(${1 - entre(p, .25, .85)}) blur(${entre(p, .25, .85) * 12}px)` : '';
      });
    });
    // Fotos em moldura: zoom lento enquanto cruzam a tela.
    document.querySelectorAll('.gal figure>img,.service-block__media>img,.split__media>img,.proj__capa>img,.obra__foto:not(.obra__foto--marca)>img').forEach(foto => {
      foto.parentElement.classList.add('mv-corta');
      cena(foto.parentElement, cruzando, p => { foto.style.scale = String(1.2 - p * .2); });
    });

    /* Sobre nós: título sai, foto e texto entram, o preto sobe e cobre. */
    const historia = document.querySelector('.poke-story');
    if (!historia) return;
    const lista = document.querySelector('.poke-principles-story'), fecho = document.querySelector('.poke-closing-story');
    const cabe = (secao, classe, blocos) => {
      secao.classList.add(classe);
      const ok = innerHeight >= 560 && blocos().every(bloco => bloco.scrollHeight <= innerHeight + 2 && [...bloco.querySelectorAll('.shell')].every(dentro => dentro.getBoundingClientRect().height <= innerHeight - 96));
      if (!ok) secao.classList.remove(classe);
      return ok;
    };
    if (cabe(historia, 'mv-story', () => [...historia.querySelector('.poke-story__pin').children])) {
      const q = seletor => historia.querySelector(seletor);
      const titulo = q('.poke-story__title'), lead = q('.poke-story__lead'), problema = q('.poke-story__problem'), moldura = q('.poke-story__media'), foto = q('.poke-story__media img'), pergunta = q('.poke-story__question');
      const falas = [...q('.poke-story__copy').children], texto = pergunta.querySelector('.shell'), pino = pergunta.parentElement, gritos = [...texto.firstElementChild.children, ...texto.querySelectorAll('li')];
      const estreito = innerWidth <= 850;
      partir(titulo.querySelector('h1'));
      tocarTitulo(titulo.querySelector('h1'), 150);
      tocar(lead.firstElementChild || lead, 'dissolve', 750);
      foto.animate([{ opacity: 0, filter: 'blur(14px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 1200, delay: 350, easing: maciez, fill: 'backwards' });
      // A foto da abertura é a mesma da segunda cena: começa no canto livre e viaja até o lugar dela.
      const lugar = { x: 0, y: 0, s: 1 };
      const canto = peca => { let x = 0, y = 0; for (let n = peca; n && n !== pino; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return { x, y, w: peca.offsetWidth, h: peca.offsetHeight }; };
      const situar = () => {
        const m = canto(moldura), l = canto(lead), t = canto(titulo);
        if (innerWidth <= 850) { lugar.x = lugar.y = 0; lugar.s = 1; return; }
        lugar.s = Math.min(l.w / m.w, (l.y - 28 - 96) / m.h);
        lugar.x = l.x - m.x; lugar.y = Math.max(96, Math.min(t.y, l.y - 28 - m.h * lugar.s)) - m.y;
      };
      situar();
      moldura.style.transformOrigin = '0 0';
      const ressituar = () => { situar(); cenas.forEach(item => { if (item.secao === historia) item.atual = null; }); pedir(); };
      addEventListener('resize', ressituar);
      // A letra do site chega depois e muda o tamanho dos textos: mede de novo.
      document.fonts?.ready.then(ressituar);
      cena(historia, presa, p => {
        const sai = curva(entre(p, .07, .28)), entra = curva(entre(p, .2, .42)), preto = curva(entre(p, .6, .78));
        titulo.style.transform = `translate3d(${-70 * sai}vw,${-8 * sai}vh,0) scale(${1 - sai * .12})`;
        titulo.style.opacity = 1 - sai; titulo.style.filter = nevoa(sai * 14);
        lead.style.transform = `translate3d(0,${(estreito ? 14 : 30) * sai}vh,0)`; lead.style.opacity = 1 - sai;
        problema.style.visibility = preto < 1 ? 'visible' : 'hidden';
        const viagem = curva(entre(p, .07, .4));
        moldura.style.transform = `translate3d(${lugar.x * (1 - viagem)}px,${lugar.y * (1 - viagem)}px,0) scale(${lugar.s + (1 - lugar.s) * viagem})`;
        foto.style.transform = `scale(${1.3 - .3 * entre(p, 0, .7)})`;
        falas.forEach((fala, i) => {
          const t = entre(p, .27 + i * .035, .4 + i * .035);
          fala.style.opacity = t; fala.style.transform = `translate3d(0,${90 * (1 - volta(t))}px,0)`; fala.style.filter = nevoa((1 - t) * 10);
        });
        const falta = (1 - preto) * 100;
        pergunta.style.visibility = preto > 0 ? 'visible' : 'hidden';
        pergunta.style.transform = falta ? `translateY(${falta}%)` : 'none';
        texto.style.transform = falta ? `translateY(${falta / 100 * -innerHeight}px)` : 'none';
        pino.style.background = preto === 1 ? '#000' : '';
        gritos.forEach((grito, i) => {
          const t = entre(p, .68 + i * .035, .84 + i * .035);
          grito.style.opacity = t; grito.style.transform = `translate3d(0,${110 * (1 - volta(t))}px,0) scale(${.88 + .12 * t})`; grito.style.filter = nevoa((1 - t) * 12);
        });
      });
    }
    if (historia.classList.contains('mv-story')) {
      const falas = historia.querySelector('.poke-story__copy').children.length, gritos = 2 + historia.querySelectorAll('.poke-story__question li').length;
      parada(historia, () => 0, secao => secao.offsetHeight - innerHeight, [[.07, .4 + (falas - 1) * .035], [.6, .84 + (gritos - 1) * .035]]);
    }
    if (innerWidth > 850 && cabe(lista, 'mv-lista', () => [lista.firstElementChild])) {
      const titulo = lista.querySelector('.poke-principles-story__heading'), itens = [...lista.querySelectorAll('.principle')];
      cena(lista, secao => limite((innerHeight * .95 - secao.getBoundingClientRect().top) / (secao.offsetHeight - innerHeight * .05)), p => {
        const t0 = entre(p, .1, .3);
        titulo.style.opacity = t0; titulo.style.transform = `translate3d(0,${90 * (1 - volta(t0))}px,0)`; titulo.style.filter = nevoa((1 - t0) * 12);
        itens.forEach((item, i) => {
          const t = entre(p, .25 + i * .1, .42 + i * .1);
          item.style.opacity = t; item.style.transform = `translate3d(0,${110 * (1 - volta(t))}px,0) scale(${.94 + .06 * t})`; item.style.filter = nevoa((1 - t) * 8);
        });
      });
    }
    if (lista.classList.contains('mv-lista')) parada(lista, () => innerHeight * .95, secao => secao.offsetHeight - innerHeight * .05, [[.04, .72]]);
    if (cabe(fecho, 'mv-fecho', () => [fecho.firstElementChild])) {
      const [titulo, acao, fotos] = fecho.querySelector('.shell>div').children;
      cena(fecho, secao => limite((innerHeight * .7 - secao.getBoundingClientRect().top) / (secao.offsetHeight - innerHeight * .3)), p => {
        const t = curva(entre(p, .05, .6)), b = entre(p, .55, .8);
        titulo.style.opacity = t; titulo.style.transformOrigin = '0 50%'; titulo.style.transform = `scale(${.62 + .38 * t})`; titulo.style.filter = nevoa((1 - t) * 16);
        [...fotos.children].forEach((peca, i) => {
          const f = entre(p, .3 + i * .09, .52 + i * .09);
          peca.style.opacity = f; peca.style.transform = `scale(${.7 + .3 * volta(f)})`; peca.style.filter = nevoa((1 - f) * 12);
        });
        acao.style.opacity = b; acao.style.transform = `translate3d(0,${70 * (1 - volta(b))}px,0)`;
      });
      parada(fecho, () => innerHeight * .7, secao => secao.offsetHeight - innerHeight * .3, [[.05, .8]]);
    }
  };

  // Uma inércia leve segue a rolagem, então nada anda aos trancos.
  let quadro = 0;
  const pintar = () => {
    quadro = 0;
    let falta = false;
    const alvos = cenas.map(item => item.medir(item.secao));
    cenas.forEach((item, i) => {
      if (item.atual === alvos[i]) return;
      item.atual = item.atual === null || Math.abs(alvos[i] - item.atual) < .0004 ? alvos[i] : item.atual + (alvos[i] - item.atual) * .16;
      if (item.atual !== alvos[i]) falta = true;
      item.pintar(item.atual);
    });
    if (falta) quadro = requestAnimationFrame(pintar);
  };
  const pedir = () => { if (!quadro) quadro = requestAnimationFrame(pintar); };

  /* ---------- Rolagem com inércia ----------
     A roda do mouse move um alvo e a página vai até ele como numa mola, sem tranco:
     quando a pessoa para, ela ainda anda um pouco e estaciona devagar.
     No toque, a inércia já é do aparelho. */
  const FIRME = 7.5, MANSA = 4.2;
  let onde = 0, alvo = 0, veloz = 0, forca = FIRME, relogio = 0, viva = 0, sentido = 1, antes = scrollY, lido = 0, tocando = false, espera2 = 0;
  const fundo = () => document.documentElement.scrollHeight - innerHeight;
  const parar = () => { cancelAnimationFrame(viva); viva = 0; veloz = 0; };
  const andar = agora => {
    const dt = Math.min((agora - relogio) / 1000, .05); relogio = agora;
    // Algo mudou a página no caminho (um item abriu, por exemplo): segue a partir dali.
    const desvio = scrollY - lido;
    if (Math.abs(desvio) > 2) { onde += desvio; alvo += desvio; }
    alvo = Math.min(Math.max(alvo, 0), fundo());
    const k = veloz + forca * (onde - alvo), queda = Math.exp(-forca * dt), longe = onde - alvo;
    onde = alvo + (longe + k * dt) * queda;
    veloz = (veloz - forca * k * dt) * queda;
    const chegou = Math.abs(alvo - onde) < .4 && Math.abs(veloz) < 8;
    scrollTo({ top: chegou ? alvo : onde, behavior: 'instant' });
    lido = scrollY;
    if (chegou) { viva = 0; veloz = 0; } else viva = requestAnimationFrame(andar);
  };
  const partirPara = (destino, mola) => {
    if (!viva) { onde = lido = scrollY; veloz = 0; relogio = performance.now(); }
    alvo = destino; forca = mola;
    if (!viva) viva = requestAnimationFrame(andar);
  };
  const acomodar = () => {
    if (tocando || document.querySelector('dialog[open]')) return;
    const chegada = viva ? alvo : scrollY;
    for (const { zonas, y } of paradas) for (const [de, ate] of zonas) {
      const a = y(de), b = y(ate);
      if (chegada > a + 6 && chegada < b - 6) { partirPara(sentido > 0 ? b : a, MANSA); return; }
    }
  };
  const depois = ms => { clearTimeout(espera2); if (paradas.length) espera2 = setTimeout(acomodar, ms); };
  const rolaPorDentro = (peca, dy) => {
    for (; peca && peca !== document.body && peca !== document.documentElement; peca = peca.parentElement) {
      if (peca.tagName === 'DIALOG') return true;
      const sobra = peca.scrollHeight - peca.clientHeight;
      if (sobra > 1 && /auto|scroll/.test(getComputedStyle(peca).overflowY) && (dy > 0 ? peca.scrollTop < sobra - 1 : peca.scrollTop > 0)) return true;
    }
    return false;
  };
  addEventListener('wheel', evento => {
    if (evento.defaultPrevented || evento.ctrlKey || evento.metaKey || evento.shiftKey || !evento.deltaY || Math.abs(evento.deltaX) > Math.abs(evento.deltaY)) return;
    if (document.querySelector('dialog[open]') || rolaPorDentro(evento.target, evento.deltaY) || getComputedStyle(document.body).overflowY === 'hidden' && getComputedStyle(document.documentElement).overflowY === 'hidden') return;
    evento.preventDefault();
    const passo = evento.deltaY * (evento.deltaMode === 1 ? 36 : evento.deltaMode === 2 ? innerHeight * .9 : 1) * 1.15;
    const novo = Math.sign(passo);
    // Mudou de ideia no meio: responde na hora, a partir de onde está.
    const base = viva && novo === sentido && forca === FIRME ? alvo : viva ? onde : scrollY;
    let destino = base + passo;
    // Girou de novo enquanto a cena se acomodava: só apressa o que falta.
    if (viva && novo === sentido && forca === MANSA) destino = novo > 0 ? Math.max(alvo, destino) : Math.min(alvo, destino);
    sentido = novo;
    partirPara(Math.min(Math.max(destino, 0), fundo()), FIRME);
    depois(150);
  }, { passive: false });
  addEventListener('touchstart', () => { tocando = true; parar(); clearTimeout(espera2); }, { passive: true });
  ['touchend', 'touchcancel'].forEach(nome => addEventListener(nome, evento => { tocando = evento.touches.length > 0; depois(170); }, { passive: true }));
  addEventListener('pointerdown', evento => { if (evento.pointerType === 'mouse') { parar(); clearTimeout(espera2); } });
  addEventListener('keydown', () => { parar(); clearTimeout(espera2); });
  addEventListener('scroll', () => {
    if (!viva && scrollY !== antes) { sentido = scrollY > antes ? 1 : -1; if (!('onscrollend' in window)) depois(190); else clearTimeout(espera2); }
    antes = scrollY;
  }, { passive: true });
  addEventListener('scrollend', () => { if (!viva) depois(60); });

  montarCenas();
  preparar();
  pintar();
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  addEventListener('poke:content-ready', () => { preparar(); pedir(); });
})();
