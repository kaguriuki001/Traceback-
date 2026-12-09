import mongoose from "mongoose";

const ItemSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  locationFound: String,
  foundAt: { type: Date, default: Date.now },
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  ipAddress: String,
});

export default mongoose.model("Item", ItemSchema);
