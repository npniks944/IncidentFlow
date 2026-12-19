import mongoose from 'mongoose';

const engineerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Engineer name is required'],
      trim: true,
      minlength: [2, 'Engineer name must be at least 2 characters'],
      maxlength: [120, 'Engineer name must be 120 characters or fewer'],
    },
    email: {
      type: String,
      required: [true, 'Engineer email is required'],
      lowercase: true,
      trim: true,
      maxlength: [254, 'Email must be 254 characters or fewer'],
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
      maxlength: [120, 'Department must be 120 characters or fewer'],
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      maxlength: [120, 'Role must be 120 characters or fewer'],
    },
    activeStatus: {
      type: Boolean,
      default: true,
    },
    deleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

engineerSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { deleted: false } }
);
engineerSchema.index({ deleted: 1, activeStatus: 1, name: 1 });

const Engineer = mongoose.model('Engineer', engineerSchema);

export default Engineer;
