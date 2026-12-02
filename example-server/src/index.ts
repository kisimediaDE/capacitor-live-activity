import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { cert, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app';
import { getMessaging, type Message } from 'firebase-admin/messaging';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';

const PORT = Number(process.env.PORT ?? 3000);
const ATTRIBUTES_TYPE = process.env.ATTRIBUTES_TYPE ?? 'GenericAttributes';

function logHeader(msg: string) {
  console.log('\n' + '='.repeat(50) + `\n${msg}\n` + '='.repeat(50));
}

function logObj(label: string, obj: unknown) {
  console.log(`--- ${label}: ---\n${JSON.stringify(obj, null, 2)}\n`);
}

// ---- Init Firebase Admin (robust) ----
(() => {
  try {
    if (getApps().length) return;
    const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    if (keyPath && fs.existsSync(keyPath)) {
      const serviceAccount = JSON.parse(fs.readFileSync(path.resolve(keyPath), 'utf8'));
      initializeApp({
        credential: cert(serviceAccount as ServiceAccount),
        projectId: process.env.GOOGLE_CLOUD_PROJECT || serviceAccount.project_id,
      });
    } else {
      initializeApp();
    }
    logHeader('Firebase Admin SDK init OK');
  } catch (e) {
    console.error('Firebase Admin init failed:', e);
    process.exit(1);
  }
})();

const app = express();
app.use(express.json());
app.use(
  cors({
    origin: true,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);
app.use((req, res, next) => {
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

function buildApsPayload(params: {
  event: 'start' | 'update' | 'end';
  contentState?: Record<string, unknown>;
  attributesType?: string;
  attributes?: Record<string, unknown>;
  alert?: { title?: string; body?: string; sound?: string };
  timestamp?: number; // seconds since epoch
  dismissalPolicy?: 'default' | 'immediate' | 'after';
  dismissalDate?: number; // seconds since epoch (for 'end')
}) {
  const now = Math.floor(Date.now() / 1000);
  const {
    event,
    contentState,
    attributesType,
    attributes,
    alert,
    timestamp = now,
    dismissalPolicy,
    dismissalDate,
  } = params;
  const normalizedTimestamp = Number.isFinite(timestamp) ? Math.max(0, Math.floor(timestamp)) : now;
  const aps: Record<string, unknown> = { timestamp: normalizedTimestamp, event };
  if (contentState) aps['content-state'] = contentState;
  if (alert) aps['alert'] = alert;
  if (event === 'start') {
    if (attributesType) aps['attributes-type'] = attributesType;
    if (attributes) aps['attributes'] = attributes;
  }
  if (event === 'end' && dismissalPolicy === 'immediate') {
    aps['dismissal-date'] = Math.max(0, now - 1);
  } else if (
    event === 'end' &&
    (dismissalPolicy === 'after' || dismissalPolicy === undefined) &&
    typeof dismissalDate === 'number' &&
    Number.isFinite(dismissalDate)
  ) {
    aps['dismissal-date'] = Math.max(0, Math.floor(dismissalDate));
  }
  return aps;
}

async function sendLiveActivityFCM(args: {
  fcmToken: string;
  liveActivityToken: string;
  aps: Record<string, unknown>;
}) {
  const appBundleId = process.env.APP_BUNDLE_ID;
  if (!appBundleId) {
    throw new Error('APP_BUNDLE_ID is required to send Live Activity pushes');
  }

  const message: Message = {
    token: args.fcmToken,
    apns: {
      liveActivityToken: args.liveActivityToken,
      headers: {
        'apns-push-type': 'liveactivity',
        'apns-topic': `${appBundleId}.push-type.liveactivity`,
        'apns-priority': '10',
      },
      payload: { aps: args.aps },
    },
  };
  logObj('Final FCM message', message);
  try {
    const res = await getMessaging().send(message);
    logHeader(`FCM SEND SUCCESS: ${res}`);
    return res;
  } catch (err) {
    logHeader('FCM SEND ERROR');
    if (err instanceof Error && err.stack) {
      console.error(err.stack);
    } else {
      console.error(err);
    }
    throw err;
  }
}

const StartSchema = z.object({
  fcmToken: z.string().min(1),
  pushToStartToken: z.string().min(1),
  contentState: z.record(z.string(), z.any()).default({}),
  attributes: z.record(z.string(), z.any()).default({}),
  attributesType: z.string().min(1).optional(),
  alert: z
    .object({
      title: z.string().optional(),
      body: z.string().optional(),
      sound: z.string().optional(),
    })
    .optional(),
  timestamp: z.number().finite().optional(),
});

app.post('/live-activity/start', async (req, res) => {
  logHeader('Live Activity START: new /live-activity/start POST');
  logObj('Incoming req.body', req.body);
  try {
    const data = StartSchema.parse(req.body);
    logObj('Parsed input', data);

    const aps = buildApsPayload({
      event: 'start',
      contentState: data.contentState,
      attributesType: data.attributesType ?? ATTRIBUTES_TYPE,
      attributes: data.attributes,
      alert: data.alert,
      timestamp: data.timestamp,
    });
    logObj('Built FCM aps payload', aps);

    const messageId = await sendLiveActivityFCM({
      fcmToken: data.fcmToken,
      liveActivityToken: data.pushToStartToken,
      aps,
    });

    res.json({ ok: true, messageId });
  } catch (err) {
    logHeader('ERROR in /live-activity/start');
    if (err instanceof Error && err.stack) {
      console.error(err.stack);
      res.status(400).json({ ok: false, error: err.message });
    } else {
      console.error(err);
      res.status(400).json({ ok: false, error: 'Unknown error' });
    }
  }
});

const UpdateSchema = z.object({
  fcmToken: z.string().min(1),
  pushToken: z.string().min(1),
  contentState: z.record(z.string(), z.any()).default({}),
  alert: z
    .object({
      title: z.string().optional(),
      body: z.string().optional(),
      sound: z.string().optional(),
    })
    .optional(),
  timestamp: z.number().finite().optional(),
});

const RegisterTokenSchema = z.object({
  id: z.string().min(1),
  activityId: z.string().min(1),
  token: z.string().min(1),
});

app.post('/live-activity/register-token', async (req, res) => {
  logHeader('Live Activity TOKEN: new /live-activity/register-token POST');
  logObj('Incoming req.body', req.body);
  try {
    const data = RegisterTokenSchema.parse(req.body);
    logObj('Parsed update token registration', data);
    res.json({ ok: true });
  } catch (err) {
    logHeader('ERROR in /live-activity/register-token');
    if (err instanceof Error && err.stack) {
      console.error(err.stack);
      res.status(400).json({ ok: false, error: err.message });
    } else {
      console.error(err);
      res.status(400).json({ ok: false, error: 'Unknown error' });
    }
  }
});

app.post('/live-activity/update', async (req, res) => {
  logHeader('Live Activity UPDATE: new /live-activity/update POST');
  logObj('Incoming req.body', req.body);
  try {
    const data = UpdateSchema.parse(req.body);
    logObj('Parsed input', data);

    const aps = buildApsPayload({
      event: 'update',
      contentState: data.contentState,
      alert: data.alert,
      timestamp: data.timestamp,
    });
    logObj('Built FCM aps payload', aps);

    const messageId = await sendLiveActivityFCM({
      fcmToken: data.fcmToken,
      liveActivityToken: data.pushToken,
      aps,
    });

    res.json({ ok: true, messageId });
  } catch (err) {
    logHeader('ERROR in /live-activity/update');
    if (err instanceof Error && err.stack) {
      console.error(err.stack);
      res.status(400).json({ ok: false, error: err.message });
    } else {
      console.error(err);
      res.status(400).json({ ok: false, error: 'Unknown error' });
    }
  }
});

const EndSchema = z
  .object({
    fcmToken: z.string().min(1),
    pushToken: z.string().min(1),
    contentState: z.record(z.string(), z.any()).default({}),
    alert: z
      .object({
        title: z.string().optional(),
        body: z.string().optional(),
        sound: z.string().optional(),
      })
      .optional(),
    dismissalDate: z.number().finite().optional(),
    dismissalPolicy: z.enum(['default', 'immediate', 'after']).optional(),
    timestamp: z.number().finite().optional(),
  })
  .refine((data) => data.dismissalPolicy !== 'after' || typeof data.dismissalDate === 'number', {
    message: "dismissalPolicy 'after' requires dismissalDate",
    path: ['dismissalDate'],
  });

app.post('/live-activity/end', async (req, res) => {
  logHeader('Live Activity END: new /live-activity/end POST');
  logObj('Incoming req.body', req.body);
  try {
    const data = EndSchema.parse(req.body);
    logObj('Parsed input', data);

    const aps = buildApsPayload({
      event: 'end',
      contentState: data.contentState,
      alert: data.alert,
      timestamp: data.timestamp,
      dismissalPolicy: data.dismissalPolicy,
      dismissalDate: data.dismissalDate,
    });
    logObj('Built FCM aps payload', aps);

    const messageId = await sendLiveActivityFCM({
      fcmToken: data.fcmToken,
      liveActivityToken: data.pushToken,
      aps,
    });

    res.json({ ok: true, messageId });
  } catch (err) {
    logHeader('ERROR in /live-activity/end');
    if (err instanceof Error && err.stack) {
      console.error(err.stack);
      res.status(400).json({ ok: false, error: err.message });
    } else {
      console.error(err);
      res.status(400).json({ ok: false, error: 'Unknown error' });
    }
  }
});

app.post('/ping', async (req, res) => {
  logHeader('Ping: new /ping POST');
  logObj('Incoming req.body', req.body);
  try {
    const { fcmToken } = req.body;
    const id = await getMessaging().send({
      token: fcmToken,
      notification: { title: 'Ping', body: 'FCM works 🎉' },
      apns: {
        headers: { 'apns-push-type': 'alert', 'apns-priority': '10' },
        payload: { aps: { sound: 'default' } },
      },
    });
    logHeader(`FCM SEND SUCCESS: ${id}`);
    res.json({ ok: true, messageId: id });
  } catch (e) {
    logHeader('ERROR in /ping');
    if (e instanceof Error && e.stack) {
      console.error(e.stack);
      res.status(400).json({ ok: false, error: e.message });
    } else {
      console.error(e);
      res.status(400).json({ ok: false, error: 'Unknown error' });
    }
  }
});

app.get('/health', (_req, res) => res.json({ ok: true }));

const HOST = process.env.HOST ?? '0.0.0.0';
app.listen(PORT, HOST, () => {
  logHeader(`Server listening on http://${HOST}:${PORT}`);
});
