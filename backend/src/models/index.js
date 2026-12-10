import { getDB } from "../config/db.js";

let models = null;

export const getModels = () => {
  if (!models) {
    const db = getDB();
    if (!db || !db.users) throw new Error("Database not connected. Call connectDB() first.");
    const wrap = (store) => ({
      findOne: (q) => store.findOne(q),
      find: (q = {}) => store.find(q),
      create: (doc) => store.insert(doc),
      update: (q, u) => store.update(q, { $set: u }, { returnUpdatedDocs: true, multi: false }),
      remove: (q) => store.remove(q, { multi: false }),
      count: (q = {}) => store.count(q),
    });
    models = {
      User: wrap(db.users),
      Item: wrap(db.items),
      Feedback: wrap(db.feedback),
      Claim: wrap(db.claims),
      Event: wrap(db.events),
      Setting: wrap(db.settings),
      LostReport: wrap(db.lostreports), // FIXED THIS
    };
  }
  return models;
};

export const User = new Proxy({}, { get: (_, p) => getModels().User[p] });
export const Item = new Proxy({}, { get: (_, p) => getModels().Item[p] });
export const Feedback = new Proxy({}, { get: (_, p) => getModels().Feedback[p] });
export const Claim = new Proxy({}, { get: (_, p) => getModels().Claim[p] });
export const Event = new Proxy({}, { get: (_, p) => getModels().Event[p] });
export const Setting = new Proxy({}, { get: (_, p) => getModels().Setting[p] });
export const LostReport = new Proxy({}, { get: (_, p) => getModels().LostReport[p] });