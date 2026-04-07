import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET() {
  try {
    const { rows } = await pool.query(`
      SELECT 
        id, 
        name, 
        phone, 
        "joinDate", 
        active, 
        "monthlyContrib"
      FROM members ORDER BY id ASC
    `);

    const mapped = rows.map(r => ({
      id: Number(r.id),
      name: r.name,
      phone: r.phone,
      joinDate: r.joinDate,
      active: r.active,
      monthlyContrib: Number(r.monthlyContrib)
    }));

    return NextResponse.json(mapped);
  } catch (err) {
    console.error("GET /api/members error:", err);
    return NextResponse.json({ error: "Failed to read members" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const client = await pool.connect();
  try {
    const body = await req.json();

    await client.query("BEGIN");
    await client.query("DELETE FROM members");

    for (const m of body) {
      await client.query(
        `INSERT INTO members (id, name, phone, "joinDate", active, "monthlyContrib")
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          Number(m.id),         // cast to string — pg handles bigint safely
          m.name,
          m.phone ?? null,
          m.joinDate ?? null,
          m.active ?? true,
          m.monthlyContrib ?? 0,
        ]
      );
    }

    await client.query("COMMIT");
    return NextResponse.json({ success: true });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("POST /api/members error:", err);
    return NextResponse.json({ error: "Failed to save members" }, { status: 500 });
  } finally {
    client.release();
  }
}


// import { NextRequest, NextResponse } from "next/server";
// import fs from "fs";
// import path from "path";

// const DB_PATH = path.join(process.cwd(), "data", "members.json");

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
//     return NextResponse.json({ error: "Failed to read members" }, { status: 500 });
//   }
// }

// export async function POST(req: NextRequest) {
//   try {
//     ensureDB();
//     const body = await req.json();
//     fs.writeFileSync(DB_PATH, JSON.stringify(body, null, 2));
//     return NextResponse.json({ success: true });
//   } catch {
//     return NextResponse.json({ error: "Failed to save members" }, { status: 500 });
//   }
// }

