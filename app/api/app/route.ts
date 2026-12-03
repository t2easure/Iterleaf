// 앱 끄기: 바탕화면 아이콘으로 뒤에서 켠 서버만 (ITERLEAF_LAUNCHER=1). 다른 방식으로 켠 서버는 건드리지 않는다.
const local = (req: Request) => ["localhost", "127.0.0.1"].includes(new URL(req.url).hostname) && !process.env.VERCEL;
const canQuit = () => process.env.ITERLEAF_LAUNCHER === "1";

export async function GET(req: Request) {
  if (!local(req)) return Response.json({ error: "로컬 전용" }, { status: 403 });
  return Response.json({ canQuit: canQuit() });
}

export async function POST(req: Request) {
  if (!local(req) || !canQuit()) return Response.json({ error: "끌 수 없어요." }, { status: 403 });
  setTimeout(() => process.exit(0), 300); // 응답을 보낸 뒤 끈다
  return Response.json({ ok: true });
}
