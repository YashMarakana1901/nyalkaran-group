import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET() {
  try {
    const { rows } = await pool.query(`
      SELECT * FROM public.expenses ORDER BY date DESC, id DESC
    `);
    return NextResponse.json(
      rows.map((r) => ({
        ...r,
        id: Number(r.id),
        amount: Number(r.amount),
        memberId: r.memberId ? Number(r.memberId) : null,
      }))
    );
  } catch (err) {
    console.error("GET /api/expenses error:", err);
    return NextResponse.json({ error: "Failed to read expenses", detail: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const client = await pool.connect();
  try {
    const body = await req.json();

    await client.query("BEGIN");
    await client.query("DELETE FROM public.expenses");

    for (const e of body) {
      await client.query(
        `INSERT INTO public.expenses (id, amount, date, note, category, "memberId", "paymentMode")
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          e.id ? Number(e.id) : null,
          Number(e.amount ?? 0),
          e.date,
          e.note ?? null,
          e.category ?? null,
          e.memberId ? Number(e.memberId) : null,
          e.paymentMode ?? null,
        ]
      );
    }

    await client.query("COMMIT");
    return NextResponse.json({ success: true });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("POST /api/expenses error:", err);
    return NextResponse.json({ error: "Failed to save expenses", detail: String(err) }, { status: 500 });
  } finally {
    client.release();
  }
}