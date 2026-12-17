import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

function getLogDir() {
  return process.env.SNIPER_LOG_DIR || path.join(process.cwd(), 'mock');
}

export async function GET() {
  const logDir = getLogDir();
  const eventsPath = path.join(logDir, 'sniper_events.jsonl');
  if (!fs.existsSync(eventsPath)) {
    return NextResponse.json({ events: [] }, { status: 200 });
  }
  try {
    const lines = fs.readFileSync(eventsPath, 'utf-8').trim().split('\n');
    const last = lines.slice(-200).filter(Boolean).map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    }).filter(Boolean);
    return NextResponse.json({ events: last }, { status: 200 });
  } catch (err) {
    return NextResponse.json({ events: [], error: String(err) }, { status: 200 });
  }
}
