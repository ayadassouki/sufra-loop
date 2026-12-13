/** "1 plate", "2 plates", "1 person", "3 people". */
export const plates = (n: number) => `${n} ${n === 1 ? "plate" : "plates"}`;
export const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
