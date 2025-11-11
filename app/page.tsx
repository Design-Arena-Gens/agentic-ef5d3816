import VideoGenerator from '@/components/VideoGenerator';

export default function Page() {
  return (
    <div className="container">
      <header className="header">
        <div className="brand">
          <div className="brand-mark" />
          <div>
            <h1 className="h1">AI Video Generator</h1>
            <div className="subtle">Google Veo 3.1 ? 8K Ultra Realistic Cinematic</div>
          </div>
        </div>
        <span className="badge">8K ? 24fps ? Cinematic</span>
      </header>

      <div className="grid">
        <div className="card">
          <VideoGenerator />
        </div>
        <div className="card">
          <h3 className="h1" style={{ fontSize: 16, marginBottom: 12 }}>Cinematic Tips</h3>
          <ul style={{ margin: 0, paddingLeft: 16, lineHeight: 1.7, color: '#374151' }}>
            <li>Use detailed prompts describing subject, setting, mood, lighting, and camera motion.</li>
            <li>Specify lens, aperture, film grain, color grading, and time-of-day.</li>
            <li>For 8K, keep duration short (3?6s) for faster turnaround.</li>
            <li>Add negative prompts like "avoid artifacts, avoid jitter" when needed.</li>
            <li>Try camera cues: dolly-in, crane shot, parallax, slow pan.</li>
          </ul>
          <p className="hint">Requires GOOGLE_API_KEY for Veo 3.1. Falls back to sample if not configured.</p>
        </div>
      </div>

      <footer className="footer">? {new Date().getFullYear()} AI Video Generator</footer>
    </div>
  );
}
