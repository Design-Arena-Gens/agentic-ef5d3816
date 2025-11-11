"use client";

import { useCallback, useMemo, useRef, useState } from 'react';

type GenerateResponse =
  | { jobId: string }
  | { videoUrl: string; jobId?: string }
  | { error: string };

export default function VideoGenerator() {
  const [prompt, setPrompt] = useState<string>(
    "A cinematic aerial shot over misty mountains at sunrise, golden hour lighting, volumetric fog, subtle film grain, anamorphic lens, shallow depth of field, slow dolly forward, realistic motion, UHD detail"
  );
  const [negative, setNegative] = useState<string>(
    "avoid artifacts, avoid jitter, avoid warped faces, avoid flicker"
  );
  const [seconds, setSeconds] = useState<number>(5);
  const [guidance, setGuidance] = useState<number>(7.5);
  const [seed, setSeed] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [status, setStatus] = useState<string>("");
  const [videoUrl, setVideoUrl] = useState<string>("");
  const abortRef = useRef<AbortController | null>(null);

  const payload = useMemo(
    () => ({
      prompt,
      negative,
      durationSeconds: seconds,
      seed: seed.trim() ? Number.parseInt(seed.trim(), 10) || undefined : undefined,
      // 8K request. Many providers internally scale ? we still request explicitly.
      width: 7680,
      height: 4320,
      fps: 24,
      preset: "cinematic",
      guidance,
    }),
    [prompt, negative, seconds, seed, guidance]
  );

  const onGenerate = useCallback(async () => {
    setLoading(true);
    setStatus("Submitting generation job?");
    setVideoUrl("");

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const data: GenerateResponse = await res.json();
      if (!res.ok) throw new Error((data as any)?.error || "Failed to start generation");

      if ("videoUrl" in data && data.videoUrl) {
        setVideoUrl(data.videoUrl);
        setStatus("Completed.");
        return;
      }

      const jobId = (data as any)?.jobId as string | undefined;
      if (!jobId) throw new Error("Missing jobId in response");

      setStatus("Rendering? this can take a minute");

      // Poll for status (generic)
      for (let i = 0; i < 120; i++) {
        await new Promise((r) => setTimeout(r, 3000));
        const sRes = await fetch(`/api/generate?jobId=${encodeURIComponent(jobId)}`, {
          method: "GET",
          signal: controller.signal,
        });
        const sData = (await sRes.json()) as any;
        if (!sRes.ok) throw new Error(sData?.error || "Status check failed");
        if (sData?.statusText) setStatus(sData.statusText);
        if (sData?.videoUrl) {
          setVideoUrl(sData.videoUrl);
          setStatus("Completed.");
          return;
        }
      }

      throw new Error("Timed out waiting for video");
    } catch (err: any) {
      if (err?.name === "AbortError") {
        setStatus("Cancelled.");
      } else {
        setStatus(err?.message || "Generation failed");
      }
    } finally {
      setLoading(false);
    }
  }, [payload]);

  const onCancel = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return (
    <div>
      <div className="row" style={{ marginBottom: 12 }}>
        <div>
          <label className="label">Prompt</label>
          <textarea
            className="textarea"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe your ultra-realistic cinematic scene?"
          />
        </div>
        <div>
          <label className="label">Negative prompt (optional)</label>
          <textarea
            className="textarea"
            value={negative}
            onChange={(e) => setNegative(e.target.value)}
            placeholder="Things to avoid?"
          />
        </div>
      </div>

      <div className="row" style={{ marginBottom: 12 }}>
        <div>
          <label className="label">Duration (seconds)</label>
          <input
            className="input"
            type="number"
            min={1}
            max={8}
            step={1}
            value={seconds}
            onChange={(e) => setSeconds(Number(e.target.value))}
          />
          <div className="hint">Shorter durations render faster at 8K.</div>
        </div>
        <div>
          <label className="label">Guidance</label>
          <input
            className="input"
            type="number"
            min={1}
            max={20}
            step={0.5}
            value={guidance}
            onChange={(e) => setGuidance(Number(e.target.value))}
          />
          <div className="hint">Higher = closer to prompt (may reduce diversity).</div>
        </div>
      </div>

      <div className="row" style={{ marginBottom: 16 }}>
        <div>
          <label className="label">Seed (optional)</label>
          <input
            className="input"
            type="text"
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
            placeholder="Deterministic reproducibility"
          />
        </div>
        <div>
          <label className="label">Resolution</label>
          <input className="input" value="7680 ? 4320 (8K)" disabled />
        </div>
      </div>

      <div className="actions" style={{ marginBottom: 16 }}>
        <button className="button" onClick={onGenerate} disabled={loading}>
          {loading ? "Generating?" : "Generate with Veo 3.1"}
        </button>
        <button className="button ghost" onClick={onCancel} disabled={!loading}>
          Cancel
        </button>
        <span className="subtle">{status}</span>
      </div>

      <div className="video-wrap">
        {videoUrl ? (
          <video className="video" src={videoUrl} controls autoPlay playsInline />
        ) : (
          <span className="subtle">Your video will appear here</span>
        )}
      </div>
    </div>
  );
}
