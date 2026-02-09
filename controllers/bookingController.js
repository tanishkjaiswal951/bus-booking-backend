const Booking = require('../models/Booking');
const Route = require('../models/Route');

// @desc    Create new booking
// @route   POST /api/bookings
// @access  Private
exports.createBooking = async (req, res) => {
  try {
    const { routeId, passengerDetails, boardingPoint, droppingPoint, paymentMethod } = req.body;

    // Get route
    const route = await Route.findById(routeId).populate('bus');
    if (!route) {
      return res.status(404).json({
        success: false,
        message: 'Route not found'
      });
    }

    // Check seat availability
    const requestedSeats = passengerDetails.map(p => p.seatNumber);
    const bookedSeats = route.bookedSeats || [];
    
    const conflictingSeats = requestedSeats.filter(seat => bookedSeats.includes(seat));
    if (conflictingSeats.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Seats ${conflictingSeats.join(', ')} are already booked`
      });
    }

    if (route.availableSeats < passengerDetails.length) {
      return res.status(400).json({
        success: false,
        message: 'Not enough seats available'
      });
    }

    // Calculate total amount
    const totalAmount = route.price * passengerDetails.length;

    // Create booking
    const booking = await Booking.create({
      user: req.user.id,
      route: routeId,
      passengerDetails,
      boardingPoint,
      droppingPoint,
      totalAmount,
      paymentMethod,
      bookingStatus: 'confirmed',
      paymentStatus: 'paid'
    });

    // Update route - add booked seats and reduce available seats
    route.bookedSeats.push(...requestedSeats);
    route.availableSeats -= passengerDetails.length;
    await route.save();

    const populatedBooking = await Booking.findById(booking._id)
      .populate('user', 'name email phone')
      .populate({
        path: 'route',
        populate: { path: 'bus' }
      });

    res.status(201).json({
      success: true,
      data: populatedBooking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get user bookings
// @route   GET /api/bookings/my-bookings
// @access  Private
exports.getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user.id })
      .populate({
        path: 'route',
        populate: { path: 'bus' }
      })
      .sort('-bookedAt');

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get all bookings
// @route   GET /api/bookings
// @access  Private/Admin
exports.getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('user', 'name email phone')
      .populate({
        path: 'route',
        populate: { path: 'bus' }
      })
      .sort('-bookedAt');

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get single booking
// @route   GET /api/bookings/:id
// @access  Private
exports.getBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate({
        path: 'route',
        populate: { path: 'bus' }
      });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if user owns this booking or is admin
    if (booking.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this booking'
      });
    }

    res.status(200).json({
      success: true,
      data: booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Cancel booking
// @route   PUT /api/bookings/:id/cancel
// @access  Private
exports.cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if user owns this booking
    if (booking.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this booking'
      });
    }

    if (booking.bookingStatus === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Booking is already cancelled'
      });
    }

    // Update booking status
    booking.bookingStatus = 'cancelled';
    booking.paymentStatus = 'refunded';
    await booking.save();

    // Update route - remove booked seats and increase available seats
    const route = await Route.findById(booking.route);
    if (route) {
      const seatNumbers = booking.passengerDetails.map(p => p.seatNumber);
      route.bookedSeats = route.bookedSeats.filter(seat => !seatNumbers.includes(seat));
      route.availableSeats += booking.passengerDetails.length;
      await route.save();
    }

    res.status(200).json({
      success: true,
      data: booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
