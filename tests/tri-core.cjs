const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createStore} = require('../tri-core.js');

const KEY = 'veille-tri-v1:test';
const item = {id: 41, kind: 'ao', title: 'Étude de pont', countries: ['CMR', 'CIV'], stage: 'AMI', mission_type: 'Études', deadline: '2026-12-21'};
function fixture({seed = [], actor = 'Arnaud'} = {}) {
  const entries = new Map(); let writes = 0, fail = false, failRead = false;
  const storage = {
    getItem(key) { if (failRead) throw new Error('unavailable'); return entries.has(key) ? entries.get(key) : null; },
    setItem(key, value) { if (fail) throw new Error('quota'); entries.set(key, value); writes++; }
  };
  return {entries, storage, create: (name = actor) => createStore({storage, key: KEY, actor: name, seedSelection: seed}),
    fail(value) { fail = value; }, failRead(value) { failRead = value; }, writes: () => writes};
}
test('garder persiste choix daté, snapshot et sélection après nouvelle ouverture', () => {
  const f = fixture(), s = f.create();
  assert.equal(s.pending(item), true); s.decide(item, 'keep');
  const restored = f.create();
  assert.equal(restored.choice(41).action, 'keep'); assert.ok(Number.isFinite(Date.parse(restored.choice(41).at)));
  assert.equal(restored.pending(item), false); assert.equal(restored.selection()[0].by_name, 'Arnaud');
  assert.equal(restored.read().transfers[41], undefined);
});
test('passer est personnel et ne retire jamais la sélection gardée par un collègue', () => {
  const f = fixture(), arnaud = f.create(), ihor = f.create('Ihor');
  arnaud.decide(item, 'keep'); const selected = arnaud.selection();
  assert.equal(ihor.pending(item), true); ihor.decide(item, 'pass');
  assert.equal(arnaud.choice(41).action, 'keep'); assert.equal(ihor.choice(41).action, 'pass');
  assert.deepEqual(ihor.selection(), selected); assert.deepEqual(ihor.read().transfers, {});
});
test('garder un élément déjà sélectionné préserve attribution et date du premier auteur', () => {
  const f = fixture(), a = f.create(); a.decide(item, 'keep'); const selected = a.selection();
  a.setActor('Thierry'); a.decide(item, 'keep');
  assert.equal(a.choice(41).action, 'keep'); assert.deepEqual(a.selection(), selected);
});
test('annuler restaure le choix précédent et conserve toujours la sélection commune', () => {
  const f = fixture(), s = f.create(); s.decide(item, 'pass'); const previous = s.choice(41);
  s.decide(item, 'keep'); const r = f.create(); r.undo();
  assert.deepEqual(r.choice(41), previous); assert.equal(r.selection().length, 1);
  assert.equal(r.read().undo.Arnaud, undefined); const writes = f.writes(); r.undo(); assert.equal(f.writes(), writes);
});
test('annuler un premier choix repropose la carte, sans toucher aux choix des autres acteurs', () => {
  const f = fixture(), s = f.create(); s.decide(item, 'keep'); s.setActor('Ihor'); s.decide({...item, id: 42}, 'pass');
  s.setActor('Arnaud'); s.undo(); assert.equal(s.pending(item), true); assert.equal(s.selection().length, 1);
  s.setActor('Ihor'); assert.equal(s.choice(42).action, 'pass'); assert.ok(s.read().undo.Ihor);
});
test('échec d’enregistrement conserve la carte, la sélection et le dernier geste', () => {
  const f = fixture(), s = f.create(); s.decide(item, 'pass'); const before = s.read();
  f.fail(true); assert.throws(() => s.decide({...item, id: 42}, 'keep'), {code: 'WRITE_FAILED'});
  assert.deepEqual(s.read(), before); assert.equal(s.pending({...item, id: 42}), true);
  assert.throws(() => s.undo(), {code: 'WRITE_FAILED'}); assert.deepEqual(s.read(), before);
  f.fail(false); s.undo(); assert.equal(s.pending(item), true);
});
test('lecture impossible et JSON corrompu signalés sans écraser les preuves', () => {
  const f = fixture(), s = f.create(); f.entries.set(KEY, '{broken');
  assert.throws(() => s.read(), {code: 'CORRUPT_DATA'});
  assert.throws(() => s.decide(item, 'keep'), {code: 'CORRUPT_DATA'});
  assert.equal(f.entries.get(KEY), '{broken'); assert.equal(f.writes(), 0);
  f.entries.set(KEY, JSON.stringify({version: 1, choices: [], selection: {}, transfers: {}, undo: {}}));
  assert.throws(() => s.read(), {code: 'CORRUPT_DATA'});
  f.failRead(true); assert.throws(() => s.read(), {code: 'READ_FAILED'});
});
test('un report prouvé d’échéance repropose la carte avec avant et après', () => {
  const f = fixture(), s = f.create(); s.decide(item, 'pass');
  const updated = {...item, deadline: '2027-01-08'};
  assert.deepEqual(s.changes(updated), [{field: 'deadline', before: '2026-12-21', after: '2027-01-08', label: 'Date limite'}]);
  assert.equal(s.pending(updated), true); s.decide(updated, 'pass'); assert.equal(s.pending(updated), false);
  s.undo(); assert.equal(s.pending(updated), true);
});
test('aucun changement inventé depuis découverte, score, résumé ou ordre des pays', () => {
  const f = fixture(), s = f.create(); assert.deepEqual(s.changes(item), []); s.decide(item, 'keep');
  const revised = {...item, d: '2027-02-01', published_at: '2027-01-31', score: 5, summary: 'Autre texte', countries: ['CIV', 'CMR']};
  assert.deepEqual(s.changes(revised), []); assert.equal(s.pending(revised), false);
  const data = s.read(); data.choices.Arnaud[41].snapshot = null; f.entries.set(KEY, JSON.stringify(data));
  assert.deepEqual(s.changes({...item, deadline: '2027-08-01'}), []);
});
test('transfert local distinct, explicite, réservé aux avis gardés et idempotent', () => {
  const f = fixture(), s = f.create(); assert.throws(() => s.transfer(item, {project: item.title}), /Gardez/);
  s.decide(item, 'keep'); assert.deepEqual(s.read().transfers, {});
  s.transfer(item, {project: item.title}); const transfer = s.read().transfers[41];
  assert.equal(transfer.simulated, true); assert.equal(transfer.by_name, 'Arnaud');
  s.setActor('Ihor'); s.transfer(item, {project: 'Autre'}); assert.deepEqual(s.read().transfers[41], transfer);
  assert.deepEqual(f.create().read().transfers[41], transfer);
  s.decide({...item, id: 42, kind: 'actu'}, 'keep'); assert.throws(() => s.transfer({...item, id: 42, kind: 'actu'}, {}), /réservé/);
});
test('échec du transfert ne produit aucun reçu ni perte de sélection', () => {
  const f = fixture(), s = f.create(); s.decide(item, 'keep'); const before = s.read();
  f.fail(true); assert.throws(() => s.transfer(item, {project: item.title}), {code: 'WRITE_FAILED'});
  assert.deepEqual(s.read(), before);
});
test('sélection commune distante explicitement confirmée autorise un reçu sans choix personnel', () => {
  const f = fixture(), s = f.create();
  s.transfer(item, {project: item.title, deadline: item.deadline}, {selected: true});
  assert.equal(s.read().transfers[41].project, item.title);
  assert.equal(s.choice(41), null); assert.deepEqual(s.selection(), []);
  assert.deepEqual(s.read().undo, {});
});
test('sélection distante absente ou non booléenne refuse le transfert sans écriture', () => {
  const f = fixture(), s = f.create();
  assert.throws(() => s.transfer(item, {project: item.title}, {selected: false}), /Gardez/);
  assert.throws(() => s.transfer(item, {project: item.title}, {selected: 'true'}), /Gardez/);
  assert.deepEqual(s.read().transfers, {}); assert.equal(f.writes(), 0);
});
test('le reçu conserve les valeurs transférées après changement de l’avis et nouvelle ouverture', () => {
  const f = fixture(), s = f.create();
  const current = {...item, countries: ['CIV']};
  const payload = {project: current.title, deadline: current.deadline, countries: current.countries};
  s.transfer(current, payload, {selected: true});
  current.deadline = '2027-04-01'; current.title = 'Objet révisé'; current.countries.push('CMR');
  payload.deadline = '2027-05-01';
  const restored = f.create(); restored.transfer(current, {...payload, project: current.title}, {selected: true});
  const receipt = restored.read().transfers[41];
  assert.equal(receipt.deadline, '2026-12-21'); assert.equal(receipt.project, 'Étude de pont');
  assert.deepEqual(receipt.countries, ['CIV']);
});
test('sélection initiale sans écriture à la lecture, jamais réensemencée après un état vide enregistré', () => {
  const seed = [{item_id: 99, by_name: 'Ihor', created_at: '2026-01-01T12:00:00Z'}];
  const f = fixture({seed}), s = f.create(); assert.deepEqual(s.selection(), seed); assert.equal(f.writes(), 0);
  s.decide(item, 'pass'); const data = s.read(); data.selection = {}; f.entries.set(KEY, JSON.stringify(data));
  assert.deepEqual(f.create().selection(), []);
});
test('plusieurs instances relisent les choix avant écriture ; résultats détachés', () => {
  const f = fixture(), a = f.create(), b = f.create('Ihor'); a.read(); b.read();
  a.decide(item, 'keep'); b.decide({...item, id: 42}, 'pass');
  assert.equal(a.read().choices.Ihor[42].action, 'pass'); assert.equal(b.read().choices.Arnaud[41].action, 'keep');
  const copy = a.read(); copy.selection = {}; assert.equal(a.selection().length, 1);
  const choice = a.choice(41); choice.action = 'pass'; assert.equal(a.choice(41).action, 'keep');
});
test('double geste identique ne consomme pas l’annulation du premier geste', () => {
  const f = fixture(), s = f.create(); s.decide(item, 'pass'); s.decide(item, 'pass'); assert.equal(f.writes(), 1);
  s.undo(); assert.equal(s.pending(item), true);
});
