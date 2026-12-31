// The online leaderboard. Scores live in a Firebase Realtime Database; leaderboard/README.md explains how to connect one.
// Both values are meant to be public: what a player may do is decided by leaderboard/database.rules.json, not by hiding them.
const BOARD = { url: 'https://kerala-surfer-default-rtdb.asia-southeast1.firebasedatabase.app', key: 'AIzaSyBUkRUJuHW1fSAn98u0Ua02bSqAyZz5D14', sign: 'https://identitytoolkit.googleapis.com/v1', token: 'https://securetoken.googleapis.com/v1', extra: '' };
function makeBoard({ $, save, store, num, runners, play, welcome, locked }) {
  const KEY = 'ottam-board', TOP = 100; let me = null, pass = '', until = 0, turn = 0; try { me = JSON.parse(localStorage.getItem(KEY)); } catch {}
  const keep = v => { me = v; try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch {} }, live = () => !!(BOARD.url && BOARD.key);
  const ask = async (url, opt = {}) => { const stop = new AbortController(), t = setTimeout(() => stop.abort(), 9000); try { const r = await fetch(url, { ...opt, signal: stop.signal }), d = await r.json().catch(() => null); if (!r.ok) throw Object.assign(new Error(d?.error?.message || d?.error || r.status), { status: r.status }); return d; } finally { clearTimeout(t); } };
  const send = (url, body) => ask(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  // every player gets an anonymous account, so nobody can write over anyone else's score. No email, no password.
  let going = null; const enter = fresh => going || (going = signIn(fresh).finally(() => { going = null; })); // one at a time, or a new player could end up on the board twice
  async function signIn(fresh) {
    if (pass && Date.now() < until) return pass;
    if (me) try { const d = await ask(`${BOARD.token}/token?key=${BOARD.key}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(me.refresh) }); keep({ id: d.user_id, refresh: d.refresh_token }); pass = d.id_token; until = Date.now() + (d.expires_in - 120) * 1000; return pass; } catch (e) { if (e.status !== 400) throw e; keep(null); save.posted = -1; fresh = true; }
    if (!fresh) throw new Error('not joined'); const d = await send(`${BOARD.sign}/accounts:signUp?key=${BOARD.key}`, { returnSecureToken: true }); keep({ id: d.localId, refresh: d.refreshToken }); pass = d.idToken; until = Date.now() + (d.expiresIn - 120) * 1000; return pass;
  }
  const at = (path, q = '') => `${BOARD.url.replace(/\/+$/, '')}/${path}.json?auth=${pass}${q}${BOARD.extra}`;
  async function put(name) { await enter(true); const score = Math.floor(save.best); await ask(at('scores/' + me.id), { method: 'PUT', body: JSON.stringify({ name, score, who: save.who, at: { '.sv': 'timestamp' } }) }); save.name = name; save.posted = score; store(); }
  // names: letters of any language, numbers and a little punctuation
  const RUDE = /f+u+c+k|sh[i1]t|b[i1]tch|cunt|n[i1]gg|f[a4]gg|\brap(e|ist)|p[o0]rn|\bsex|whore|slut|pussy|myre|maire|thayoli|pundachi/i;
  const wrong = n => [...n].length < 3 ? 'At least 3 letters, please' : n.length > 16 ? 'That is too long. 16 letters at most' : !/^[\p{L}\p{M}\p{N}\u200c\u200d ._-]+$/u.test(n) ? 'Letters, numbers and spaces only' : RUDE.test(n.replace(/[ ._-]/g, '')) || RUDE.test(n) ? 'Pick a friendlier name' : '';
  async function load() {
    if (!me || save.best > (save.posted ?? -1)) await put(save.name); else { await enter(); if (save.posted < 0) await put(save.name); } const d = await ask(at('scores', `&orderBy="score"&limitToLast=${TOP}`)) || {}, rows = Object.entries(d).map(([id, r]) => ({ id, ...r })).sort((a, b) => b.score - a.score || a.at - b.at); let rank = rows.findIndex(r => r.id === me.id) + 1, more = false;
    if (!rank) { const up = Object.keys(await ask(at('scores', `&orderBy="score"&startAt=${save.posted + 1}&limitToLast=1000`)) || {}).length; rank = up + 1; more = up >= 1000; } // below the top hundred: count who is ahead
    return { rows, rank, more };
  }
  // send up a best score that is not on the board yet: on opening the game, on joining and after every run
  const sync = async () => { if (!live() || !save.name || !(save.best > (save.posted || 0))) return; try { await put(save.name); } catch {} };
  const line = (rank, r, mine) => { const li = document.createElement('li'); li.className = `${mine ? 'me' : ''} ${rank < 4 ? 'top' + rank : ''}`; const a = document.createElement('b'), pic = document.createElement('span'), n = document.createElement('span'), s = document.createElement('strong'), i = Math.max(0, runners.findIndex(c => c.id === r.who)); a.textContent = rank; pic.className = 'pic runners'; pic.style.backgroundPosition = i / (runners.length - 1) * 100 + '% 0'; n.className = 'nm'; n.textContent = r.name; s.textContent = num(r.score); li.append(a, pic, n, s); return li; };
  const note = (t, retry) => { $('rnote').textContent = t; $('rnote').hidden = !t; $('rretry').hidden = !retry; };
  async function draw() {
    const joined = !!save.name, my = ++turn; $('rjoin').hidden = joined; $('rin').hidden = !joined; $('ranks').classList.toggle('gate', !joined); $('rtitle').textContent = joined ? 'Leaderboard' : 'Welcome to Ottam'; $('rgo').querySelector('.t').textContent = joined ? 'Save' : 'Let me in'; $('rlist').replaceChildren(); $('rmine').replaceChildren(); $('rleave').textContent = 'Delete my entry'; if (!joined) { $('rerr').textContent = ''; return; } $('rhi').textContent = save.name;
    if (!live()) { note('The online board is not switched on yet. Your name and best score are saved, and will go up when it is.'); $('rmine').append(line('–', { name: save.name, score: save.best, who: save.who }, true)); return; }
    note('Fetching the scores'); try { const { rows, rank, more } = await load(); if (my !== turn) return; note(rows.length < 2 ? 'You are the first one here. Tell your friends!' : ''); $('rlist').append(...rows.map((r, i) => line(i + 1, r, r.id === me.id))); if (!rows.some(r => r.id === me.id)) $('rmine').append(line(more ? '1000+' : rank, { name: save.name, score: save.posted, who: save.who }, true)); else $('rlist').querySelector('.me')?.scrollIntoView({ block: 'center' }); } catch (e) { if (my === turn) note('Could not reach the leaderboard. Check your connection and try again.', true); }
  }
  $('rform').onsubmit = async e => { e.preventDefault(); const n = $('rname').value.normalize('NFC').trim().replace(/\s+/g, ' '), bad = wrong(n); $('rerr').textContent = bad; if (bad) return; const first = !save.name; if (first) { save.name = n; store(); $('rname').blur(); play('goal'); welcome(n); sync(); return; } // straight in: the score goes up when there is a connection
    $('rgo').disabled = true; try { if (live()) await put(n); else { save.name = n; store(); } $('rname').blur(); play('goal'); draw(); } catch { $('rerr').textContent = 'Could not reach the leaderboard. Check your connection and try again.'; } $('rgo').disabled = false; };
  $('rretry').onclick = draw; $('redit').onclick = () => { $('rname').value = save.name; $('rjoin').hidden = false; $('rin').hidden = true; $('rname').focus(); };
  $('rleave').onclick = async e => { if (e.target.textContent !== 'Tap again to delete') { e.target.textContent = 'Tap again to delete'; return; } try { if (live() && me) { await enter(); await ask(at('scores/' + me.id), { method: 'DELETE' }); await send(`${BOARD.sign}/accounts:delete?key=${BOARD.key}`, { idToken: pass }).catch(() => {}); } keep(null); pass = ''; delete save.name; delete save.posted; store(); locked(); } catch { note('Could not remove your score. Check your connection and try again.', true); } };
  return { draw, sync, async finish() { // after a run: put up a new best quietly, and say where it lands
    const b = $('orank'), t = b.querySelector('.t'); t.textContent = 'Leaderboard'; if (!save.name || !live() || !(save.best > 0)) return; const my = ++turn; try { const { rank, more } = await load(); if (my === turn) t.textContent = `You are number ${more ? '1000+' : num(rank)}`; } catch {} } };
}
