import { application } from './entries/runtime'
import { HomePage } from '../features/home/HomePage'
import { CatalogPage } from '../features/catalog/CatalogPage'
import { HotelPage } from '../features/hotel/HotelPage'

export default application({ HomePage, CatalogPage, HotelPage })
