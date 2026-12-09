import { getDB } from "../config/db.js";

const col = () => getDB().users;

export default {
  async findOne(query) { return col().findOne(query); },
  async findById(id) { return col().findOne({ _id: id }); },
  async create(doc) { return col().insert(doc); },
  async find(query = {}) { return col().find(query); },
  async updateOne(filter, update) { return col().update(filter, { $set: update }, { returnUpdatedDocs: true }); },
  async remove(filter) { return col().remove(filter, { multi: true }); },
  async deleteOne(filter) { return col().remove(filter, { multi: false }); },
};
