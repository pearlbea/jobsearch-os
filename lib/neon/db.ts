import { neon, types } from "@neondatabase/serverless";

// Keep `date` columns as "yyyy-MM-dd" strings. The driver would otherwise
// parse them into JS Date objects, which break <input type="date"> values.
// (The per-connection `types` option is ignored by the HTTP driver, so this
// must be set globally.)
const DATE_OID = 1082;
types.setTypeParser(DATE_OID, (value: string) => value);

export const sql = neon(process.env.DATABASE_URL!);
