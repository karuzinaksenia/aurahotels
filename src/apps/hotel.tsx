import { application } from './runtime'
import { HotelPage } from '../pages/hotel/HotelPage'

export { mount, unmount } from './runtime'
export default application({ HotelPage })
