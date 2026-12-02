import mongoose from 'mongoose';

const officeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Office name is required'],
      trim: true,
    },
    code: {
      type: String,
      required: [true, 'Office code is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        default: [78.4867, 17.385],
      },
    },
    workingHours: {
      start: { type: String, default: '09:30' },
      end: { type: String, default: '17:00' },
    },
    servicesOffered: {
      type: [String],
      default: ['Property Registration', 'Marriage Registration', 'Encumbrance Certificate'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

officeSchema.index({ location: '2dsphere' });

const Office = mongoose.model('Office', officeSchema);
export default Office;
