import mongoose from 'mongoose';

const engineerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Engineer name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Engineer email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
    },
    activeStatus: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Engineer = mongoose.model('Engineer', engineerSchema);

export default Engineer;
