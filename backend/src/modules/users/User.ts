export interface User {
  id: string;
  email: string;
  password: string;
  createdAt: Date;
  playerName?: string | null;
}
