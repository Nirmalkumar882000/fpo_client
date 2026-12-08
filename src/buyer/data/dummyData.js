import { PRODUCT_CATEGORY_DETAILS } from '../../shared/data/productCatalogue';
// Seed products and categories for Velaan Bay Buyer Portal

// Categories come from the shared Product Catalogue master
export const initialCategories = PRODUCT_CATEGORY_DETAILS;

export const initialBuyerUser = {
  id: "usr_buyer_01",
  name: "Senthil Kumar",
  businessName: "Madurai Sweets & Organics",
  email: "buyer@velaanbay.com",
  phone: "+91 98433 12901",
  addresses: [
    {
      id: "addr_01",
      name: "Senthil Kumar",
      phone: "+91 98433 12901",
      address: "42, South Veli Street",
      villageOrCity: "Madurai",
      district: "Madurai",
      state: "Tamil Nadu",
      pincode: "625001",
      isDefault: true
    },
    {
      id: "addr_02",
      name: "Warehouse Depot",
      phone: "+91 98433 12902",
      address: "Plot 8, SIPCOT Industrial Park, Kappalur",
      villageOrCity: "Madurai",
      district: "Madurai",
      state: "Tamil Nadu",
      pincode: "625008",
      isDefault: false
    }
  ]
};

// Buyer orders are created live from the Product Catalogue — no legacy seed orders.
export const initialBuyerOrders = [];
