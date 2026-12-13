import { application } from './apps/runtime'
import { HomePage } from './pages/home/HomePage'
import { CatalogPage } from './pages/catalog/CatalogPage'
import { HotelPage } from './pages/hotel/HotelPage'

export default application({ HomePage, CatalogPage, HotelPage })
