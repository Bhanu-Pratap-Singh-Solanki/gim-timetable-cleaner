import { useState, useRef, DragEvent, ChangeEvent } from 'react'
import Head from 'next/head'

export default function Home() {
  const [file, setFile] = useState<File | null>(null)
  const [subjects, setSubjects] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  function handleFile(f: File) {
    if (f.name.endsWith('.xlsx')) {
      setFile(f)
      setStatus('idle')
      setErrorMsg('')
    } else {
      setErrorMsg('Please upload an .xlsx file.')
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (f) handleFile(f)
  }

  async function handleClean() {
    if (!file || !subjects.trim()) return
    setStatus('loading')
    setErrorMsg('')

    const form = new FormData()
    form.append('file', file)
    form.append('subjects', subjects)

    try {
      const res = await fetch('/api/clean', { method: 'POST', body: form })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Something went wrong')
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const outName = file.name.replace('.xlsx', '_clean.xlsx')
      a.download = outName
      a.click()
      URL.revokeObjectURL(url)
      setStatus('done')
    } catch (e: unknown) {
      setStatus('error')
      setErrorMsg(e instanceof Error ? e.message : 'Something went wrong')
    }
  }

  const canClean = file && subjects.trim().length > 0 && status !== 'loading'
  const subjectList = subjects.split('\n').map(s => s.trim()).filter(Boolean)

  return (
    <>
      <Head>
        <title>GIM Timetable Cleaner</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
      </Head>

      <div className="page">
        <header>
          <div className="logo">GIM</div>
          <div className="header-text">
            <h1>Timetable Cleaner</h1>
            <p>Upload your weekly schedule, enter your subjects, get a clean file.</p>
          </div>
        </header>

        <main>
          {/* Step 1 */}
          <section className="card">
            <div className="step-label">
              <span className="step-num">1</span>
              <span>Upload your timetable</span>
            </div>

            <div
              className={`dropzone ${dragging ? 'dragging' : ''} ${file ? 'has-file' : ''}`}
              onDragOver={e => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              onClick={() => fileRef.current?.click()}
            >
              <input ref={fileRef} type="file" accept=".xlsx" onChange={onFileChange} hidden />
              {file ? (
                <div className="file-info">
                  <span className="file-icon">📄</span>
                  <span className="file-name">{file.name}</span>
                  <span className="file-size">{(file.size / 1024).toFixed(1)} KB</span>
                </div>
              ) : (
                <div className="drop-prompt">
                  <span className="drop-icon">⬆</span>
                  <span className="drop-text">Drop your .xlsx here or click to browse</span>
                </div>
              )}
            </div>
          </section>

          {/* Step 2 */}
          <section className="card">
            <div className="step-label">
              <span className="step-num">2</span>
              <span>Enter your subjects</span>
            </div>
            <p className="hint">One per line. Use the exact code + section as it appears in the file — e.g. <code>COMSTR B</code>, <code>CNB</code>, <code>CAPSTONE</code></p>
            <textarea
              value={subjects}
              onChange={e => setSubjects(e.target.value)}
              placeholder={"CNB\nCMAT\nCOMSTR B\nRNS\nLND\nCAPSTONE"}
              rows={6}
              spellCheck={false}
            />
            {subjectList.length > 0 && (
              <div className="tags">
                {subjectList.map(s => (
                  <span key={s} className="tag">{s}</span>
                ))}
              </div>
            )}
          </section>

          {/* Step 3 */}
          <section className="card action-card">
            <div className="step-label">
              <span className="step-num">3</span>
              <span>Clean &amp; download</span>
            </div>
            <p className="hint">All other subjects will be removed. Format stays exactly the same.</p>

            <button
              className={`clean-btn ${status === 'loading' ? 'loading' : ''}`}
              onClick={handleClean}
              disabled={!canClean}
            >
              {status === 'loading' ? (
                <><span className="spinner" /> Processing...</>
              ) : status === 'done' ? (
                '✓ Downloaded — clean again?'
              ) : (
                'Clean timetable →'
              )}
            </button>

            {status === 'error' && (
              <p className="error-msg">⚠ {errorMsg}</p>
            )}

            {status === 'done' && (
              <p className="success-msg">✓ Your clean timetable has been downloaded.</p>
            )}
          </section>
        </main>

        <footer>
          <p>Made for GIM PGP II · Term IV</p>
        </footer>
      </div>

      <style jsx global>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          font-family: 'Inter', sans-serif;
          background: #f5f4f0;
          color: #1a1a1a;
          min-height: 100vh;
        }
      `}</style>

      <style jsx>{`
        .page {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          max-width: 560px;
          margin: 0 auto;
          padding: 2rem 1.25rem;
        }

        header {
          display: flex;
          align-items: center;
          gap: 1rem;
          margin-bottom: 2.5rem;
        }

        .logo {
          width: 48px;
          height: 48px;
          background: #1a1a2e;
          color: #fff;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          font-size: 14px;
          letter-spacing: 0.05em;
          flex-shrink: 0;
        }

        .header-text h1 {
          font-size: 20px;
          font-weight: 600;
          color: #1a1a1a;
          line-height: 1.2;
        }

        .header-text p {
          font-size: 13px;
          color: #666;
          margin-top: 3px;
        }

        main {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          flex: 1;
        }

        .card {
          background: #fff;
          border-radius: 14px;
          padding: 1.25rem 1.5rem;
          border: 1px solid #e8e8e4;
        }

        .action-card {
          border: 1.5px solid #1a1a2e22;
        }

        .step-label {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 15px;
          font-weight: 500;
          color: #1a1a1a;
          margin-bottom: 1rem;
        }

        .step-num {
          width: 26px;
          height: 26px;
          background: #1a1a2e;
          color: #fff;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: 600;
          flex-shrink: 0;
        }

        .hint {
          font-size: 13px;
          color: #777;
          margin-bottom: 0.85rem;
          line-height: 1.5;
        }

        code {
          background: #f0efe9;
          padding: 1px 5px;
          border-radius: 4px;
          font-size: 12px;
          font-family: 'SF Mono', 'Fira Code', monospace;
          color: #1a1a2e;
        }

        .dropzone {
          border: 1.5px dashed #d0cfc8;
          border-radius: 10px;
          padding: 1.5rem;
          cursor: pointer;
          transition: border-color 0.15s, background 0.15s;
          text-align: center;
          background: #fafaf8;
        }

        .dropzone:hover, .dropzone.dragging {
          border-color: #1a1a2e;
          background: #f0efe9;
        }

        .dropzone.has-file {
          border-style: solid;
          border-color: #1a1a2e44;
          background: #fafaf8;
        }

        .drop-prompt {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
        }

        .drop-icon {
          font-size: 24px;
          opacity: 0.4;
        }

        .drop-text {
          font-size: 13px;
          color: #888;
        }

        .file-info {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .file-icon { font-size: 20px; }

        .file-name {
          font-size: 14px;
          font-weight: 500;
          color: #1a1a1a;
        }

        .file-size {
          font-size: 12px;
          color: #999;
        }

        textarea {
          width: 100%;
          border: 1px solid #e0dfd8;
          border-radius: 8px;
          padding: 0.75rem;
          font-size: 13px;
          font-family: 'SF Mono', 'Fira Code', monospace;
          color: #1a1a1a;
          background: #fafaf8;
          resize: vertical;
          outline: none;
          line-height: 1.6;
          transition: border-color 0.15s;
        }

        textarea:focus {
          border-color: #1a1a2e;
        }

        .tags {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 0.75rem;
        }

        .tag {
          background: #1a1a2e10;
          color: #1a1a2e;
          font-size: 12px;
          font-weight: 500;
          padding: 3px 10px;
          border-radius: 20px;
          border: 1px solid #1a1a2e22;
        }

        .clean-btn {
          width: 100%;
          padding: 0.875rem;
          background: #1a1a2e;
          color: #fff;
          border: none;
          border-radius: 10px;
          font-size: 15px;
          font-weight: 500;
          cursor: pointer;
          transition: opacity 0.15s, transform 0.1s;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          font-family: 'Inter', sans-serif;
        }

        .clean-btn:hover:not(:disabled) { opacity: 0.88; }
        .clean-btn:active:not(:disabled) { transform: scale(0.99); }
        .clean-btn:disabled { opacity: 0.4; cursor: not-allowed; }

        .spinner {
          width: 14px;
          height: 14px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
          flex-shrink: 0;
        }

        @keyframes spin { to { transform: rotate(360deg); } }

        .error-msg {
          margin-top: 0.75rem;
          font-size: 13px;
          color: #c0392b;
        }

        .success-msg {
          margin-top: 0.75rem;
          font-size: 13px;
          color: #27ae60;
        }

        footer {
          margin-top: 2.5rem;
          text-align: center;
          font-size: 12px;
          color: #aaa;
        }

        @media (max-width: 480px) {
          .page { padding: 1.25rem 1rem; }
          .card { padding: 1rem 1.125rem; }
        }
      `}</style>
    </>
  )
}
