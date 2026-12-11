/* Tri personnel et sélection de veille. Persistance locale uniquement.
 * Aucune requête réseau, aucune décision commerciale, aucun transfert implicite.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VeilleTri = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const FIELDS = {
    title: 'Objet', countries: 'Pays', stage: 'Type d’avis',
    mission_type: 'Type de mission', buyer: 'Maître d’ouvrage', funder: 'Bailleur',
    deadline: 'Date limite', reference: 'Référence', budget: 'Budget'
  };
  const clone = value => JSON.parse(JSON.stringify(value));
  const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
  const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const normalize = value => value == null ? null : String(value).trim() || null;
  const safeKey = value => {
    const key = String(value ?? '');
    if (!key || ['__proto__', 'constructor', 'prototype'].includes(key))
      throw new Error('Identifiant de tri invalide.');
    return key;
  };
  function snapshot(item) {
    const result = {};
    for (const field of Object.keys(FIELDS)) {
      result[field] = field === 'countries'
        ? [...new Set((item.countries || []).map(String))].sort()
        : normalize(item[field]);
    }
    return result;
  }
  function differences(item, previous) {
    if (!previous || !record(previous.snapshot)) return [];
    const current = snapshot(item);
    return Object.keys(FIELDS).filter(field => own(previous.snapshot, field)
      && JSON.stringify(previous.snapshot[field]) !== JSON.stringify(current[field]))
      .map(field => ({field, before: clone(previous.snapshot[field]), after: clone(current[field]), label: FIELDS[field]}));
  }
  class StorageError extends Error {
    constructor(code, message) { super(message); this.name = 'TriStorageError'; this.code = code; }
  }
  function validate(data) {
    if (!record(data) || data.version !== 1 || !['choices', 'selection', 'transfers', 'undo'].every(k => record(data[k])))
      throw new Error('Format inattendu');
    for (const [actor, choices] of Object.entries(data.choices)) {
      safeKey(actor);
      if (!record(choices)) throw new Error('Choix invalides');
      for (const [id, choice] of Object.entries(choices)) {
        safeKey(id);
        if (!record(choice) || !['keep', 'pass'].includes(choice.action)
            || (choice.snapshot != null && !record(choice.snapshot)) || !Number.isFinite(Date.parse(choice.at)))
          throw new Error('Choix invalide');
      }
    }
    for (const kind of ['selection', 'transfers']) {
      for (const [id, value] of Object.entries(data[kind])) {
        safeKey(id);
        if (!record(value) || String(value.item_id) !== id) throw new Error('Élément invalide');
      }
    }
    for (const [actor, undo] of Object.entries(data.undo)) {
      safeKey(actor);
      if (!record(undo) || !own(undo, 'item_id') || !own(undo, 'previous')) throw new Error('Annulation invalide');
      safeKey(undo.item_id);
      if (undo.previous !== null && (!record(undo.previous) || !['keep', 'pass'].includes(undo.previous.action)))
        throw new Error('Annulation invalide');
    }
    return data;
  }

  function createStore({storage, key, actor, seedSelection = []}) {
    if (!storage || typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function')
      throw new Error('Stockage de tri requis.');
    if (typeof key !== 'string' || !key.startsWith('veille-tri-v1:'))
      throw new Error('Clé de stockage attendue : veille-tri-v1:<scope>.');
    let person = safeKey(actor);
    const initial = {version: 1, choices: {}, selection: {}, transfers: {}, undo: {}};
    for (const entry of seedSelection) {
      const value = Array.isArray(entry) ? {...entry[1], item_id: entry[0]} : entry;
      const id = safeKey(value?.item_id);
      initial.selection[id] = clone(value);
    }
    function read() {
      let raw;
      try { raw = storage.getItem(key); }
      catch { throw new StorageError('READ_FAILED', 'Lecture du tri impossible. Les choix enregistrés restent inchangés.'); }
      if (raw == null) return clone(initial);
      try { return clone(validate(JSON.parse(raw))); }
      catch { throw new StorageError('CORRUPT_DATA', 'Les données de tri enregistrées sont illisibles. Elles ont été préservées ; aucun choix ne sera écrasé.'); }
    }
    function commit(data) {
      const encoded = JSON.stringify(data);
      try { storage.setItem(key, encoded); }
      catch { throw new StorageError('WRITE_FAILED', 'Enregistrement impossible. Le geste n’a pas été enregistré ; vous pouvez réessayer.'); }
      return clone(data);
    }
    function choice(id) {
      const data = read();
      return data.choices[person]?.[safeKey(id)] || null;
    }
    function decide(item, action) {
      if (!['keep', 'pass'].includes(action)) throw new Error('Action de tri invalide.');
      const id = safeKey(item.id), data = read(), at = new Date().toISOString();
      if (!own(data.choices, person)) data.choices[person] = {};
      const previous = data.choices[person][id] || null;
      const seen = snapshot(item);
      // Un double clic identique ne remplace pas le véritable dernier geste.
      if (previous?.action === action && JSON.stringify(previous.snapshot) === JSON.stringify(seen)) return data;
      data.undo[person] = {item_id: item.id, previous, action, at};
      data.choices[person][id] = {action, snapshot: seen, at};
      if (action === 'keep' && !own(data.selection, id)) {
        data.selection[id] = {item_id: item.id, by_name: person, created_at: at};
      }
      return commit(data);
    }
    function undo() {
      const data = read(), last = data.undo[person];
      if (!last) return data;
      if (!own(data.choices, person)) data.choices[person] = {};
      const id = safeKey(last.item_id);
      if (last.previous === null) delete data.choices[person][id];
      else data.choices[person][id] = last.previous;
      delete data.undo[person];
      // Une sélection collective ne prouve pas l'absence de l'intérêt d'un collègue.
      // Annuler ne retire donc jamais une ligne de la sélection commune.
      return commit(data);
    }
    function transfer(item, payload, {selected = false} = {}) {
      const id = safeKey(item.id), data = read();
      if (own(data.transfers, id)) return data;
      // L'interface peut attester la présence dans la sélection commune relue du
      // service. Cela ne crée ni choix personnel ni copie de sélection collective.
      if (!own(data.selection, id) && selected !== true) throw new Error('Gardez cette opportunité avant de simuler son transfert.');
      if (item.kind !== 'ao') throw new Error('Le transfert est réservé aux appels d’offres et AMI gardés.');
      if (!record(payload)) throw new Error('Informations du transfert requises.');
      data.transfers[id] = {...clone(payload), item_id: item.id, by_name: person, created_at: new Date().toISOString(), simulated: true};
      return commit(data);
    }
    return {
      read, decide, undo, transfer,
      setActor(value) { person = safeKey(value); },
      choice,
      changes(item) { return differences(item, choice(item.id)); },
      pending(item) { const previous = choice(item.id); return !previous || differences(item, previous).length > 0; },
      selection() { return Object.values(read().selection); }
    };
  }
  return {createStore, snapshot, differences, StorageError};
});
