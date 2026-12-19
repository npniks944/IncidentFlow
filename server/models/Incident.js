import mongoose from 'mongoose';

const activityEntrySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    performedBy: {
      type: String,
      default: 'System',
      trim: true,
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
      trim: true,
      uppercase: true,
    },
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
      trim: true,
    },
    affectedService: {
      type: String,
      required: [true, 'Affected service is required'],
      trim: true,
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
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    resolutionNotes: {
      type: String,
      default: '',
      trim: true,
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
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

incidentSchema.index({ severity: 1, status: 1 });
incidentSchema.index({ slaDeadline: 1 });

const Incident = mongoose.model('Incident', incidentSchema);

export default Incident;
