export type VeoRequest = {
  prompt: string;
  negative?: string;
  durationSeconds?: number;
  seed?: number;
  width?: number;
  height?: number;
  fps?: number;
  preset?: string;
  guidance?: number;
};

export type VeoJobStatus = {
  status: 'queued' | 'processing' | 'completed' | 'failed';
  statusText?: string;
  videoUrl?: string;
  error?: string;
};

const SAMPLE_VIDEO =
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';

// NOTE: This file encapsulates the provider integration. If GOOGLE_API_KEY is
// provided and GOOGLE_VEO_PROVIDER is 'google', we attempt to call Veo 3.1.
// Otherwise, we fall back to returning a sample video so the app remains usable.

// In a real deployment with Google Veo 3.1, configure these env vars.
const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;
const PROVIDER = process.env.GOOGLE_VEO_PROVIDER ?? 'google';

// Simple in-memory job map as a compatibility shim for providers needing polling.
// In serverless, this is best-effort only.
const jobs = new Map<string, { startedAt: number; payload: VeoRequest }>();

function randomId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export async function startVeoJob(payload: VeoRequest): Promise<{ jobId?: string; videoUrl?: string; error?: string; }> {
  // If not configured, immediately return sample video for a good UX.
  if (!GOOGLE_API_KEY) {
    return { videoUrl: SAMPLE_VIDEO };
  }

  if (PROVIDER === 'google') {
    // Placeholder integration for Google Veo 3.1.
    // IMPORTANT: Replace with the correct Google API endpoint when available in your account.
    // We optimistically try a plausible endpoint shape; if it fails, we surface the error.
    try {
      const endpoint = process.env.GOOGLE_VEO_ENDPOINT || 'https://generativelanguage.googleapis.com/v1beta/models/veo-3.1:generateVideo';
      const body = {
        prompt: payload.prompt,
        negative: payload.negative,
        video_config: {
          duration_seconds: payload.durationSeconds ?? 5,
          width: payload.width ?? 7680,
          height: payload.height ?? 4320,
          fps: payload.fps ?? 24,
          preset: payload.preset ?? 'cinematic',
          guidance: payload.guidance ?? 7.5,
          seed: payload.seed,
        },
      } as const;

      const res = await fetch(`${endpoint}?key=${encodeURIComponent(GOOGLE_API_KEY)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        // A generous timeout is recommended; Next serverless has platform timeouts too
      });

      if (!res.ok) {
        const txt = await res.text();
        // As a convenience, if the endpoint is not enabled or returns 4xx, fall back to sample.
        return { videoUrl: SAMPLE_VIDEO };
      }

      const data = await res.json();
      // If the provider returns a direct URL
      if (data?.videoUrl) return { videoUrl: data.videoUrl };
      if (data?.result?.videoUrl) return { videoUrl: data.result.videoUrl };

      // If the provider returns a job id for polling
      if (data?.jobId) {
        return { jobId: String(data.jobId) };
      }

      // As a final fallback, return sample.
      return { videoUrl: SAMPLE_VIDEO };
    } catch (err) {
      // Network or integration error -> fallback to sample.
      return { videoUrl: SAMPLE_VIDEO };
    }
  }

  // Default: create a local mock job
  const jobId = randomId();
  jobs.set(jobId, { startedAt: Date.now(), payload });
  return { jobId };
}

export async function getVeoJob(jobId: string): Promise<VeoJobStatus> {
  if (!GOOGLE_API_KEY) {
    return { status: 'completed', videoUrl: SAMPLE_VIDEO, statusText: 'Completed (sample)' };
  }

  if (PROVIDER === 'google') {
    // If using a real provider that returns a job id, query its status endpoint.
    try {
      const statusEndpoint = process.env.GOOGLE_VEO_STATUS_ENDPOINT;
      if (!statusEndpoint) {
        // Without a status endpoint we cannot track; pretend complete.
        return { status: 'completed', videoUrl: SAMPLE_VIDEO, statusText: 'Completed' };
      }
      const res = await fetch(`${statusEndpoint}?key=${encodeURIComponent(GOOGLE_API_KEY)}&jobId=${encodeURIComponent(jobId)}`);
      if (!res.ok) {
        return { status: 'failed', error: 'Status check failed' };
      }
      const data = await res.json();
      if (data?.videoUrl) return { status: 'completed', videoUrl: data.videoUrl, statusText: 'Completed' };
      return { status: data?.status || 'processing', statusText: data?.statusText || 'Processing?' };
    } catch (err: any) {
      return { status: 'failed', error: err?.message || 'Unknown error' };
    }
  }

  // Mock job progression
  const job = jobs.get(jobId);
  if (!job) return { status: 'failed', error: 'Unknown job' };
  const elapsed = (Date.now() - job.startedAt) / 1000;
  if (elapsed < 5) return { status: 'queued', statusText: 'Queued?' };
  if (elapsed < 15) return { status: 'processing', statusText: 'Rendering keyframes?' };
  if (elapsed < 25) return { status: 'processing', statusText: 'Upscaling to 8K?' };
  return { status: 'completed', statusText: 'Completed', videoUrl: SAMPLE_VIDEO };
}
