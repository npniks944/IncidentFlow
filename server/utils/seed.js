import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Engineer from '../models/Engineer.js';
import Incident from '../models/Incident.js';
import Counter from '../models/Counter.js';
import { calculateSlaDeadline } from './slaHelper.js';

const engineersData = [
  {
    name: 'Aarav Mehta',
    email: 'aarav.mehta@incidentflow.io',
    department: 'Platform Engineering',
    role: 'Senior Site Reliability Engineer',
    activeStatus: true,
  },
  {
    name: 'Priya Nair',
    email: 'priya.nair@incidentflow.io',
    department: 'Core Infrastructure',
    role: 'Staff DevOps Engineer',
    activeStatus: true,
  },
  {
    name: 'Liam OConnor',
    email: 'liam.oconnor@incidentflow.io',
    department: 'Payments & Billing',
    role: 'Backend Engineer',
    activeStatus: true,
  },
  {
    name: 'Sofia Rodriguez',
    email: 'sofia.rodriguez@incidentflow.io',
    department: 'Identity & Security',
    role: 'Security Operations Engineer',
    activeStatus: true,
  },
  {
    name: 'Kenji Takahashi',
    email: 'kenji.takahashi@incidentflow.io',
    department: 'Web Experience',
    role: 'Frontend Lead',
    activeStatus: false,
  },
];

