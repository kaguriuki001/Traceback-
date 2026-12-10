import { Setting } from "../models/index.js";

export const getSetting = async (key, fallback) => {
  const row = await Setting.findOne({ key });
  return row ? row.value : fallback;
};

export const setSetting = async (key, value) => {
  const row = await Setting.findOne({ key });
  if (row) await Setting.update({ key }, { value });
  else await Setting.create({ key, value });
  return value;
};
