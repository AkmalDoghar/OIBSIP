const mongoose = require('mongoose');
const Review = require('../models/Review');
const { ApiError, asyncHandler, ok } = require('../utils/helpers');

exports.getPublicReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ isFeatured: true })
    .populate('user', 'name')
    .sort({ createdAt: -1 })
    .limit(12);
  ok(res, reviews);
});

exports.createReview = asyncHandler(async (req, res) => {
  const rating = Number(req.body.rating);
  const comment = String(req.body.comment || '').trim();
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    throw new ApiError(400, 'Rating must be between 1 and 5.');
  }
  if (comment.length < 4) throw new ApiError(400, 'Please write a short review comment.');

  const review = await Review.create({
    user: req.user._id,
    order: mongoose.isValidObjectId(req.body.orderId) ? req.body.orderId : null,
    rating: Math.round(rating),
    comment: comment.slice(0, 400),
  });
  const populated = await review.populate('user', 'name');
  ok(res, populated, 'Thank you for your feedback!', 201);
});

exports.adminList = asyncHandler(async (req, res) => {
  const reviews = await Review.find().populate('user', 'name email').sort({ createdAt: -1 });
  ok(res, reviews);
});

exports.toggleFeatured = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid review id.');
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found.');
  review.isFeatured = req.body.isFeatured !== undefined ? Boolean(req.body.isFeatured) : !review.isFeatured;
  await review.save();
  const populated = await review.populate('user', 'name email');
  ok(res, populated, review.isFeatured ? 'Review featured on storefront.' : 'Review hidden from storefront.');
});

exports.deleteReview = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid review id.');
  const deleted = await Review.findByIdAndDelete(req.params.id);
  if (!deleted) throw new ApiError(404, 'Review not found.');
  ok(res, null, 'Review removed.');
});
