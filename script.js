const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fermo = matchMedia('(prefers-reduced-motion: reduce)');

/* testata: il logo piccolo compare quando quello grande esce */
document.body.classList.add('in-apertura');
new IntersectionObserver(([v]) => document.body.classList.toggle('in-apertura', v.isIntersecting), { rootMargin: '-70px 0px 0px' }).observe($('.apertura h1'));

/* menu da telefono */
const menu = $('#menu');
$('.apri').addEventListener('click', () => menu.showModal());
menu.addEventListener('click', e => { if (e.target.closest('a, .chiudi')) menu.close(); });
matchMedia('(min-width: 60rem)').addEventListener('change', e => { if (e.matches && menu.open) menu.close(); });

/* apertura: un lavoro sfuma nel successivo */
const mano = $('.mano');
const lavori = [
  ['sfumatura-1', $('.sotto').alt],
  ['french', 'French sfumato su unghie quadrate'],
  ['azzurro', 'Unghie azzurre e blu, due con un disegno marmorizzato'],
  ['rosso', 'Unghie corte rosso acceso'],
];
let quale = 0, occupata = false;
const prepara = n => {
  const i = new Image(1440, 1440);
  i.sizes = $('.sotto').sizes;
  i.srcset = `foto/${lavori[n][0]}-m.webp 760w, foto/${lavori[n][0]}.webp 1440w`;
  i.src = `foto/${lavori[n][0]}.webp`;
  i.alt = lavori[n][1];
  return i;
};
let pronta;
mano.addEventListener('pointerenter', () => { pronta ??= prepara(1); }, { once: true });
mano.addEventListener('click', async () => {
  if (occupata) return;
  occupata = true;
  const n = (quale + 1) % lavori.length;
  const nuova = pronta ?? prepara(n);
  try { await nuova.decode(); } catch { pronta = undefined; occupata = false; return; }
  const vecchia = $('.sotto');
  nuova.className = 'sopra';
  mano.append(nuova);
  const fine = () => {
    nuova.className = 'sotto';
    vecchia.remove();
    quale = n;
    pronta = prepara((n + 1) % lavori.length);
    $('[data-lavoro]').textContent = lavori[n][1];
    occupata = false;
  };
  if (fermo.matches) return fine();
  nuova.getBoundingClientRect();
  nuova.classList.add('va');
  setTimeout(fine, 500);
});

/* foto da scorrere */
$$('.scorri').forEach(fila => {
  const foto = $$('img', fila);
  const passi = document.createElement('div');
  passi.className = 'passi';
  passi.innerHTML = '<button type="button">Indietro</button><button type="button">Avanti</button>';
  fila.after(passi);
  const [indietro, avanti] = passi.children;
  const centro = f => f.offsetLeft + f.offsetWidth / 2 - fila.offsetLeft - fila.clientWidth / 2;
  const attuale = () => foto.reduce((m, f, i) => Math.abs(centro(f) - fila.scrollLeft) < Math.abs(centro(foto[m]) - fila.scrollLeft) ? i : m, 0);
  const vai = i => fila.scrollTo({ left: centro(foto[Math.max(0, Math.min(foto.length - 1, i))]), behavior: fermo.matches ? 'auto' : 'smooth' });
  const stato = () => {
    const i = attuale();
    indietro.setAttribute('aria-disabled', i === 0);
    avanti.setAttribute('aria-disabled', i === foto.length - 1);
  };
  indietro.addEventListener('click', () => vai(attuale() - 1));
  avanti.addEventListener('click', () => vai(attuale() + 1));
  fila.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    vai(attuale() + (e.key === 'ArrowRight' ? 1 : -1));
  });
  let attesa;
  fila.addEventListener('scroll', () => { clearTimeout(attesa); attesa = setTimeout(stato, 90); }, { passive: true });
  let da = null;
  fila.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button) return;
    da = { x: e.clientX, s: fila.scrollLeft, i: attuale() };
    fila.setPointerCapture(e.pointerId);
    fila.classList.add('tira');
  });
  fila.addEventListener('pointermove', e => { if (da) fila.scrollLeft = da.s - (e.clientX - da.x); });
  const lascia = e => {
    if (!da) return;
    const d = da.x - e.clientX, i = da.i;
    da = null;
    const arrivo = Math.abs(d) < 40 ? i : Math.max(attuale(), d > 0 ? i + 1 : 0);
    vai(d < -40 ? Math.min(attuale(), i - 1) : arrivo);
    setTimeout(() => fila.classList.remove('tira'), 450);
  };
  fila.addEventListener('pointerup', lascia);
  fila.addEventListener('pointercancel', lascia);
  /* si parte dalla seconda foto, così se ne vede una per lato */
  fila.scrollLeft = centro(foto[1]);
  stato();
});

