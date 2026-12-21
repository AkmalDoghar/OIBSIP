require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { v2: cloudinary } = require('cloudinary');
const Pizza = require('../models/Pizza');

const uploadDir = path.join(__dirname, '..', 'uploads');

async function migrateUploads() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required.');
  if (!process.env.CLOUDINARY_URL) throw new Error('CLOUDINARY_URL is required.');

  await mongoose.connect(process.env.MONGO_URI);
  const pizzas = await Pizza.find({ image: /^\/uploads\// });
  let migrated = 0;

  for (const pizza of pizzas) {
    const match = pizza.image.match(/^\/uploads\/([^/]+)$/);
    if (!match || path.basename(match[1]) !== match[1] || match[1] === '.' || match[1] === '..') {
      throw new Error(`Unsupported legacy image path for pizza ${pizza._id}.`);
    }

    const filePath = path.join(uploadDir, match[1]);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing local upload ${match[1]}; restore the source file before migrating.`);
    }

    const uploaded = await cloudinary.uploader.upload(filePath, {
      folder: 'ovenly/pizzas',
      resource_type: 'image',
    });
    const result = await Pizza.updateOne(
      { _id: pizza._id, image: pizza.image },
      { image: uploaded.secure_url }
    );
    if (result.modifiedCount !== 1) {
      throw new Error(`Could not update the image URL for pizza ${pizza._id}.`);
    }
    migrated += 1;
  }

  console.log(`Migrated ${migrated} legacy pizza image(s) to Cloudinary.`);
}

migrateUploads()
  .catch((err) => {
    console.error('Image migration failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
