/** Shared between the API and the screens (safe to import in client code). */
export type Pledge = {
  id: string;
  firstName: string;
  plates: number;
  isSample: boolean;
  createdAt: string;
};

export type Tonight = {
  mosqueName: string;
  date: string; // YYYY-MM-DD
  maghribTime: string;
  coming: number;
  mosquePlates: number;
  pledged: number;
  available: number;
  /** people coming − plates available, never below 0 */
  short: number;
  /** plates available ÷ people coming, 0 to 1 */
  progress: number;
  covered: boolean;
  /** newest first */
  pledges: Pledge[];
};
