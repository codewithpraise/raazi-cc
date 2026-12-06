'use client'

import { useEffect } from 'react'
import Link from 'next/link'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[Raazi Hospital System Notice Error]:', error?.message || error)
  }, [error])

  return (
    <html lang="en">
      <head>
        <title>Raazi Hospital — System Recovery</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>{`
          body {
            margin: 0;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background-color: #0b0f19;
            color: #f3f4f6;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            padding: 24px;
            box-sizing: border-box;
          }
          .card {
            max-width: 480px;
            width: 100%;
            background: #111827;
            border: 1px solid #1f2937;
            border-radius: 20px;
            padding: 32px;
            text-align: center;
            box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
          }
          .title {
            font-size: 20px;
            font-weight: 700;
            color: #ffffff;
            margin-top: 16px;
            margin-bottom: 8px;
          }
          .desc {
            font-size: 14px;
            color: #9ca3af;
            line-height: 1.5;
            margin-bottom: 24px;
          }
          .btn-primary {
            display: inline-block;
            background: #c8102e;
            color: #ffffff;
            padding: 10px 20px;
            border-radius: 12px;
            font-size: 13px;
            font-weight: 600;
            border: none;
            cursor: pointer;
            text-decoration: none;
            margin-right: 8px;
          }
          .btn-secondary {
            display: inline-block;
            background: #1f2937;
            color: #f3f4f6;
            padding: 10px 20px;
            border-radius: 12px;
            font-size: 13px;
            font-weight: 600;
            border: none;
            cursor: pointer;
            text-decoration: none;
          }
          .emergency {
            margin-top: 24px;
            padding-top: 16px;
            border-top: 1px solid #1f2937;
            font-size: 12px;
            color: #9ca3af;
          }
          .emergency a {
            color: #ef4444;
            font-weight: 700;
            text-decoration: none;
          }
        `}</style>
      </head>
      <body>
        <div className="card">
          <div style={{ fontSize: '32px' }}>🏥</div>
          <h1 className="title">System Notice</h1>
          <p className="desc">
            A temporary system error was encountered. Our operations team has been notified. 
            All clinical and emergency desks remain fully operational.
          </p>
          <div>
            <button className="btn-primary" onClick={() => reset()}>
              Reload Portal
            </button>
            <Link className="btn-secondary" href="/">
              Home
            </Link>
          </div>
          <div className="emergency">
            Need urgent assistance? Call 24/7 Emergency:{' '}
            <a href="tel:051111122333">(051) 111-122-333</a>
          </div>
        </div>
      </body>
    </html>
  )
}
