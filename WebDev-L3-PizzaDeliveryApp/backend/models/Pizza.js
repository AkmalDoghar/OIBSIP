const mongoose = require('mongoose');
const { Schema } = mongoose;

const pizzaSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: '' },
    category: { type: String, default: 'Classics', trim: true },
    image: { type: String, default: '/images/pizza-margherita.jpg' },
    customPrice: { type: Number, default: null, min: 0 },
    isFeatured: { type: Boolean, default: false },
    base: { type: Schema.Types.ObjectId, ref: 'Inventory', required: true },
    sauce: { type: Schema.Types.ObjectId, ref: 'Inventory', required: true },
    cheese: { type: Schema.Types.ObjectId, ref: 'Inventory', required: true },
    vegetables: [{ type: Schema.Types.ObjectId, ref: 'Inventory' }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Pizza', pizzaSchema);
