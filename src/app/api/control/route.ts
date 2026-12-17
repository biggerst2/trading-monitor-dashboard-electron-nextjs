import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

function getLogDir() {
  return process.env.SNIPER_LOG_DIR || path.join(process.cwd(), 'mock');
}

export async function POST(req: Request) {
  const body = await req.json();
  const enabled = !!body?.enabled;
  const logDir = getLogDir();
  const controlPath = path.join(logDir, 'sniper_control.json');
  fs.mkdirSync(logDir, { recursive: true });
  fs.writeFileSync(controlPath, JSON.stringify({ enabled }), 'utf-8');
  return NextResponse.json({ ok: true, enabled }, { status: 200 });
}
