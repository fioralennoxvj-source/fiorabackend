const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '../.tmp/data.db');
const db = new Database(dbPath);

console.log("Checking for homepage media...");

// 1. Get some image IDs from the files table
const images = db.prepare("SELECT id FROM files WHERE mime LIKE 'image/%' LIMIT 10").all();
if (images.length < 5) {
    console.error("Not enough images in media library to fix homepage.");
    process.exit(1);
}

const carouselIds = images.slice(0, 5).map(img => img.id);
const ourStoryId = images[5].id;
const pricingId = images[6].id;

// 2. Get homepage IDs
const homepageEntries = db.prepare("SELECT id FROM homepages").all();
console.log(`Found ${homepageEntries.length} homepage entries to link.`);

db.transaction(() => {
    for (const entry of homepageEntries) {
        const homepageId = entry.id;

        // Clear existing links for this homepage entry in files_related_mph
        db.prepare("DELETE FROM files_related_mph WHERE related_id = ? AND related_type = 'api::homepage.homepage'").run(homepageId);

        // Add Carousel Images
        carouselIds.forEach((fileId, idx) => {
            db.prepare(`
                INSERT INTO files_related_mph (file_id, related_id, related_type, field, "order")
                VALUES (?, ?, ?, ?, ?)
            `).run(fileId, homepageId, 'api::homepage.homepage', 'Carousel_image', idx + 1);
        });

        // Add OurStory BG
        db.prepare(`
            INSERT INTO files_related_mph (file_id, related_id, related_type, field, "order")
            VALUES (?, ?, ?, ?, ?)
        `).run(ourStoryId, homepageId, 'api::homepage.homepage', 'OurstoryBG', 1);

        // Add Pricing BG
        db.prepare(`
            INSERT INTO files_related_mph (file_id, related_id, related_type, field, "order")
            VALUES (?, ?, ?, ?, ?)
        `).run(pricingId, homepageId, 'api::homepage.homepage', 'PricingBG', 1);
    }
})();

console.log("Homepage media links created successfully for all versions.");
db.close();
