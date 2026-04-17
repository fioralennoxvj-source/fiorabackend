const Database = require('better-sqlite3');
const db = new Database('.tmp/data.db');

console.log("Checking variant_video links...");
const videos = db.prepare("SELECT * FROM files_related_mph WHERE field = 'variant_video'").all();
console.log(JSON.stringify(videos, null, 2));

console.log("\nChecking variant_images links...");
const images = db.prepare("SELECT * FROM files_related_mph WHERE field = 'variant_images' LIMIT 5").all();
console.log(JSON.stringify(images, null, 2));

db.close();
