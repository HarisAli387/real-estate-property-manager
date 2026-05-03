export interface Property {
  id: string;
  title: string;
  location: string;
  price: number;
  beds: number;
  baths: number;
  sqft: number;
  image: string;
  description: string;
}

export const properties: Property[] = [
  {
    id: "prop_1",
    title: "Modern Downtown Loft",
    location: "Downtown",
    price: 450000,
    beds: 1,
    baths: 1,
    sqft: 850,
    image: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80",
    description: "Sleek and modern loft in the heart of downtown, perfect for young professionals. Close to transit and nightlife."
  },
  {
    id: "prop_2",
    title: "Suburban Family Oasis",
    location: "Suburbs",
    price: 750000,
    beds: 4,
    baths: 3,
    sqft: 2800,
    image: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80",
    description: "Spacious family home featuring a large backyard, updated kitchen, and excellent school district."
  },
  {
    id: "prop_3",
    title: "Luxury Penthouse Suite",
    location: "Downtown",
    price: 1250000,
    beds: 3,
    baths: 3,
    sqft: 2200,
    image: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80",
    description: "Breathtaking city views from this top-floor penthouse with premium finishes and a private terrace."
  },
  {
    id: "prop_4",
    title: "Cozy Coastal Cottage",
    location: "Seaside",
    price: 620000,
    beds: 2,
    baths: 2,
    sqft: 1400,
    image: "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=800&q=80",
    description: "Charming cottage just steps away from the beach. Features original hardwood floors and a massive sunroom."
  },
  {
    id: "prop_5",
    title: "Contemporary Hillside Villa",
    location: "Hills",
    price: 1800000,
    beds: 5,
    baths: 4,
    sqft: 4500,
    image: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=800&q=80",
    description: "Architectural masterpiece nestled in the hills. Infinity pool, smart home capabilities, and panoramic views."
  },
  {
    id: "prop_6",
    title: "Affordable Starter Townhome",
    location: "Suburbs",
    price: 320000,
    beds: 2,
    baths: 1.5,
    sqft: 1100,
    image: "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80",
    description: "Perfect for first-time buyers! Low HOA, updated flooring, and conveniently located near shopping."
  }
];
