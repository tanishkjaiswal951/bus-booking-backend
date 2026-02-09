const mongoose = require('mongoose');

const busSchema = new mongoose.Schema({
  busNumber: {
    type: String,
    required: [true, 'Please provide bus number'],
    unique: true,
    trim: true
  },
  busName: {
    type: String,
    required: [true, 'Please provide bus name'],
    trim: true
  },
  busType: {
    type: String,
    enum: ['AC', 'Non-AC', 'Sleeper', 'Semi-Sleeper'],
    required: true
  },
  totalSeats: {
    type: Number,
    required: true,
    min: 1
  },
  amenities: [{
    type: String,
    enum: ['WiFi', 'Charging Point', 'Entertainment', 'Water', 'Blanket', 'Reading Light']
  }],
  operatorName: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'maintenance'],
    default: 'active'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Bus', busSchema);