/* il locale prima e dopo */
const cursore = $('.confronto input');
const sposta = () => {
  const v = +cursore.value;
  /* il centro del cerchio non arriva ai bordi: ai due estremi si vede una foto sola */
  cursore.parentElement.style.setProperty('--punto', `${-9 + v * 1.18}%`);
  cursore.setAttribute('aria-valuetext', `${v}% prima dei lavori`);
};
cursore.addEventListener('input', sposta);
sposta();

/* richiesta */
const modulo = $('form');
const fumetto = $('.fumetto');
const esito = $('.esito');
const elenco = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} e ${a.at(-1)}`;
const frasi = { Mani: 'le mani', Piedi: 'i piedi', Viso: 'il viso', 'Ciglia e sopracciglia': 'ciglia e sopracciglia', Laser: 'il laser' };
const scelte = () => $$('[name=cosa]:checked').map(c => c.value);

const componi = () => {
  const cosa = scelte();
  const corsi = cosa.includes('Corsi');
  const tratt = cosa.filter(c => c !== 'Corsi').map(c => frasi[c]);
  const unghie = cosa.includes('Mani') || cosa.includes('Piedi');
  const ora = $('[name=ora]:checked')?.value;
  const quando = modulo.quando.value.trim().replace(/[.\s]+$/, '');
  const nome = modulo.nome.value.trim();
  $('[data-campo=ora]').hidden = !unghie;
  const r = [`Ciao Nails&Co.!${nome ? ` Sono ${nome}.` : ''}`];
  if (tratt.length) r.push(`Vorrei un appuntamento per ${elenco(tratt)}.`);
  if (unghie && ora) r.push({ niente: 'Adesso non ho niente sulle unghie.', 'non so': 'Non so cosa ho adesso sulle unghie.' }[ora] ?? `Adesso sulle unghie ho il ${ora}.`);
  if (corsi) r.push(`${tratt.length ? 'Vorrei anche' : 'Vorrei'} sapere quali corsi ci sono all’academy.`);
  if (quando) r.push(`${corsi && !tratt.length ? 'Potete sentirmi' : 'Mi andrebbe bene'}: ${quando}.`);
  if (tratt.length) r.push('Quando avete posto?');
  return fumetto.textContent = r.join('\n');
};
const segna = (campo, sbagliato) => {
  $(`#e-${campo}`).hidden = !sbagliato;
  $$(`[name=${campo}]`).forEach(c => {
    if (sbagliato) { c.setAttribute('aria-invalid', 'true'); c.setAttribute('aria-describedby', `e-${campo}`); }
    else { c.removeAttribute('aria-invalid'); c.removeAttribute('aria-describedby'); }
  });
};
const valido = () => {
  const noCosa = !scelte().length, noNome = !modulo.nome.value.trim();
  segna('cosa', noCosa);
  segna('nome', noNome);
  if (noCosa) $('[name=cosa]').focus();
  else if (noNome) modulo.nome.focus();
  return !noCosa && !noNome;
};
modulo.addEventListener('input', e => {
  componi();
  esito.textContent = '';
  if (e.target.name === 'cosa' && scelte().length) segna('cosa', false);
  if (e.target.name === 'nome' && e.target.value.trim()) segna('nome', false);
});
modulo.addEventListener('submit', e => {
  e.preventDefault();
  if (valido()) window.open(`https://wa.me/3907831930386?text=${encodeURIComponent(componi())}`, '_blank', 'noopener');
});
$('[data-copia]').addEventListener('click', async () => {
  if (!valido()) return;
  try { await navigator.clipboard.writeText(componi()); esito.textContent = 'Messaggio copiato.'; }
  catch { getSelection().selectAllChildren(fumetto); esito.textContent = 'Il messaggio è selezionato: copialo da lì.'; }
});
$$('[data-scegli]').forEach(a => a.addEventListener('click', () => {
  $$('[name=cosa]').forEach(c => { if (c.value === a.dataset.scegli) c.checked = true; });
  segna('cosa', false);
  componi();
}));
componi();
