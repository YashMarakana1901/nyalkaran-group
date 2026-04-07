import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET() {
  try {
    const { rows } = await pool.query(`
      SELECT 
        id, 
        "memberId", 
        amount, 
        "interestRate", 
        "startDate", 
        status, 
        "emiAmount"
      FROM loans ORDER BY id ASC
    `);
    
    const mapped = rows.map(r => ({
      id: r.id,
      memberId: Number(r.memberId),
      amount: Number(r.amount),
      interestRate: Number(r.interestRate),
      startDate: r.startDate,
      status: r.status,
      emiAmount: Number(r.emiAmount)
    }));

    return NextResponse.json(mapped);
  } catch (err) {
    console.error("GET /api/loans error:", err);
    return NextResponse.json({ error: "Failed to read loans" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("DELETE FROM loans");

      for (const l of body) {
        await client.query(
          `INSERT INTO loans (id, "memberId", amount, "interestRate", "startDate", status, "emiAmount")
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [l.id, l.memberId, l.amount, l.interestRate, l.startDate, l.status, l.emiAmount]
        );
      }

      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to save loans" }, { status: 500 });
  }
}

// import { NextRequest, NextResponse } from "next/server";
// import fs from "fs";
// import path from "path";

// const DB_PATH = path.join(process.cwd(), "data", "loans.json");

// function ensureDB() {
//   const dir = path.join(process.cwd(), "data");
//   if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
//   if (!fs.existsSync(DB_PATH)) fs.writeFileSync(DB_PATH, "[]");
// }

// export async function GET() {
//   try {
//     ensureDB();
//     const raw = fs.readFileSync(DB_PATH, "utf-8");
//     return NextResponse.json(JSON.parse(raw));
//   } catch {
//     return NextResponse.json({ error: "Failed to read loans" }, { status: 500 });
//   }
// }

// export async function POST(req: NextRequest) {
//   try {
//     ensureDB();
//     const body = await req.json();
//     fs.writeFileSync(DB_PATH, JSON.stringify(body, null, 2));
//     return NextResponse.json({ success: true });
//   } catch {
//     return NextResponse.json({ error: "Failed to save loans" }, { status: 500 });
//   }
// }