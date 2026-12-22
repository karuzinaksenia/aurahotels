export const MAX_BONUS: number
export type FeaturePolicy = {
  aiagent: boolean, supportChat: boolean, chatAvailable: boolean,
  hotelReviews: boolean, booking: boolean, loyaltyProgram: boolean, birthdayBonus: boolean,
  birthdayBonusAmount: number, birthdayDaysBefore: number, birthdayDaysAfter: number,
}
export function policyFor(flags?: Record<string, unknown>, config?: Record<string, unknown>, published?: boolean): FeaturePolicy
