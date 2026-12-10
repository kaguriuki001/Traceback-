/* ═══════════════════════════════════════════════════════════════
   KSG LOWER KABETE — CAMPUS GEOMETRY
   Center: -1.2389, 36.7443  (Margaret Kobia's Office area)
   ═══════════════════════════════════════════════════════════════ */

export const CAMPUS_CENTER = [-1.2389, 36.7443];

export const buildings = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Administration Block", floor: "G", category: "office", desc: "Principal's office, registrar, HR" },
      geometry: { type: "Polygon", coordinates: [[
        [36.74360, -1.23870], [36.74400, -1.23870],
        [36.74400, -1.23845], [36.74360, -1.23845],
        [36.74360, -1.23870],
      ]]},
    },
    {
      type: "Feature",
      properties: { name: "Margaret Kobia's Office", floor: "G", category: "office", desc: "Lost & Found collection point" },
      geometry: { type: "Polygon", coordinates: [[
        [36.74380, -1.23850], [36.74398, -1.23850],
        [36.74398, -1.23832], [36.74380, -1.23832],
        [36.74380, -1.23850],
      ]]},
    },
    {
      type: "Feature",
      properties: { name: "Block A — Lecture Halls", floor: "1", category: "academic", desc: "Ground + 2 floors of lecture rooms" },
      geometry: { type: "Polygon", coordinates: [[
        [36.74410, -1.23865], [36.74465, -1.23865],
        [36.74465, -1.23830], [36.74410, -1.23830],
        [36.74410, -1.23865],
      ]]},
    },
    {
      type: "Feature",
      properties: { name: "Block B — Seminar Rooms", floor: "1", category: "academic", desc: "Small-group seminar rooms" },
      geometry: { type: "Polygon", coordinates: [[
        [36.74410, -1.23890], [36.74460, -1.23890],
        [36.74460, -1.23870], [36.74410, -1.23870],
        [36.74410, -1.23890],
      ]]},
    },
    {
      type: "Feature",
      properties: { name: "Block C — ICT Centre", floor: "G", category: "academic", desc: "Computer labs, IT support" },
      geometry: { type: "Polygon", coordinates: [[
        [36.74465, -1.23870], [36.74505, -1.23870],
        [36.74505, -1.23835], [36.74465, -1.23835],
        [36.74465, -1.23870],
      ]]},
    },
    {
      type: "Feature",
      properties: { name: "Library", floor: "G", category: "facility", desc: "Reading rooms, digital catalogue" },
      geometry: { type: "Polygon", coordinates: [[
        [36.74360, -1.23905], [36.74410, -1.23905],
        [36.74410, -1.23880], [36.74360, -1.23880],
        [36.74360, -1.23905],
      ]]},
    },
    {
      type: "Feature",
      properties: { name: "Dining Hall / Cafeteria", floor: "G", category: "facility", desc: "Meals, tea breaks, catering" },
      geometry: { type: "Polygon", coordinates: [[
        [36.74415, -1.23910], [36.74470, -1.23910],
        [36.74470, -1.23885], [36.74415, -1.23885],
        [36.74415, -1.23910],
      ]]},
    },
    {
      type: "Feature",
      properties: { name: "Auditorium", floor: "G", category: "facility", desc: "Main assembly & graduation hall" },
      geometry: { type: "Polygon", coordinates: [[
        [36.74475, -1.23910], [36.74535, -1.23910],
        [36.74535, -1.23880], [36.74475, -1.23880],
        [36.74475, -1.23910],
      ]]},
    },
    {
      type: "Feature",
      properties: { name: "Chapel", floor: "G", category: "facility", desc: "Multi-faith prayer room" },
      geometry: { type: "Polygon", coordinates: [[
        [36.74355, -1.23930], [36.74385, -1.23930],
        [36.74385, -1.23910], [36.74355, -1.23910],
        [36.74355, -1.23930],
      ]]},
    },
    {
      type: "Feature",
      properties: { name: "Medical Centre", floor: "G", category: "medical", desc: "First aid & clinic" },
      geometry: { type: "Polygon", coordinates: [[
        [36.74500, -1.23845], [36.74535, -1.23845],
        [36.74535, -1.23820], [36.74500, -1.23820],
        [36.74500, -1.23845],
      ]]},
    },
    {
      type: "Feature",
      properties: { name: "Sports Complex", floor: "G", category: "facility", desc: "Gym, courts, track" },
      geometry: { type: "Polygon", coordinates: [[
        [36.74340, -1.23820], [36.74400, -1.23820],
        [36.74400, -1.23785], [36.74340, -1.23785],
        [36.74340, -1.23820],
      ]]},
    },
    {
      type: "Feature",
      properties: { name: "Hostel Block 1", floor: "1", category: "residential", desc: "Participant accommodation" },
      geometry: { type: "Polygon", coordinates: [[
        [36.74510, -1.23895], [36.74545, -1.23895],
        [36.74545, -1.23870], [36.74510, -1.23870],
        [36.74510, -1.23895],
      ]]},
    },
    {
      type: "Feature",
      properties: { name: "Hostel Block 2", floor: "1", category: "residential", desc: "Participant accommodation" },
      geometry: { type: "Polygon", coordinates: [[
        [36.74510, -1.23920], [36.74545, -1.23920],
        [36.74545, -1.23895], [36.74510, -1.23895],
        [36.74510, -1.23920],
      ]]},
    },
    {
      type: "Feature",
      properties: { name: "Main Gate — Security", floor: "G", category: "security", desc: "Vehicle & visitor check-in" },
      geometry: { type: "Polygon", coordinates: [[
        [36.74320, -1.23950], [36.74350, -1.23950],
        [36.74350, -1.23930], [36.74320, -1.23930],
        [36.74320, -1.23950],
      ]]},
    },
    {
      type: "Feature",
      properties: { name: "Parking — Main", floor: "G", category: "facility", desc: "Staff & visitor parking" },
      geometry: { type: "Polygon", coordinates: [[
        [36.74340, -1.23870], [36.74355, -1.23870],
        [36.74355, -1.23850], [36.74340, -1.23850],
        [36.74340, -1.23870],
      ]]},
    },
  ],
};

export const FLOORS = [
  { id: "G", label: "Ground" },
  { id: "1", label: "Floor 1" },
  { id: "2", label: "Floor 2" },
];

export const CATEGORY_COLORS = {
  office: "#0b6b3a",
  academic: "#c9a227",
  facility: "#3ec97f",
  residential: "#8b5cf6",
  security: "#dc2626",
  medical: "#0891b2",
  default: "#5f7269",
};