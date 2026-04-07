// /api/contributions/route.ts
import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET() {
  try {
    const { rows } = await pool.query(`
      SELECT 
        c.id,
        c."memberId",
        c.month,
        c.amount,
        c.emi,
        c.interest,
        c.paid,
        c."paidDate",
        m.name as member_name
      FROM contributions c
      LEFT JOIN members m ON m.id = c."memberId"
      ORDER BY c.id ASC
    `);

    const mapped = rows.map(r => ({
      id: Number(r.id),
      memberId: Number(r.memberId),   // ← Number() so it matches members array
      name: r.member_name ?? null,
      month: r.month ?? null,
      amount: Number(r.amount ?? 0),
      emi: Number(r.emi ?? 0),
      interest: Number(r.interest ?? 0),
      paid: Boolean(r.paid),
      paidDate: r.paidDate ?? null,   // ← quoted column comes back as paidDate ✓
    }));

    return NextResponse.json(mapped);
  } catch (err) {
    console.error("GET /api/contributions error:", err);
    return NextResponse.json({ error: "Failed to read contributions" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const client = await pool.connect();
  try {
    const body = await req.json();

    await client.query("BEGIN");
    await client.query("DELETE FROM contributions");

    for (const c of body) {
      await client.query(
        `INSERT INTO contributions (id, "memberId", amount, emi, interest, month, paid, "paidDate")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          Number(c.id),
          Number(c.memberId),
          Number(c.amount ?? 0),
          Number(c.emi ?? 0),
          Number(c.interest ?? 0),
          c.month ?? null,
          Boolean(c.paid ?? false),
          c.paidDate ?? null,
        ]
      );
    }

    await client.query("COMMIT");
    return NextResponse.json({ success: true });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("POST /api/contributions error:", err);
    return NextResponse.json({ error: "Failed to save contributions" }, { status: 500 });
  } finally {
    client.release();
  }
}


// import { NextRequest, NextResponse } from "next/server";
// import fs from "fs";
// import path from "path";

// const DB_PATH = path.join(process.cwd(), "data", "contributions.json");

// // Ensure data directory exists
// function ensureDB() {
//   const dir = path.join(process.cwd(), "data");
//   if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
//   if (!fs.existsSync(DB_PATH)) fs.writeFileSync(DB_PATH, "[]");
// }

// // GET — load all contributions
// export async function GET() {
//   try {
//     ensureDB();
//     const raw = fs.readFileSync(DB_PATH, "utf-8");
//     const data = JSON.parse(raw);
//     return NextResponse.json(data);
//   } catch (err) {
//     return NextResponse.json({ error: "Failed to read contributions" }, { status: 500 });
//   }
// }

// // POST — save all contributions (full replace)
// export async function POST(req: NextRequest) {
//   try {
//     ensureDB();
//     const body = await req.json();
//     fs.writeFileSync(DB_PATH, JSON.stringify(body, null, 2));
//     return NextResponse.json({ success: true });
//   } catch (err) {
//     return NextResponse.json({ error: "Failed to save contributions" }, { status: 500 });
//   }
// }