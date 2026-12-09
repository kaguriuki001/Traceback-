import { getDB } from "../config/db.js";

let models = null;

export const getModels = () => {
  if (!models) {
    const db = getDB();
    if (!db || !db.users) throw new Error("Database not connected. Call connectDB() first.");
    models = {
      User: {
        findOne: (q) => db.users.findOne(q),
        findById: (id) => db.users.findOne({ _id: id }),
        create: (doc) => db.users.insert(doc),
        find: (q = {}) => db.users.find(q),
      },
      Item: {
        findOne: (q) => db.items.findOne(q),
        findById: (id) => db.items.findOne({ _id: id }),
        create: (doc) => db.items.insert(doc),
        find: (q = {}) => db.items.find(q).sort({ foundAt: -1 }),
      },
      Feedback: {
        findOne: (q) => db.feedback.findOne(q),
        findById: (id) => db.feedback.findOne({ _id: id }),
        create: (doc) => db.feedback.insert(doc),
        find: (q = {}) => db.feedback.find(q).sort({ createdAt: -1 }),
      },
    };
  }
  return models;
};

export const User = new Proxy({}, { get: (_, p) => getModels().User[p] });
export const Item = new Proxy({}, { get: (_, p) => getModels().Item[p] });
export const Feedback = new Proxy({}, { get: (_, p) => getModels().Feedback[p] });
