const mongoose = require('mongoose');

const routeSchema = new mongoose.Schema({
  bus: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Bus',
    required: true
  },
  fromCity: {
    type: String,
    required: [true, 'Please provide source city'],
    trim: true
  },
  toCity: {
    type: String,
    required: [true, 'Please provide destination city'],
    trim: true
  },
  departureTime: {
    type: String,
    required: true
  },
  arrivalTime: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  duration: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  availableSeats: {
    type: Number,
    required: true
  },
  bookedSeats: [{
    type: Number
  }],
  boardingPoints: [{
    location: String,
    time: String
  }],
  droppingPoints: [{
    location: String,
    time: String
  }],
  status: {
    type: String,
    enum: ['scheduled', 'cancelled', 'completed'],
    default: 'scheduled'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for efficient searching
routeSchema.index({ fromCity: 1, toCity: 1, date: 1 });

module.exports = mongoose.model('Route', routeSchema);
