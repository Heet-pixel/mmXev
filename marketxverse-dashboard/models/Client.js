const mongoose = require('mongoose');

// A Client has a required name and a required billing window (monthStart / monthEnd).
// "extraFields" is a free-form Map so the user can attach any additional detail
// (phone, project, notes, amount, etc.) without changing the schema.
const clientSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    monthStart: {
      type: Date,
      required: true
    },
    monthEnd: {
      type: Date,
      required: true
    },
    extraFields: {
      type: Map,
      of: String,
      default: {}
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Client', clientSchema);
