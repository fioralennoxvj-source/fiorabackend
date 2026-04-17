const Database = require('better-sqlite3');
const db = new Database('.tmp/data.db');

// I'll check the 'products' table directly to see if the ID 4 and 6 have entries in files_related_mph
// but maybe with a different related_type? 
// Or maybe I should check if any NEW links were created at all.

const lastLinks = db.prepare("SELECT * FROM files_related_mph ORDER BY id DESC LIMIT 10").all();
console.log("Last 10 links in files_related_mph:");
console.log(JSON.stringify(lastLinks, null, 2));

db.close();
