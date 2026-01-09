export interface PriceService {
  getPrices(itemIds: number[]): Promise<Record<number, number>>;
}
