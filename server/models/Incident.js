import mongoose from 'mongoose';

const ACTIVITY_ACTIONS = [
  'CREATED',
  'ASSIGNED',
  'UNASSIGNED',
  'STATUS_CHANGED',
  'SEVERITY_UPDATED',
  'NOTE_ADDED',
];

const activityEntrySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      enum: ACTIVITY_ACTIONS,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    performedBy: {
      type: String,
      default: 'System',
      trim: true,
      maxlength: 120,
    },
    performedById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Engineer',
      default: null,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const incidentSchema = new mongoose.Schema(
  {
    incidentId: {
      type: String,
      required: [true, 'Incident ID is required'],
      unique: true,
      immutable: true,
      trim: true,
      uppercase: true,
      match: [/^INC-\d+$/, 'Incident ID must follow INC-XXXX format'],
    },
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [3, 'Incident title must be at least 3 characters'],
      maxlength: [200, 'Incident title must be 200 characters or fewer'],
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
      trim: true,
      maxlength: [5000, 'Description must be 5000 characters or fewer'],
    },
    affectedService: {
      type: String,
      required: [true, 'Affected service is required'],
      trim: true,
      lowercase: true,
      maxlength: [120, 'Affected service must be 120 characters or fewer'],
    },
    severity: {
      type: String,
      required: [true, 'Severity is required'],
      enum: ['SEV1', 'SEV2', 'SEV3', 'SEV4'],
      default: 'SEV3',
    },
    status: {
      type: String,
      required: [true, 'Status is required'],
      enum: ['Open', 'Acknowledged', 'Investigating', 'Identified', 'Monitoring', 'Resolved', 'Closed'],
      default: 'Open',
    },
    assignedEngineer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Engineer',
      default: null,
    },
    slaDeadline: {
      type: Date,
      required: [true, 'SLA deadline is required'],
    },
    acknowledgedAt: {
      type: Date,
      default: null,
      validate: {
        validator(val) {
          return !val || !this.createdAt || val >= this.createdAt;
        },
        message: 'acknowledgedAt cannot be earlier than createdAt',
      },
    },
    resolvedAt: {
      type: Date,
      default: null,
      validate: {
        validator(val) {
          return !val || !this.createdAt || val >= this.createdAt;
        },
        message: 'resolvedAt cannot be earlier than createdAt',
      },
    },
    resolutionNotes: {
      type: String,
      default: '',
      trim: true,
      maxlength: [5000, 'Resolution notes must be 5000 characters or fewer'],
    },
    activityTimeline: {
      type: [activityEntrySchema],
      default: [],
    },
    versionNumber: {
      type: Number,
      default: 1,
      min: 1,
    },
    deleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
    versionKey: false,
  }
);

incidentSchema.index({ deleted: 1, createdAt: -1 });
incidentSchema.index({ deleted: 1, status: 1, slaDeadline: 1 });
incidentSchema.index({ deleted: 1, assignedEngineer: 1, status: 1 });
incidentSchema.index({ severity: 1, status: 1 });
incidentSchema.index({ title: 'text', description: 'text', affectedService: 'text' });

const Incident = mongoose.model('Incident', incidentSchema);

export default Incident;