const incidentTemplates = [
  {
    incidentId: 'INC-1001',
    title: 'Checkout payment gateway returning 502 Bad Gateway',
    description: 'Customers in EU-West are experiencing 502 errors during credit card authorization.',
    affectedService: 'payment-gateway',
    severity: 'Critical',
    status: 'Investigating',
    engineerIndex: 2,
    hoursAgo: 0.5,
    acknowledgedOffsetMin: 4,
  },
  {
    incidentId: 'INC-1002',
    title: 'OAuth2 token refresh latency spike',
    description: 'P99 latency for /oauth/token exceeded 4.2s after deployment v2.18.0.',
    affectedService: 'auth-service',
    severity: 'High',
    status: 'Investigating',
    engineerIndex: 3,
    hoursAgo: 2,
    acknowledgedOffsetMin: 8,
  },
  {
    incidentId: 'INC-1003',
    title: 'Primary PostgreSQL read replica lag exceeding 45 seconds',
    description: 'Analytics queries are saturating IOPS on replica-02, causing stale reads.',
    affectedService: 'orders-db',
    severity: 'High',
    status: 'Investigating',
    engineerIndex: 0,
    hoursAgo: 3.5,
    acknowledgedOffsetMin: 6,
  },
  {
    incidentId: 'INC-1004',
    title: 'Webhook delivery queue backlog growing',
    description: 'Over 18,000 outbound webhook events queued due to downstream partner timeout.',
    affectedService: 'webhook-dispatcher',
    severity: 'Medium',
    status: 'Open',
    engineerIndex: 1,
    hoursAgo: 1,
  },
  {
    incidentId: 'INC-1005',
    title: 'CDN cache invalidation failing for static assets',
    description: 'Edge purge API returns 429 rate-limit errors during CI/CD releases.',
    affectedService: 'cdn-edge',
    severity: 'Medium',
    status: 'Acknowledged',
    engineerIndex: 4,
    hoursAgo: 5,
    acknowledgedOffsetMin: 20,
  },
  {
    incidentId: 'INC-1006',
    title: 'Kubernetes ingress controller pod CrashLoopBackOff',
    description: 'Two ingress pods in us-east-1a restarted repeatedly after TLS secret rotation.',
    affectedService: 'k8s-ingress',
    severity: 'Critical',
    status: 'Resolved',
    engineerIndex: 1,
    hoursAgo: 12,
    acknowledgedOffsetMin: 3,
    resolvedOffsetMin: 42,
    resolutionNotes: 'Rolled back malformed TLS secret and verified ingress reload across all nodes.',
  },
  {
    incidentId: 'INC-1007',
    title: 'Search indexing pipeline stalled on dead-letter messages',
    description: 'Malformed UTF-8 product descriptions caused consumer group offset to stall.',
    affectedService: 'search-indexer',
    severity: 'Medium',
    status: 'Resolved',
    engineerIndex: 0,
    hoursAgo: 26,
    acknowledgedOffsetMin: 15,
    resolvedOffsetMin: 180,
    resolutionNotes: 'Added character sanitization and replayed dead-letter queue.',
  },
  {
    incidentId: 'INC-1008',
    title: 'Email notification templates rendering missing order totals',
    description: 'Transactional receipt emails show $0.00 when currency is JPY.',
    affectedService: 'notification-service',
    severity: 'Medium',
    status: 'Resolved',
    engineerIndex: 2,
    hoursAgo: 48,
    acknowledgedOffsetMin: 25,
    resolvedOffsetMin: 210,
    resolutionNotes: 'Fixed zero-decimal currency formatting in Handlebars helper and backfilled tests.',
  },
  {
    incidentId: 'INC-1009',
    title: 'Redis session cluster failover triggered unexpected logouts',
    description: 'Primary shard memory reached 98%, triggering sentinel failover and dropping 12% of sessions.',
    affectedService: 'session-cache',
    severity: 'Critical',
    status: 'Resolved',
    engineerIndex: 0,
    hoursAgo: 72,
    acknowledgedOffsetMin: 2,
    resolvedOffsetMin: 38,
    resolutionNotes: 'Increased cluster memory limit and enabled volatile-lru eviction policy.',
  },
  {
    incidentId: 'INC-1010',
    title: 'CSV export job timing out for large enterprise tenants',
    description: 'Exports exceeding 100k rows hit the 60s worker timeout.',
    affectedService: 'reporting-worker',
    severity: 'Low',
    status: 'Open',
    engineerIndex: null,
    hoursAgo: 6,
  },
  {
    incidentId: 'INC-1011',
    title: 'Mobile push notification APNs certificate expiring in 48h',
    description: 'Monitoring alert flagged upcoming APNs certificate expiration for iOS builds.',
    affectedService: 'push-gateway',
    severity: 'High',
    status: 'Acknowledged',
    engineerIndex: 3,
    hoursAgo: 1.5,
    acknowledgedOffsetMin: 12,
  },
  {
    incidentId: 'INC-1012',
    title: 'GraphQL introspection accidentally enabled in staging-mirror',
    description: 'Security scanner detected exposed GraphQL schema on external mirror endpoint.',
    affectedService: 'api-gateway',
    severity: 'Medium',
    status: 'Resolved',
    engineerIndex: 3,
    hoursAgo: 30,
    acknowledgedOffsetMin: 10,
    resolvedOffsetMin: 55,
    resolutionNotes: 'Disabled introspection via environment flag and added regression check.',
  },
  {
    incidentId: 'INC-1013',
    title: 'Billing invoice PDF generation returning blank pages',
    description: 'Headless Chromium worker crashed due to missing /dev/shm allocation in container.',
    affectedService: 'billing-pdf',
    severity: 'High',
    status: 'Resolved',
    engineerIndex: 2,
    hoursAgo: 18,
    acknowledgedOffsetMin: 9,
    resolvedOffsetMin: 95,
    resolutionNotes: 'Mounted 1GiB shared memory volume and restarted PDF worker deployment.',
  },
  {
    incidentId: 'INC-1014',
    title: 'Dark mode contrast issue on SLA countdown badge',
    description: 'Text contrast on SEV4 badges falls below WCAG AA in dark theme.',
    affectedService: 'web-dashboard',
    severity: 'Low',
    status: 'Resolved',
    engineerIndex: 4,
    hoursAgo: 96,
    acknowledgedOffsetMin: 60,
    resolvedOffsetMin: 300,
    resolutionNotes: 'Updated badge foreground token to meet 4.5:1 contrast ratio.',
  },
  {
    incidentId: 'INC-1015',
    title: 'Kafka broker disk utilization at 89% on broker-03',
    description: 'Log retention policy failed to compact high-throughput telemetry topic.',
    affectedService: 'event-bus',
    severity: 'High',
    status: 'Investigating',
    engineerIndex: 1,
    hoursAgo: 1.2,
    acknowledgedOffsetMin: 5,
  },
  {
    incidentId: 'INC-1016',
    title: 'Rate limiter blocking legitimate corporate NAT traffic',
    description: 'Shared office IP hit per-IP 1000 req/min threshold during morning login surge.',
    affectedService: 'edge-waf',
    severity: 'High',
    status: 'Investigating',
    engineerIndex: 3,
    hoursAgo: 2.8,
    acknowledgedOffsetMin: 7,
  },
  {
    incidentId: 'INC-1017',
    title: 'Audit log archival to S3 bucket failing with AccessDenied',
    description: 'IAM role trust policy update broke hourly log shipping cronjob.',
    affectedService: 'audit-logger',
    severity: 'Medium',
    status: 'Investigating',
    engineerIndex: 1,
    hoursAgo: 4,
    acknowledgedOffsetMin: 18,
  },
  {
    incidentId: 'INC-1018',
    title: 'Swagger API documentation route returning 404 in dev cluster',
    description: 'Static swagger-ui assets missing from container image after multi-stage build refactor.',
    affectedService: 'docs-portal',
    severity: 'Low',
    status: 'Resolved',
    engineerIndex: 4,
    hoursAgo: 52,
    acknowledgedOffsetMin: 40,
    resolvedOffsetMin: 140,
    resolutionNotes: 'Copied public/docs assets into final Docker stage.',
  },
  {
    incidentId: 'INC-1019',
    title: 'Stripe webhook signature verification failing on rotated secret',
    description: 'Secondary webhook signing secret not loaded into secret manager cache.',
    affectedService: 'payment-gateway',
    severity: 'Critical',
    status: 'Resolved',
    engineerIndex: 2,
    hoursAgo: 36,
    acknowledgedOffsetMin: 3,
    resolvedOffsetMin: 27,
    resolutionNotes: 'Refreshed secret cache and reprocessed failed webhook events.',
  },
  {
    incidentId: 'INC-1020',
    title: 'Prometheus scrape target down for worker-metrics',
    description: 'Metrics endpoint on port 9100 unreachable after network policy update.',
    affectedService: 'observability-stack',
    severity: 'Low',
    status: 'Open',
    engineerIndex: 0,
    hoursAgo: 8,
  },
];

