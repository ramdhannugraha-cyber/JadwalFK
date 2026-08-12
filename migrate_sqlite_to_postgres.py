import os
import sqlite3

try:
    import psycopg
except Exception as e:
    raise RuntimeError("psycopg not installed. Run: pip install psycopg[binary]") from e

SQLITE_DB = r"D:\Website\Aplikasi\JADWAL RUANGAN FK\smart-scheduling-fk\prisma\dev.db"
DATABASE_URL = os.environ.get("DATABASE_URL")

TABLE_ORDER = [
    "User",
    "Room",
    "Lecturer",
    "Course",
    "Semester",
    "Schedule",
    "ScheduleRoom",
    "ScheduleLecturer",
    "BlockWhitelist",
]


def fetch_table(sqlite_conn, table_name):
    cols = sqlite_conn.execute(f"PRAGMA table_info({table_name})").fetchall()
    columns = [c[1] for c in cols]
    rows = sqlite_conn.execute(f'SELECT * FROM "{table_name}"').fetchall()
    return columns, rows


def normalize_value(value):
    if value is None:
        return None
    if isinstance(value, (int, float, bool)):
        return value
    return value


def main():
    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL is not set. Set it first.")

    sqlite_conn = sqlite3.connect(SQLITE_DB)
    pg_conn = psycopg.connect(DATABASE_URL)

    try:
        for table in TABLE_ORDER:
            try:
                columns, rows = fetch_table(sqlite_conn, table)
                if not rows:
                    print(f"[SKIP] {table}: no rows")
                    continue

                column_sql = ", ".join(f'"{c}"' for c in columns)
                placeholders = ", ".join(["%s"] * len(columns))
                stmt = f'INSERT INTO "{table}" ({column_sql}) VALUES ({placeholders}) ON CONFLICT DO NOTHING'

                with pg_conn.cursor() as cur:
                    for row in rows:
                        values = [normalize_value(v) for v in row]
                        cur.execute(stmt, values)
                pg_conn.commit()
                print(f"[OK] {table}: {len(rows)} rows copied")
            except Exception as exc:
                print(f"[ERROR] {table}: {exc}")
    finally:
        sqlite_conn.close()
        pg_conn.close()

    print("Migration completed.")


if __name__ == "__main__":
    main()
