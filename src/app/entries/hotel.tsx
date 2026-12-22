import { application } from './runtime'
import { HotelPage } from '../../features/hotel/HotelPage'

export { mount, unmount } from './runtime'
export default application({ HotelPage })
