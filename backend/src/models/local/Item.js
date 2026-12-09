import { getDB } from "../config/db.js";

const col = () => getDB().items;

export default {
  async findOne(query) { return col().findOne(query); },
  async findById(id) { return col().findOne({ _id: id }); },
  async create(doc) { return col().insert(doc); },
  async find(query = {}) { return col().find(query).sort({ foundAt: -1 }); },
  async populate() { return this; }, // no-op for NeDB
};
