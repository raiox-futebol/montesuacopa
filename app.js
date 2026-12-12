/* Monte sua Copa – lógica da página
   Dados: data/jogos.json (calendário), data/precos.json (preços) e data/selecoes.json (seleções, grupos e bandeiras).
   Estado: jogos marcados [codigo, categoria], quantidade de ingressos por jogo (1 a 10; a FIFA vende até 10 por jogo)
   e seleção escolhida (chave ou null; nenhuma ao abrir a página).
   O site não calcula desconto nenhum: o total é sempre a soma dos preços inteiros × quantidade. */

(function () {
  'use strict';

  var FASE = { grupos: 'Grupos', brasil: 'Grupos', oitavas: 'Oitavas', quartas: 'Quartas', semifinal: 'Semifinal', final: 'Final', terceiro: '3º lugar' };
  var DIA = { seg: 'Seg', ter: 'Ter', qua: 'Qua', qui: 'Qui', sex: 'Sex', 'sáb': 'Sáb', dom: 'Dom' };
  // dia por extenso, sem "-feira" (usado no celular)
  var DIA_LONGO = { seg: 'Segunda', ter: 'Terça', qua: 'Quarta', qui: 'Quinta', sex: 'Sexta', 'sáb': 'Sábado', dom: 'Domingo' };
  // Confrontos da fase de grupos: vêm prontos do calendário oficial da FIFA (campo "selecoes" em data/jogos.json).
  var COLUNAS = [['grupos'], ['brasil'], ['oitavas'], ['quartas'], ['semifinal'], ['final', 'terceiro']];
  var MAX_QTD = 10;

  var estadios = [], precos = {}, estimados = {}, notas = {}, avisos = {}, dicas = {}, jogos = {};
  var selecoes = {}, SLOT = {}, chavesPO = [];
  var st = { sel: [], qtd: {}, time: null };

  // valores sempre inteiros: sem centavos, com ponto de milhar (R$ 1.650)
  function brl(v) { return 'R$ ' + Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function jogosDoGrupo(g) {
    return Object.keys(jogos).filter(function (c) { return (jogos[c].fase === 'grupos' || jogos[c].fase === 'brasil') && jogos[c].x === g; })
      .sort(function (a, b) { return +a.slice(1) - +b.slice(1); });
  }
  // nos confrontos, "Repescagem 1" vira "Repesc. 1" para não quebrar a linha
  function curto(nome) { return nome.replace('Repescagem', 'Repesc.'); }
  function nomeSel(k) { return selecoes[k] ? curto(selecoes[k].nome) : k; }

  // os dois lados do confronto, como texto
  function lados(codigo) {
    var fase = jogos[codigo].fase, x = jogos[codigo].x;
    if (fase === 'grupos' || fase === 'brasil') {
      return jogos[codigo].sel.map(nomeSel);
    }
    var p = x.split('-'), a = p[0], b = p[1];
    if (fase === 'oitavas') return [a[0] + 'º Grupo ' + a[1], b[0] + 'º Grupo ' + b[1]];
    if (fase === 'terceiro') return ['Perd. M' + a, 'Perd. M' + b];
    if (fase === 'final') return [];
    return ['Venc. M' + a, 'Venc. M' + b];
  }

  /* Possíveis confrontos no mata-mata: quem pode chegar a cada lado do jogo.
     Só oitavas e quartas: bandeiras das seleções dos grupos que alimentam o lado. */
  function gruposDoLado(sd, fase) {
    if (fase === 'oitavas') return [sd[1]];
    var ant = jogos['M' + sd], p = ant.x.split('-');
    return gruposDoLado(p[0], ant.fase).concat(gruposDoLado(p[1], ant.fase));
  }
  function possiveisHTML(codigo, T) {
    var j = jogos[codigo], fase = j.fase;
    if (['oitavas', 'quartas'].indexOf(fase) < 0) return '';
    var nomes = [];
    var lado = function (sd) {
      var gs = gruposDoLado(sd, fase);
      return '<span class="poss-lado">' + gs.map(function (g) {
        return '<span class="poss-grupo">' + [1, 2, 3, 4].map(function (n) {
          var t = SLOT[g + n];
          if (!t) return '';
          nomes.push(t.nome_completo);
          var m = t.bandeira ? bandeira(t.bandeira) : '<span class="po-pos">' + g + n + '</span>';
          return '<span class="poss-sel' + (T && T.chave === t.chave ? ' eu' : '') + '" title="' + esc(t.nome_completo) + '">' + m + '</span>';
        }).join('') + '</span>';
      }).join('') + '</span>';
    };
    var p = j.x.split('-');
    // o "x" no meio: bandeiras do lado A à esquerda dele, do lado B à direita
    var html = lado(p[0]) + '<i>x</i>' + lado(p[1]);
    return '<span class="poss poss-' + fase + '" role="note" aria-label="Possíveis confrontos: ' + esc(nomes.join(', ')) + '">' + html + '</span>';
  }

  function precoDe(codigo, cat) {
    var j = jogos[codigo];
    var p = j && precos[j.uf] && precos[j.uf][j.fase];
    return p && cat ? p[cat - 1] : null;
  }
  function qtdDe(codigo) { return st.qtd[codigo] || 1; }
  function entrada(codigo) {
    for (var i = 0; i < st.sel.length; i++) if (st.sel[i][0] === codigo) return st.sel[i];
    return null;
  }
  // jogos da seleção na fase de grupos
  function jogosDoTime(t) {
    return jogosDoGrupo(t.grupo).filter(function (c) { return jogos[c].sel.indexOf(t.chave) >= 0; });
  }
  // caminho no mata-mata se terminar o grupo em 1º ou 2º: [oitavas, quartas, semifinal]
  function depois(fase, anterior) {
    return Object.keys(jogos).filter(function (c) { return jogos[c].fase === fase && jogos[c].x.split('-').indexOf(anterior.slice(1)) >= 0; })[0];
  }
  function caminho(t, pos) {
    var o = Object.keys(jogos).filter(function (c) { return jogos[c].fase === 'oitavas' && jogos[c].x.split('-').indexOf(pos + t.grupo) >= 0; })[0];
    var q = depois('quartas', o), s = depois('semifinal', q);
    return [o, q, s];
  }

  /* Rota no confronto: o nome da seleção escolhida vira a "tag" dentro do texto do jogo.
     Azul-escuro = jogo certo (fase de grupos); azul-claro = possibilidade (mata-mata).
     Devolve o HTML do confronto. */
  function confrontoHTML(codigo, T, c1, c2) {
    var j = jogos[codigo], fase = j.fase, nomes = lados(codigo), marca = [false, false], certo = false;
    if (T) {
      if (fase === 'grupos' || fase === 'brasil') {
        if (j.x === T.grupo) {
          if (j.sel.indexOf(T.chave) >= 0) { certo = true; marca = j.sel.map(function (k) { return k === T.chave; }); }
        }
      } else {
        var lad = j.x.split('-');
        if (fase === 'final' || fase === 'terceiro') {
          // a seleção chega pela semi do caminho de 1º ou do de 2º
          lad.forEach(function (sd, k) { if (sd === c1[2].slice(1) || sd === c2[2].slice(1)) marca[k] = true; });
          if (marca[0] && marca[1]) { nomes = ['', (fase === 'final' ? 'Venc.' : 'Perd.') + ' da outra semi']; marca = [true, false]; }
        } else {
          [c1, c2].forEach(function (c, k) {
            var i = c.indexOf(codigo);
            if (i < 0) return;
            var chave = i === 0 ? (k ? '2' : '1') + T.grupo : c[i - 1].slice(1);
            lad.forEach(function (sd, n) { if (sd === chave) marca[n] = true; });
          });
        }
      }
    }
    if (fase === 'final' && !(T && (marca[0] || marca[1]))) return '';
    // lado A | x | lado B: no celular o "x" fica no meio da caixa
    var lado = nomes.map(function (n, k) {
      return marca[k] ? '<span class="tag-name' + (certo ? ' br' : '') + '">' + esc(curto(T.nome)) + '</span>' : esc(n);
    });
    return '<span class="cf-a">' + lado[0] + '</span><span class="cf-x"> x </span><span class="cf-b">' + lado[1] + '</span>';
  }

  /* ---------- ações ---------- */

  // clique numa categoria marca o jogo; clicar de novo na mesma categoria desmarca
  function clicarCat(codigo, cat) {
    var en = entrada(codigo);
    if (en && en[1] === cat) st.sel = st.sel.filter(function (s) { return s[0] !== codigo; });
    else if (en) st.sel = st.sel.map(function (s) { return s[0] === codigo ? [codigo, cat] : s; });
    else st.sel = st.sel.concat([[codigo, cat]]);
    render();
  }

  // 2º clique na seleção marcada oculta a rota
  function setTime(k) {
    st.time = (k && st.time !== k) ? k : null;
    render();
  }

  /* ---------- montagem fixa (uma vez) ---------- */

  function bandeira(svg) {
    return '<svg aria-hidden="true" viewBox="0 0 30 20" class="flag">' + svg + '</svg>';
  }

  function montarSelecoes() {
    var n = Object.keys(selecoes).filter(function (k) { return !selecoes[k].repescagem; }).length;
    document.getElementById('selecoes-count').textContent = n + ' de 32';
    document.getElementById('groups').innerHTML = 'ABCDEFGH'.split('').map(function (g) {
      var vagas = [1, 2, 3, 4].map(function (p) {
        var t = SLOT[g + p];
        if (!t) return '<li class="slot-empty"><b>' + g + p + '</b><span>a definir</span></li>';
        // vaga da repescagem: clicável (a rota da vaga já existe); no lugar da bandeira, a posição
        var marca = t.repescagem ? '<span class="po-pos" aria-hidden="true">' + g + p + '</span>' : bandeira(t.bandeira);
        return '<li><button type="button" class="team' + (t.repescagem ? ' team-po' : '') + '" data-team="' + t.chave + '" title="' + esc(t.nome_completo) + ' · ' + g + p + '">' +
          marca + (t.repescagem ? '<span class="po-nome"><span class="po-longo">' + esc(t.nome_completo) + '</span><span class="po-curto">' + esc(t.nome_completo.replace('Repescagem', 'Repesc.')) + '</span></span>' : '<span>' + esc(t.nome_completo) + '</span>') + '</button></li>';
      }).join('');
      return '<div class="group" role="group" aria-label="Grupo ' + g + '"><div class="group-name">Grupo ' + g + '</div><ul>' + vagas + '</ul></div>';
    }).join('');
    // as 6 seleções que disputam a repescagem (sem clique)
    // confrontos sorteados da repescagem (sem clique)
    document.getElementById('po-list').innerHTML = chavesPO.map(function (c) {
      // "Repescagem 1: Áustria [bandeira] x [bandeira] El Salvador"
      return '<li><b class="po-vaga">' + esc(c.vaga) + ':</b>' + c.selecoes.map(function (t, i) {
        var nome = '<span>' + esc(t.nome) + '</span>';
        return '<span class="po-sel">' + (i === 0 ? nome + bandeira(t.bandeira) : bandeira(t.bandeira) + nome) + '</span>';
      }).join('<span class="po-x">x</span>') + '</li>';
    }).join('');
  }

  function montarEstadios() {
    var opcoes = '';
    for (var q = 1; q <= MAX_QTD; q++) opcoes += '<option value="' + q + '">' + q + '</option>';
    var html = estadios.map(function (e) {
      var linhas = e.jogos.map(function (j) {
        var p = precos[e.uf] && precos[e.uf][j.fase];
        var info = '<div class="game-info"><div class="game-phase ph-' + j.fase + '">' + FASE[j.fase] + '</div>' +
          '<div class="game-match" data-match="' + j.codigo + '"></div></div>';
        // possíveis confrontos do mata-mata: linha própria, embaixo, na largura toda do jogo
        var temPoss = ['oitavas', 'quartas'].indexOf(j.fase) >= 0;
        var poss = temPoss ? '<div class="game-poss" data-poss="' + j.codigo + '"></div>' : '';
        var resto;
        if (p) {
          var botoes = [1, 2, 3].map(function (n) {
            var dis = p[n - 1] == null;
            return '<button type="button" class="cat c' + n + '" data-code="' + j.codigo + '" data-cat="' + n + '"' +
              (dis ? ' disabled' : '') + ' aria-pressed="false" aria-label="Categoria ' + n + '">' + n + '</button>';
          }).join('');
          resto = '<div class="controls"><select class="qtd" data-qtd="' + j.codigo + '" aria-label="Quantidade de ingressos do ' + j.codigo + '">' + opcoes + '</select>' +
            '<div class="cats" role="group" aria-label="Categoria do ' + j.codigo + '">' + botoes + '</div></div>' +
            '<span class="game-price" data-price="' + j.codigo + '"></span>';
        } else {
          resto = '<div class="no-price-box">Preço não divulgado</div>';
        }
        return '<div class="game' + (p ? '' : ' no-price') + (temPoss ? ' tem-poss' : '') + '" data-game="' + j.codigo + '">' +
          '<div class="game-sub"><b class="game-code">' + j.codigo + '</b><span class="game-hora">' + j.hora + '</span><span class="game-date"><span class="d-curto">' + DIA[j.dia] + ', </span><span class="d-longo">' + DIA_LONGO[j.dia] + '</span><span class="d-data">' + j.data + '</span></span></div>' + info + resto + poss + '</div>';
      }).join('');
      // no celular, cada estádio começa recolhido (só o título); tocar no título abre e fecha a seção inteira,
      // incluindo o aviso vermelho do estádio, que fica no fim do card, quando houver (avisos_estadio em data/precos.json)
      var aviso = avisos[e.uf] ? '<div role="note" class="box box-red city-note">' + avisos[e.uf] + '</div>' : '';
      // dica do estádio (dicas_estadio em data/precos.json): caixa clara logo abaixo do aviso vermelho
      if (dicas[e.uf]) aviso += '<div role="note" class="box box-dica city-note">' + dicas[e.uf] + '</div>';
      return '<div class="city-block" data-city="' + e.uf + '"><section class="card city"><div class="city-body"><div class="games">' +
        '<div class="games-head"><h2><button type="button" class="city-toggle" data-toggle="' + e.uf + '" aria-expanded="false">' +
        esc(e.cidade) + ' <span>' + esc(e.estadio) + '</span><b class="rota-count" hidden></b><i class="chev" aria-hidden="true"></i></button></h2>' +
        '<span class="col-label col-qtd">Qtd.</span><span class="col-label col-cat">Categoria</span><span class="col-label col-price">Inteira</span></div>' +
        // no celular, o mapa fica recolhido acima da lista de jogos e abre ao tocar
        '<details class="map-mobile"><summary>Ver mapa do estádio</summary>' +
        '<img src="' + e.mapa + '" alt="Mapa de categorias do ' + esc(e.estadio) + '" loading="lazy"></details>' +
        linhas + '</div>' +
        '<figure class="map"><span>Selecione uma categoria em cada jogo para ver o preço.</span>' +
        '<img src="' + e.mapa + '" alt="Mapa de categorias do ' + esc(e.estadio) + '" loading="lazy"></figure>' +
        '</div>' + aviso + '</section></div>';
    }).join('');
    document.getElementById('cidades').innerHTML = html;
  }

  function icone(tipo, tam) {
    if (tipo === 'red') return '<svg role="img" aria-label="sem preço" viewBox="0 0 16 16" class="ic ic-' + tam + '"><circle cx="8" cy="8" r="8" fill="#c81e1e"/><path d="M8 3.6V9" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/><circle cx="8" cy="12" r="1.2" fill="#ffffff"/></svg>';
    return '<svg role="img" aria-label="valor estimado" viewBox="0 0 16 16" class="ic ic-' + tam + '"><circle cx="8" cy="8" r="8" fill="#f5b700"/><path d="M8 3.6V9" stroke="#1f2933" stroke-width="2" stroke-linecap="round"/><circle cx="8" cy="12" r="1.2" fill="#1f2933"/></svg>';
  }

  function montarTabelaFases() {
    var html = estadios.map(function (e) {
      var tds = COLUNAS.map(function (fases) {
        var temJogo = e.jogos.some(function (j) { return fases.indexOf(j.fase) >= 0; });
        if (!temJogo) return '<td class="none">—</td>';
        var fase = fases[0], p = precos[e.uf] && precos[e.uf][fase];
        if (!p) return '<td><span class="chip-gray"><b>Preço não divulgado</b></span></td>';
        var est = (estimados[e.uf] && estimados[e.uf][fase]) || [];
        var vals = [3, 2, 1].map(function (n) {
          var v = p[n - 1];
          var base = '<span class="v"><i class="sq c' + n + '"></i>' + (v == null ? icone('red', 16) : v) + '</span>';
          return (v != null && est.indexOf(n) >= 0) ? '<span class="v-est">' + base + icone('yel', 12) + '</span>' : base;
        }).join('');
        var nota = (notas[e.uf] && notas[e.uf][fase]) ? '<span class="cell-note">' + esc(notas[e.uf][fase]) + '</span>' : '';
        return '<td>' + nota + '<span class="vals">' + vals + '</span></td>';
      }).join('');
      return '<tr><th scope="row"><b>' + esc(e.cidade) + '</b><br><span>' + esc(e.estadio) + '</span></th>' + tds + '</tr>';
    }).join('');
    document.getElementById('phases-body').innerHTML = html;
  }

  /* ---------- atualização (a cada clique) ---------- */

  function render() {
    // seleção escolhida e rota
    var T = st.time ? selecoes[st.time] : null;
    document.querySelectorAll('[data-team]').forEach(function (b) {
      var on = b.getAttribute('data-team') === st.time;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    });
    document.getElementById('clear-team').hidden = !T;
    var c1 = [], c2 = [];
    if (T) {
      var certos = jogosDoTime(T);
      c1 = caminho(T, '1'); c2 = caminho(T, '2');
      var cid = function (c) { return jogos[c].cidade; };
      var g = certos.map(cid);
      var plural = /s$/.test(T.artigo || '');
      var quem = (T.artigo ? T.artigo + ' ' : '') + T.nome;
      var classif = plural ? 'se classificarem' : 'se classificar';
      var R = { g1: g[0], g2: g[1], g3: g[2], o1: cid(c1[0]), q1: cid(c1[1]), s1: cid(c1[2]), o2: cid(c2[0]), q2: cid(c2[1]), s2: cid(c2[2]), f: cid('M64'),
        se: 'Se ' + quem, se2: classif, caso: 'Caso se classifique' };
      document.querySelectorAll('[data-rota]').forEach(function (el) { el.textContent = R[el.getAttribute('data-rota')]; });
      document.getElementById('rota-title').textContent = 'Rota ' + T.de + ' ' + T.nome;
      document.getElementById('rota-aria').setAttribute('aria-label', 'Fase de grupos (Grupo ' + T.grupo + ') em ' + g.join(', ') + '. Se ' + quem + ' ' + classif +
        ' em 1º: oitavas em ' + R.o1 + ', quartas em ' + R.q1 + ' e semifinal em ' + R.s1 + '. Se ' + classif + ' em 2º: oitavas em ' + R.o2 +
        ', quartas em ' + R.q2 + ' e semifinal em ' + R.s2 + '. Final em ' + R.f + '.');
    } else {
      document.getElementById('rota-title').textContent = 'Rota da seleção';
    }
    document.getElementById('rota-flow').hidden = !T;
    document.getElementById('rota-mobile').hidden = !T;
    document.getElementById('rota-empty').hidden = !!T;

    // linhas dos jogos
    Object.keys(jogos).forEach(function (codigo) {
      var row = document.querySelector('[data-game="' + codigo + '"]');
      if (!row) return;
      row.querySelector('[data-match]').innerHTML = confrontoHTML(codigo, T, c1, c2);
      var ps = row.querySelector('[data-poss]');
      if (ps) ps.innerHTML = possiveisHTML(codigo, T);
      var en = entrada(codigo), cat = en ? en[1] : null, q = qtdDe(codigo);
      row.classList.toggle('sel', !!en);
      row.querySelectorAll('.cat').forEach(function (b) {
        var on = cat === Number(b.getAttribute('data-cat'));
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on);
        b.setAttribute('aria-label', 'Categoria ' + b.getAttribute('data-cat') + (on ? ' (toque de novo para desmarcar o jogo)' : ''));
      });
      var sel = row.querySelector('.qtd');
      if (sel) sel.value = String(q);
      var pr = row.querySelector('.game-price');
      if (pr) {
        var v = precoDe(codigo, cat);
        pr.textContent = v != null ? brl(v * q) : '';
      }
    });

    // celular: no título de cada estádio recolhido, quantos jogos da rota estão ali
    document.querySelectorAll('.city-block').forEach(function (bl) {
      var n = bl.querySelectorAll('.game .tag-name').length, el = bl.querySelector('.rota-count');
      el.hidden = !n;
      el.textContent = n ? n + (n === 1 ? ' jogo da rota' : ' jogos da rota') : '';
    });

    // resumo
    var itens = st.sel.map(function (s) { var q = qtdDe(s[0]), v = precoDe(s[0], s[1]); return { codigo: s[0], cat: s[1], q: q, v: v == null ? null : v * q }; })
      .filter(function (x) { return x.v != null; });
    var total = itens.reduce(function (a, x) { return a + x.v; }, 0);
    var n = itens.length, ing = itens.reduce(function (a, x) { return a + x.q; }, 0);
    var cabeca = n ? n + (n === 1 ? ' jogo' : ' jogos') + ' · ' + ing + (ing === 1 ? ' ingresso' : ' ingressos') : 'Nenhum jogo escolhido ainda.';
    document.getElementById('summary-head').textContent = cabeca;
    document.getElementById('summary-list').innerHTML = itens.map(function (x) {
      return '<li><span class="where"><b>' + x.codigo + '</b> · ' + esc(jogos[x.codigo].cidade) + ' · Cat. ' + x.cat + (x.q > 1 ? ' · ' + x.q + ' ingressos' : '') + '</span>' +
        '<span class="price">' + brl(x.v) + '</span>' +
        '<button type="button" class="remove" data-remove="' + x.codigo + '" aria-label="Remover ' + x.codigo + '">' +
        '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg></button></li>';
    }).join('');
    document.getElementById('total').textContent = brl(total);
    // barra fixa do celular (o CSS só a mostra em telas estreitas)
    document.getElementById('mobile-bar').hidden = n === 0;
    document.body.classList.toggle('has-bar', n > 0);
    document.getElementById('mb-count').textContent = cabeca;
    document.getElementById('mb-total').textContent = brl(total);
  }

  /* ---------- cliques ---------- */

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (!b || b.disabled) return;
    if (b.hasAttribute('data-toggle')) {
      // abre/fecha o estádio (só tem efeito visual no celular)
      var bloco = b.closest('.city-block'), aberto = !bloco.classList.contains('open');
      bloco.classList.toggle('open', aberto);
      b.setAttribute('aria-expanded', aberto);
    } else if (b.hasAttribute('data-team')) setTime(b.getAttribute('data-team'));
    else if (b.classList.contains('clear-team')) setTime(null);
    else if (b.hasAttribute('data-remove')) {
      var c = b.getAttribute('data-remove');
      st.sel = st.sel.filter(function (s) { return s[0] !== c; });
      render();
    } else if (b.hasAttribute('data-code')) {
      clicarCat(b.getAttribute('data-code'), Number(b.getAttribute('data-cat')));
    }
  });
  // quantidade de ingressos (1 a 10): guardada mesmo se o jogo for desmarcado
  document.addEventListener('change', function (ev) {
    var s = ev.target.closest('select[data-qtd]');
    if (!s) return;
    st.qtd[s.getAttribute('data-qtd')] = Number(s.value);
    render();
  });

  /* ---------- início ---------- */

  Promise.all([
    fetch('data/jogos.json').then(function (r) { return r.json(); }),
    fetch('data/precos.json').then(function (r) { return r.json(); }),
    fetch('data/selecoes.json').then(function (r) { return r.json(); })
  ]).then(function (res) {
    estadios = res[0].estadios;
    res[2].selecoes.forEach(function (t) { selecoes[t.chave] = t; SLOT[t.grupo + t.posicao] = t; });
    chavesPO = (res[2].repescagem_chaves && res[2].repescagem_chaves.lista) || [];
    if (!chavesPO.length) document.querySelector('.po').hidden = true;
    precos = res[1].precos;
    estimados = res[1].estimados || {};
    notas = res[1].notas || {};
    avisos = res[1].avisos_estadio || {};
    dicas = res[1].dicas_estadio || {};
    estadios.forEach(function (e) {
      e.jogos.forEach(function (j) {
        jogos[j.codigo] = { uf: e.uf, cidade: e.cidade, fase: j.fase, x: j.confronto, data: j.data, dia: j.dia, hora: j.hora, sel: j.selecoes || [] };
      });
    });
    montarSelecoes();
    // no celular, grupos e as 6 seleções da repescagem rolam para o lado juntos
    var rolos = [document.querySelector('.groups-scroll'), document.querySelector('.po-scroll')], sync = false;
    rolos.forEach(function (r, i) {
      r.addEventListener('scroll', function () {
        if (sync) { sync = false; return; }
        sync = true;
        rolos[1 - i].scrollLeft = r.scrollLeft;
      }, { passive: true });
    });
    montarEstadios();
    montarTabelaFases();
    render();
  }).catch(function () {
    document.getElementById('cidades').innerHTML = '<p class="loading">Não foi possível carregar os jogos. Recarregue a página.</p>';
  });
})();
