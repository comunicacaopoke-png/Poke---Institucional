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
      const falas = [...q('.poke-story__copy').children], texto = pergunta.querySelector('.shell'), pino = pergunta.parentElement, gritos = [...texto.children];
      const estreito = innerWidth <= 850;
      partir(titulo.querySelector('h1'));
      tocarTitulo(titulo.querySelector('h1'), 150);
      tocar(lead.firstElementChild || lead, 'dissolve', 750);
      cena(historia, presa, p => {
        const sai = curva(entre(p, .07, .28)), entra = curva(entre(p, .2, .42)), preto = curva(entre(p, .6, .78));
        titulo.style.transform = `translate3d(${-70 * sai}vw,${-8 * sai}vh,0) scale(${1 - sai * .12})`;
        titulo.style.opacity = 1 - sai; titulo.style.filter = nevoa(sai * 14);
        lead.style.transform = `translate3d(0,${(estreito ? 14 : -60) * sai}vh,0)`; lead.style.opacity = 1 - sai;
        problema.style.opacity = entre(p, .2, .3); problema.style.visibility = p > .2 && preto < 1 ? 'visible' : 'hidden';
        moldura.style.transform = `translate3d(${-40 * (1 - entra)}vw,${(estreito ? -12 : 50) * (1 - entra)}vh,0) scale(${.7 + entra * .3 - preto * .08})`;
        foto.style.transform = `scale(${1.45 - .45 * entre(p, .2, .7)})`;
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
          const t = entre(p, .68 + i * .05, .84 + i * .05);
          grito.style.opacity = t; grito.style.transform = `translate3d(0,${110 * (1 - volta(t))}px,0) scale(${.88 + .12 * t})`; grito.style.filter = nevoa((1 - t) * 12);
        });
      });
    }
    if (innerWidth > 850 && cabe(lista, 'mv-lista', () => [lista.firstElementChild])) {
      const titulo = lista.querySelector('.poke-principles-story__heading'), itens = [...lista.querySelectorAll('.principle')];
      cena(lista, secao => limite((innerHeight * .6 - secao.getBoundingClientRect().top) / (secao.offsetHeight - innerHeight * .4)), p => {
        const t0 = entre(p, 0, .2);
        titulo.style.opacity = t0; titulo.style.transform = `translate3d(0,${90 * (1 - volta(t0))}px,0)`; titulo.style.filter = nevoa((1 - t0) * 12);
        itens.forEach((item, i) => {
          const t = entre(p, .2 + i * .14, .36 + i * .14);
          item.style.opacity = t; item.style.transform = `translate3d(0,${110 * (1 - volta(t))}px,0) scale(${.94 + .06 * t})`; item.style.filter = nevoa((1 - t) * 8);
        });
      });
    }
    if (cabe(fecho, 'mv-fecho', () => [fecho.firstElementChild])) {
      const [titulo, acao] = fecho.querySelector('.shell>div').children;
      cena(fecho, secao => limite((innerHeight * .7 - secao.getBoundingClientRect().top) / (secao.offsetHeight - innerHeight * .3)), p => {
        const t = curva(entre(p, .05, .6)), b = entre(p, .55, .8);
        titulo.style.opacity = t; titulo.style.transformOrigin = '0 50%'; titulo.style.transform = `scale(${.62 + .38 * t})`; titulo.style.filter = nevoa((1 - t) * 16);
        acao.style.opacity = b; acao.style.transform = `translate3d(0,${70 * (1 - volta(b))}px,0)`;
      });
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

  montarCenas();
  preparar();
  pintar();
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  addEventListener('poke:content-ready', () => { preparar(); pedir(); });
})();
