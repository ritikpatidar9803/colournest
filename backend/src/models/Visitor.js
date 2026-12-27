import mongoose from 'mongoose';

const visitorSchema = new mongoose.Schema(
  {
    visitorId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    ip: {
      type: String,
      default: '',
    },
    device: {
      type: String,
      enum: ['Mobile', 'Tablet', 'Desktop'],
      default: 'Desktop',
      index: true,
    },
    browser: {
      type: String,
      default: 'Other',
    },
    os: {
      type: String,
      default: 'Other',
    },
    country: {
      type: String,
      default: '',
    },
    region: {
      type: String,
      default: '',
    },
    city: {
      type: String,
      default: '',
    },
    referrer: {
      type: String,
      default: 'Direct',
    },
    landingPage: {
      type: String,
      default: '/',
    },
    lastPage: {
      type: String,
      default: '/',
    },
    pageViews: {
      type: Number,
      default: 1,
    },
    lastVisitedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

const Visitor = mongoose.model('Visitor', visitorSchema);
export default Visitor;
