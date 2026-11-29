import { DiningVisit } from "@/types"

// A sample visit shown to first-time users so they can see what a logged visit
// looks like. It is not stored anywhere and is never part of anyone's data.
export function getExampleVisit(): DiningVisit {
  return {
    id: "example",
    restaurant: "Corner Bistro (example)",
    location: "Downtown",
    date: new Date().toISOString().slice(0, 10),
    occasion: "Dinner with friends",
    companions: ["Jamie", "Priya"],
    overallRating: "solid-choice",
    summary:
      "Great food and a warm room. The pasta was the star and service was friendly, though we waited a while for the check.",
    serviceNotes: ["Seated right away", "Our server remembered we were celebrating", "Slow with the check"],
    foodItems: [
      { id: "ex-1", name: "Handmade pappardelle", rating: "hidden-gem", note: "Rich ragu, perfectly chewy. The best thing we ate.", wouldOrderAgain: true },
      { id: "ex-2", name: "Caesar salad", rating: "its-fine", note: "Fine, nothing special.", wouldOrderAgain: false },
      { id: "ex-3", name: "Roasted chicken", rating: "solid-choice", note: "Juicy, a little under-seasoned.", wouldOrderAgain: true },
    ],
    itemsConsidered: [{ id: "ex-4", name: "Seafood risotto", reason: "Sounded great but we were already full" }],
    itemsPassedOn: [],
    wantToTryNextTime: ["Tiramisu", "The risotto"],
    totalSpent: 96,
    pricePerPerson: 32,
    waitTimeMinutes: 10,
    atmosphere: 8,
    cleanliness: 9,
    overallValue: 7,
    privateNotes: "",
    photos: 0,
  }
}
