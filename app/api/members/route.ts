import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET() {
  try {
    const { rows } = await pool.query(`
      SELECT 
        id, name, phone, "joinDate", active, "monthlyContrib",
        "leftDate", "leftReason", "refundAmount", "refundPaid", "refundDate"
      FROM public.members ORDER BY id ASC
    `);
    return NextResponse.json(rows.map(r => ({
      id: Number(r.id),
      name: r.name,
      phone: r.phone,
      joinDate: r.joinDate,
      active: r.active,
      monthlyContrib: Number(r.monthlyContrib),
      leftDate: r.leftDate ?? undefined,
      leftReason: r.leftReason ?? undefined,
      refundAmount: r.refundAmount ? Number(r.refundAmount) : undefined,
      refundPaid: r.refundPaid ?? undefined,
      refundDate: r.refundDate ?? undefined,
    })));
  } catch (err) {
    console.error("GET /api/members error:", err);
    return NextResponse.json({ error: "Failed to read members", detail: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const client = await pool.connect();
  try {
    const body = await req.json();
    await client.query("BEGIN");

    for (const m of body) {
      await client.query(
        `INSERT INTO public.members (
          id, name, phone, "joinDate", active, "monthlyContrib",
          "leftDate", "leftReason", "refundAmount", "refundPaid", "refundDate"
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
        ON CONFLICT (id) DO UPDATE SET
          name             = EXCLUDED.name,
          phone            = EXCLUDED.phone,
          "joinDate"       = EXCLUDED."joinDate",
          active           = EXCLUDED.active,
          "monthlyContrib" = EXCLUDED."monthlyContrib",
          "leftDate"       = EXCLUDED."leftDate",
          "leftReason"     = EXCLUDED."leftReason",
          "refundAmount"   = EXCLUDED."refundAmount",
          "refundPaid"     = EXCLUDED."refundPaid",
          "refundDate"     = EXCLUDED."refundDate"`,
        [
          Number(m.id),
          m.name,
          m.phone ?? null,
          m.joinDate ?? null,
          m.active ?? true,
          m.monthlyContrib ?? 1500,
          m.leftDate ?? null,
          m.leftReason ?? null,
          m.refundAmount ? Number(m.refundAmount) : null,
          m.refundPaid ?? null,
          m.refundDate ?? null,
        ]
      );
    }

    await client.query("COMMIT");
    return NextResponse.json({ success: true });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("POST /api/members error:", err);
    return NextResponse.json({ error: "Failed to save members", detail: String(err) }, { status: 500 });
  } finally {
    client.release();
  }
}