export default function LoadingPage({ message = 'Loading StudyOS...' }) {
  return (
    <div className="loading-page">
      <div style={{
        width: 56, height: 56, borderRadius: 'var(--radius-md)',
        background: 'linear-gradient(135deg, #6C63FF, #A78BFA)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 28, fontWeight: 900, color: 'white',
        boxShadow: '0 8px 32px rgba(108,99,255,0.4)',
        animation: 'float 2s ease-in-out infinite'
      }}>S</div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontWeight: 800, fontSize: 'var(--font-size-lg)', marginBottom: 4 }}>StudyOS</div>
        <div style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-sm)' }}>{message}</div>
      </div>
      <div className="spinner spinner-lg" />
    </div>
  );
}
