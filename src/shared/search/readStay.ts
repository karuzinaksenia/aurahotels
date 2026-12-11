export function readStay(params: URLSearchParams) {
  const guests = Number(params.get('guests'))

  return {
    checkIn: params.get('checkIn') || '',
    checkOut: params.get('checkOut') || '',
    guests: Number.isSafeInteger(guests) && guests > 0 ? guests : 2,
  }
}