const buildIncidentDocuments = (engineers) => {
  const now = Date.now();

  return incidentTemplates.map((item) => {
    const createdAt = new Date(now - item.hoursAgo * 60 * 60 * 1000);
    const slaDeadline = calculateSlaDeadline(item.severity, createdAt);
    const assignedEngineer =
      item.engineerIndex !== null && item.engineerIndex !== undefined
        ? engineers[item.engineerIndex]._id
        : null;
    const engineerName =
      item.engineerIndex !== null && item.engineerIndex !== undefined
        ? engineers[item.engineerIndex].name
        : 'Unassigned';

    const acknowledgedAt = item.acknowledgedOffsetMin
      ? new Date(createdAt.getTime() + item.acknowledgedOffsetMin * 60 * 1000)
      : null;

    const resolvedAt = item.resolvedOffsetMin
      ? new Date(createdAt.getTime() + item.resolvedOffsetMin * 60 * 1000)
      : null;

    const timeline = [
      {
        action: 'CREATED',
        description: `Incident ${item.incidentId} reported for ${item.affectedService} (${item.severity}).`,
        performedBy: 'Monitoring Alert',
        timestamp: createdAt,
      },
    ];

    if (assignedEngineer) {
      timeline.push({
        action: 'ASSIGNED',
        description: `Assigned to ${engineerName}.`,
        performedBy: 'On-Call Router',
        timestamp: new Date(createdAt.getTime() + 60 * 1000),
      });
    }

    if (acknowledgedAt) {
      timeline.push({
        action: 'ACKNOWLEDGED',
        description: `Incident acknowledged by ${engineerName}.`,
        performedBy: engineerName,
        timestamp: acknowledgedAt,
      });
    }

    if (resolvedAt) {
      timeline.push({
        action: 'RESOLVED',
        description: item.resolutionNotes || 'Incident marked as resolved.',
        performedBy: engineerName,
        timestamp: resolvedAt,
      });
    }

    return {
      incidentId: item.incidentId,
      title: item.title,
      description: item.description,
      affectedService: item.affectedService,
      severity: item.severity,
      status: item.status,
      assignedEngineer,
      slaDeadline,
      createdAt,
      acknowledgedAt,
      resolvedAt,
      resolutionNotes: item.resolutionNotes || '',
      activityTimeline: timeline,
      versionNumber: timeline.length,
    };
  });
};

const seedDatabase = async () => {
  try {
    await connectDB();

    await Incident.deleteMany({});
    await Engineer.deleteMany({});
    await Counter.deleteMany({});

    const insertedEngineers = await Engineer.insertMany(engineersData);
    const incidentsData = buildIncidentDocuments(insertedEngineers);
    const insertedIncidents = await Incident.insertMany(incidentsData);
    await Counter.create({ _id: 'incidentId', seq: 1000 + insertedIncidents.length });

    console.log(
      `Seeded ${insertedEngineers.length} engineers and ${insertedIncidents.length} incidents successfully.`
    );
  } catch (error) {
    console.error(`Seed failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedDatabase();
