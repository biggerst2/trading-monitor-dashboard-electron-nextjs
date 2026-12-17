import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

function getLogDir() {
  return process.env.SNIPER_LOG_DIR || path.join(process.cwd(), 'mock');
}

export async function GET() {
  const logDir = getLogDir();
  const statePath = path.join(logDir, 'sniper_state.json');
  if (!fs.existsSync(statePath)) {
    return NextResponse.json({ status: 'missing' }, { status: 200 });
  }
  try {
    const raw = fs.readFileSync(statePath, 'utf-8');
    const data = JSON.parse(raw);
    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    return NextResponse.json({ status: 'error', error: String(err) }, { status: 200 });
  }
}
