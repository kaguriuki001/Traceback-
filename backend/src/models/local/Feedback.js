import { getDB } from "../config/db.js";

const col = () => getDB().feedback;

export default {
  async findOne(query) { return col().findOne(query); },
  async findById(id) { return col().findOne({ _id: id }); },
  async create(doc) { return col().insert(doc); },
  async find(query = {}) { return col().find(query).sort({ createdAt: -1 }); },
  async populate() { return this; },
};
