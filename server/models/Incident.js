const mongoose = require("mongoose");

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    service: { type: String, required: true, trim: true },
    severity: {
      type: String,
      enum: ["Low", "Medium", "High", "Critical"],
      default: "Medium",
      required: true,
    },
    status: {
      type: String,
      enum: ["Open", "Investigating", "Resolved"],
      default: "Open",
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Incident", incidentSchema);
